import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { newGame } from "../lib/twentyone";

const mocks = vi.hoisted(() => ({
  cookie: undefined as string | undefined,
  setCookie: vi.fn(),
  from: vi.fn(),
  result: [] as { data?: unknown; error?: unknown; count?: number }[],
  insert: vi.fn(),
  eq: vi.fn(),
  gt: vi.fn(),
  is: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (validate: (input: unknown) => unknown) => ({
      handler: (handler: (input: { data: unknown }) => unknown) =>
        (input: { data: unknown }) => handler({ data: validate(input.data) }),
    }),
    handler: (handler: () => unknown) => handler,
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("https://game.example/"),
  getCookie: () => mocks.cookie,
  setCookie: mocks.setCookie,
  setResponseHeader: vi.fn(),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
vi.mock("@/integrations/supabase/auth-factory.server", () => ({ authenticateRequest: async () => null }));

import { actInRoom, createRoom, joinRoom, listPublicRooms, readRoom } from "../lib/rooms.functions";

function room(isPublic = false) {
  return {
    code: "ABCDEFGH", host_hash: "host-hash", guest_hash: null,
    host_user_id: null, guest_user_id: null, is_public: isPublic,
    status: "waiting", version: 0,
    expires_at: new Date(Date.now() + 90_000).toISOString(),
    state: { ...newGame(), turnDeadline: null, timeoutEvent: null },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("crypto", webcrypto);
  mocks.cookie = undefined;
  mocks.result = [];
  const chain = {
    select: vi.fn().mockReturnThis(),
    insert: mocks.insert.mockReturnThis(),
    update: mocks.update.mockReturnThis(),
    eq: mocks.eq.mockReturnThis(),
    gt: mocks.gt.mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    is: mocks.is.mockReturnThis(),
    or: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: async () => mocks.result.shift(),
    maybeSingle: async () => mocks.result.shift(),
    limit: async () => mocks.result.shift(),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(mocks.result.shift()).then(resolve),
  };
  mocks.from.mockReturnValue(chain);
});

describe("online public and private rooms", () => {
  it("saves public rooms as public and returns a host view without a seat secret", async () => {
    mocks.result = [{ count: 0 }, { data: room(true) }];
    const view = await createRoom({ data: { isPublic: true } });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ is_public: true, host_user_id: null }));
    expect(view.isPublic).toBe(true);
    expect(view.code).toBe("ABCDEFGH");
    expect(view).not.toHaveProperty("seatToken");
    expect(mocks.setCookie).toHaveBeenCalledWith("21-seat-ABCDEFGH", expect.any(String), expect.objectContaining({ httpOnly: true, secure: true, sameSite: "lax" }));
  });

  it("saves private rooms as private", async () => {
    mocks.result = [{ count: 0 }, { data: room(false) }];
    const view = await createRoom({ data: { isPublic: false } });
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ is_public: false }));
    expect(view.isPublic).toBe(false);
  });

  it("lists only public, unexpired, waiting rooms with no guest", async () => {
    mocks.result = [{ data: [{ code: "ABCDEFGH", created_at: "2026-12-09T07:49:00Z" }] }];
    const list = await listPublicRooms();
    expect(mocks.eq).toHaveBeenCalledWith("is_public", true);
    expect(mocks.eq).toHaveBeenCalledWith("status", "waiting");
    expect(mocks.gt).toHaveBeenCalledWith("expires_at", expect.any(String));
    expect(mocks.is).toHaveBeenCalledWith("guest_hash", null);
    expect(list).toEqual([{ code: "ABCDEFGH", createdAt: "2026-12-09T07:49:00Z" }]);
  });

  it("joins a private room by code and keeps the host hidden card private", async () => {
    const waiting = room();
    waiting.state.player.cards = [7, 6, 8];
    mocks.result = [{ data: waiting }, { data: { ...waiting, guest_hash: "guest-hash", status: "playing", version: 1 } }];
    const view = await joinRoom({ data: { code: "abcdefgh" } });
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ status: "playing", version: 1 }));
    expect(mocks.eq).toHaveBeenCalledWith("version", 0);
    expect(mocks.is).toHaveBeenCalledWith("guest_hash", null);
    expect(view.state.ai.cards).toEqual([0, 6, 8]);
    expect(view).not.toHaveProperty("seatToken");
  });

  it("rejects reads without a room seat cookie", async () => {
    await expect(readRoom({ data: { code: "ABCDEFGH" } })).rejects.toThrow("You are not a player");
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("rejects moves without a room seat cookie", async () => {
    await expect(actInRoom({ data: { code: "ABCDEFGH", version: 0, action: "draw", index: 0 } })).rejects.toThrow("You are not a player");
    expect(mocks.from).not.toHaveBeenCalled();
  });
});