import { createServerFn } from "@tanstack/react-start";
import { getCookie, setCookie, getRequest, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { newGame, stay, type State, type Side } from "./twentyone";
import { roomGameAction, roomPlayerView, type RoomView } from "./room-game";

const TURN_DURATION_MS = 30_000;
const TIMEOUT_MESSAGE_MS = 3_500;
const codeSchema = z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{8}$/, "Enter the eight-character room code.");

type TimedState = State & {
  turnDeadline: number | null;
  timeoutEvent: { expiredSeat: Side; at: number } | null;
  rematchVotes?: Side[];
};

async function hash(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

function saveRoomSeat(code: string, seatToken: string) {
  setCookie(`21-seat-${code}`, seatToken, {
    httpOnly: true,
    secure: new URL(getRequest().url).protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: 6 * 60 * 60,
  });
}

async function roomSeatHash(code: string) {
  const seatToken = getCookie(`21-seat-${code}`);
  if (!seatToken || seatToken.length !== 72) throw new Error("You are not a player in this room. Join using its code.");
  return hash(seatToken);
}

function roomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => chars[v % chars.length]).join("");
}

type Room = { code: string; host_hash: string; guest_hash: string | null; host_user_id: string | null; guest_user_id: string | null; state: unknown; version: number; status: string; expires_at: string; is_public: boolean };
function seatOf(room: Room, token: string): Side {
  if (room.host_hash === token) return "player";
  if (room.guest_hash === token) return "ai";
  throw new Error("You are not a player in this room.");
}
async function viewOf(room: Room, seat: Side): Promise<RoomView> {
  const state = room.state as TimedState;
  const myUserId = seat === "player" ? room.host_user_id : room.guest_user_id;
  const opponentUserId = seat === "player" ? room.guest_user_id : room.host_user_id;
  const userIds = [...new Set([myUserId, opponentUserId].filter((id): id is string => !!id))];
  const skinsByUser = new Map<string, string>();
  if (userIds.length) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("player_card_cosmetics").select("user_id,equipped_skin").in("user_id", userIds);
    for (const row of data ?? []) skinsByUser.set(row.user_id, row.equipped_skin);
  }
  const event = state.timeoutEvent;
  const timeout = event && Date.now() - event.at <= TIMEOUT_MESSAGE_MS
    ? { message: event.expiredSeat === seat ? "TIMES UP!" as const : "OPPONENT DIDN'T MOVE..." as const, at: event.at }
    : null;
  return {
    code: room.code,
    isPublic: room.is_public,
    playerCardSkin: (myUserId ? skinsByUser.get(myUserId) : undefined) ?? "classic",
    opponentCardSkin: (opponentUserId ? skinsByUser.get(opponentUserId) : undefined) ?? "classic",
    version: room.version,
    status: room.status === "waiting" ? "waiting" : room.status === "closed" ? "closed" : "playing",
    state: roomPlayerView(state, seat),
    opponentTrumps: state[seat === "player" ? "ai" : "player"].trumps.length,
    turnDeadline: state.turnDeadline,
    timeout,
    serverNow: Date.now(),
    rematchRequestedByMe: (state.rematchVotes ?? []).includes(seat),
    rematchRequestedByOpponent: (state.rematchVotes ?? []).includes(seat === "player" ? "ai" : "player"),
  };
}
async function optionalPlayerId() {
  try {
    const request = getRequest();
    const { authenticateRequest } = await import("@/integrations/supabase/auth-factory.server");
    const auth = await authenticateRequest(request);
    const email = typeof auth?.claims["email"] === "string" ? auth.claims["email"].trim() : "";
    return auth && email.includes("@") ? auth.userId : null;
  } catch { return null; }
}

async function addPlayerRewards(userId: string, xpGain: number, trophyGain: number) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: current } = await supabaseAdmin.from("player_progress").select("xp,trophies,chips,lives,completed,city_index").eq("user_id", userId).maybeSingle();
  const { error } = await supabaseAdmin.from("player_progress").upsert({
    user_id: userId, xp: (current?.xp ?? 0) + xpGain, trophies: (current?.trophies ?? 0) + trophyGain,
    chips: current?.chips ?? 500, lives: current?.lives ?? 3, completed: current?.completed ?? [], city_index: current?.city_index ?? 0,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) console.error("[Rewards] Could not update player progress:", error.message);
}

async function awardMultiplayerResult(room: Room) {
  const state = room.state as TimedState;
  if (state.phase !== "gameOver" || !room.host_user_id || !room.guest_user_id || room.host_user_id === room.guest_user_id) return;
  const winnerId = state.player.hp > 0 ? room.host_user_id : room.guest_user_id;
  const loserId = winnerId === room.host_user_id ? room.guest_user_id : room.host_user_id;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const since = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await supabaseAdmin.from("multiplayer_match_rewards").select("id", { count: "exact", head: true })
    .eq("winner_user_id", winnerId).eq("loser_user_id", loserId).gte("created_at", since);
  if (countError) { console.error("[Rewards] Could not check trophy limit:", countError.message); return; }
  const trophyGain = (count ?? 0) < 3 ? 20 : 0;
  const { error: insertError } = await supabaseAdmin.from("multiplayer_match_rewards").insert({
    room_code: room.code, game_version: room.version, winner_user_id: winnerId, loser_user_id: loserId, trophies_awarded: trophyGain,
  });
  if (insertError) {
    if (insertError.code !== "23505") console.error("[Rewards] Could not record match:", insertError.message);
    return;
  }
  await Promise.all([addPlayerRewards(winnerId, 100, trophyGain), addPlayerRewards(loserId, 25, 0)]);
}

function ensureActive(room: Room | null) {
  if (!room || Date.parse(room.expires_at) <= Date.now()) throw new Error("Room not found or expired. Check the code.");
  return room;
}

export const createRoom = createServerFn({ method: "POST" }).inputValidator((input) => z.object({ isPublic: z.boolean().default(false) }).parse(input)).handler(async ({ data: input }) => {
  const seatToken = `${crypto.randomUUID()}${crypto.randomUUID()}`;
  const token = await hash(seatToken);
  const playerId = await optionalPlayerId();
  const request = getRequest();
  const ipHash = await hash(request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for") ?? token);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { count, error: limitError } = await supabaseAdmin.from("card_rooms").select("id", { count: "exact", head: true }).eq("creator_hash", ipHash).gte("created_at", new Date(Date.now() - 3600000).toISOString());
  if (limitError) throw new Error("Rooms are temporarily unavailable. Please try again.");
  if ((count ?? 0) >= 10) throw new Error("Too many rooms created. Please try again in an hour.");
  let lastInsertError: { code?: string; message?: string } | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const initialState = { ...newGame(), turnDeadline: null, timeoutEvent: null } satisfies TimedState;
    const { data, error } = await supabaseAdmin.from("card_rooms").insert({ code: roomCode(), host_hash: token, creator_hash: ipHash, is_public: input.isPublic, host_user_id: playerId, expires_at: new Date(Date.now() + 90_000).toISOString(), state: JSON.parse(JSON.stringify(initialState)) }).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").single();
    if (data) { saveRoomSeat(data.code, seatToken); return await viewOf(data, "player"); }
    lastInsertError = error ? { code: error.code, message: error.message } : { message: "No row returned from insert." };
    if (error?.code !== "23505") break;
  }
  console.error("[Rooms] Room insert failed:", lastInsertError);
  const failureCode = lastInsertError?.code ? ` (${lastInsertError.code})` : "";
  // PostgREST PGRST204 includes the missing column in its message. Surface
  // only that identifier so the database mismatch can be fixed precisely.
  const missingColumn = lastInsertError?.code === "PGRST204"
    ? lastInsertError.message?.match(/Could not find the ['"]([^'"]+)['"] column/i)?.[1]
    : null;
  const diagnostic = missingColumn ? `: ${missingColumn}` : "";
  throw new Error(`Room creation failed${failureCode}${diagnostic}. Please try again.`);
});

export const joinRoom = createServerFn({ method: "POST" }).inputValidator((input) => z.object({ code: codeSchema }).parse(input)).handler(async ({ data }) => {
  const seatToken = `${crypto.randomUUID()}${crypto.randomUUID()}`;
  const token = await hash(seatToken);
  const playerId = await optionalPlayerId();
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: found } = await supabaseAdmin.from("card_rooms").select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").eq("code", data.code).maybeSingle();
  const room = ensureActive(found);
  const existingSeat = getCookie(`21-seat-${room.code}`);
  if (existingSeat) {
    const existingHash = await hash(existingSeat);
    if (room.host_hash === existingHash || room.guest_hash === existingHash) return await viewOf(room, seatOf(room, existingHash));
  }
  if (room.status !== "waiting" || room.guest_hash) throw new Error("This room is full or has closed.");
  const joinedAt = Date.now();
  const initialState = { ...(room.state as State), turnDeadline: joinedAt + TURN_DURATION_MS, timeoutEvent: null } satisfies TimedState;
  const { data: joined } = await supabaseAdmin.from("card_rooms").update({ guest_hash: token, guest_user_id: playerId, status: "playing", state: JSON.parse(JSON.stringify(initialState)), version: room.version + 1 }).eq("code", room.code).eq("version", room.version).is("guest_hash", null).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
  if (!joined) throw new Error("Someone already joined this room.");
  saveRoomSeat(joined.code, seatToken);
  return await viewOf(joined, "ai");
});

export const readRoom = createServerFn({ method: "POST" }).inputValidator((input) => z.object({ code: codeSchema }).parse(input)).handler(async ({ data }) => {
  const token = await roomSeatHash(data.code);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: found } = await supabaseAdmin.from("card_rooms").select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").eq("code", data.code).or(`host_hash.eq.${token},guest_hash.eq.${token}`).maybeSingle();
  let room = ensureActive(found);
  // A room is kept alive only while its host is actively connected.
  // Extend the 90-second lease at most once per 30 seconds.
  if (room.host_hash === token && Date.parse(room.expires_at) - Date.now() < 60_000 && room.status !== "closed") {
    const { data: renewed } = await supabaseAdmin.from("card_rooms")
      .update({ expires_at: new Date(Date.now() + 90_000).toISOString() })
      .eq("code", room.code).eq("host_hash", token).neq("status", "closed")
      .select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
    if (renewed) room = renewed;
  }
  const stored = room.state as TimedState;
  if (room.status === "playing" && stored.turnDeadline !== null && stored.turnDeadline !== undefined && Date.now() >= stored.turnDeadline && stored.phase === "turn") {
    const expiredAt = Date.now();
    const expiredSeat = stored.turn;
    const nextState = stay(stored);
    const timedOutState: TimedState = {
      ...nextState,
      turnDeadline: nextState.phase === "turn" ? expiredAt + TURN_DURATION_MS : null,
      timeoutEvent: { expiredSeat, at: expiredAt },
    };
    const { data: updated } = await supabaseAdmin.from("card_rooms").update({ state: JSON.parse(JSON.stringify(timedOutState)), version: room.version + 1 }).eq("code", room.code).eq("version", room.version).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
    if (updated) { room = updated; if ((room.state as TimedState).phase === "gameOver") await awardMultiplayerResult(room); }
    else {
      const { data: latest } = await supabaseAdmin.from("card_rooms").select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").eq("code", room.code).maybeSingle();
      room = ensureActive(latest);
    }
  }
  return await viewOf(room, seatOf(room, token));
});

export const actInRoom = createServerFn({ method: "POST" }).inputValidator((input) => z.object({ code: codeSchema, version: z.number().int().nonnegative(), action: z.enum(["draw", "stay", "trump", "next", "restart", "rematch", "leave"]), index: z.number().int().min(0).max(5).default(0) }).parse(input)).handler(async ({ data }) => {
  const token = await roomSeatHash(data.code);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: found } = await supabaseAdmin.from("card_rooms").select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").eq("code", data.code).or(`host_hash.eq.${token},guest_hash.eq.${token}`).maybeSingle();
  let room = ensureActive(found);
  const seat = seatOf(room, token);
  if (room.status === "closed") throw new Error("This room has closed.");

  const stored = room.state as TimedState;
  if (data.action === "rematch") {
    if (room.status !== "playing" || stored.phase !== "gameOver") throw new Error("The game is not over yet.");
    const votes = stored.rematchVotes ?? [];
    const nextVotes = votes.includes(seat) ? votes : [...votes, seat];
    const bothAgreed = nextVotes.includes("player") && nextVotes.includes("ai");
    const now = Date.now();
    const rematchState: TimedState = bothAgreed
      ? { ...newGame(), turnDeadline: now + TURN_DURATION_MS, timeoutEvent: null, rematchVotes: [] }
      : { ...stored, rematchVotes: nextVotes, turnDeadline: null };
    const { data: updated } = await supabaseAdmin.from("card_rooms").update({
      state: JSON.parse(JSON.stringify(rematchState)),
      version: room.version + 1,
      status: "playing",
    }).eq("code", room.code).eq("version", room.version).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
    if (!updated) throw new Error("The game changed. Please try pressing Rematch again.");
    if (updated.state && (updated.state as TimedState).phase === "gameOver") await awardMultiplayerResult(updated);
  return await viewOf(updated, seat);
  }
  if (room.status === "playing" && stored.turnDeadline !== null && stored.turnDeadline !== undefined && Date.now() >= stored.turnDeadline && stored.phase === "turn") {
    const expiredAt = Date.now();
    const expiredSeat = stored.turn;
    const nextState = stay(stored);
    const timedOutState: TimedState = {
      ...nextState,
      turnDeadline: nextState.phase === "turn" ? expiredAt + TURN_DURATION_MS : null,
      timeoutEvent: { expiredSeat, at: expiredAt },
    };
    const { data: updated } = await supabaseAdmin.from("card_rooms").update({ state: JSON.parse(JSON.stringify(timedOutState)), version: room.version + 1 }).eq("code", room.code).eq("version", room.version).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
    if (updated) { if ((updated.state as TimedState).phase === "gameOver") await awardMultiplayerResult(updated); return await viewOf(updated, seat); }
    const { data: latest } = await supabaseAdmin.from("card_rooms").select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").eq("code", room.code).maybeSingle();
    room = ensureActive(latest);
    return await viewOf(room, seat);
  }

  if (room.version !== data.version) throw new Error("The game changed. Please try your move again.");
  if (data.action !== "leave" && room.status !== "playing") throw new Error("Wait for another player to join.");
  const nextState = data.action === "leave" ? stored : roomGameAction(stored, seat, data.action, data.index);
  const turnChanged = nextState.phase === "turn" && (nextState.turn !== stored.turn || stored.phase !== "turn");
  const nextDeadline = data.action === "leave" || nextState.phase !== "turn"
    ? null
    : turnChanged ? Date.now() + TURN_DURATION_MS : stored.turnDeadline ?? Date.now() + TURN_DURATION_MS;
  const updatedState: TimedState = {
    ...nextState,
    turnDeadline: nextDeadline,
    timeoutEvent: stored.timeoutEvent,
  };
  const { data: updated } = await supabaseAdmin.from("card_rooms").update({ state: JSON.parse(JSON.stringify(updatedState)), version: room.version + 1, status: data.action === "leave" ? "closed" : "playing" }).eq("code", room.code).eq("version", room.version).select("code, host_hash, guest_hash, host_user_id, guest_user_id, state, version, status, expires_at, is_public").maybeSingle();
  if (!updated) throw new Error("The game changed. Please try your move again.");
  if ((updated.state as TimedState).phase === "gameOver") await awardMultiplayerResult(updated);
  return await viewOf(updated, seat);
});


export const listPublicRooms = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("card_rooms")
    .select("code, created_at")
    .eq("is_public", true)
    .eq("status", "waiting")
    .gt("expires_at", new Date().toISOString())
    .is("guest_hash", null)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Public rooms are temporarily unavailable. Please try again.");
  return (data ?? []).map((room) => ({ code: room.code, createdAt: room.created_at }));
});
