import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, Copy, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button } from "./ui/button";
import { lovable } from "@/integrations/lovable-client";
import FeedbackAdminPanel from "./FeedbackAdminPanel";
import GenerateCodePanel from "./GenerateCodePanel";
import { getCodeAdminAccess } from "@/lib/reward-codes.functions";
import { submitFeedback } from "@/lib/feedback.functions";
import TwentyOne from "./TwentyOne";
import StoryMode from "./StoryMode";
import AccountBar from "./AccountBar";
import { equipCardSkin, getCardCosmetics, purchaseCardSkin } from "../lib/cosmetics.functions";
import { redeemRecoveryCode } from "../lib/recovery.functions";
import { actInRoom, createRoom, joinRoom, listPublicRooms, readRoom } from "../lib/rooms.functions";
import type { Difficulty } from "../lib/twentyone";
import type { RoomAction, RoomView } from "../lib/room-game";

export default function GameMenu() {
  const [screen, setScreen] = useState<"menu" | "difficulty" | "multi" | "create" | "ai" | "story" | "cosmetics">("menu");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [room, setRoom] = useState<RoomView | null>(null);
  const [code, setCode] = useState("");
  const [isPublicRoom, setIsPublicRoom] = useState(true);
  const [showCodeForm, setShowCodeForm] = useState(false);
  const [selectedPublicCode, setSelectedPublicCode] = useState("");
  const [publicRooms, setPublicRooms] = useState<{ code: string; createdAt: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [menuProgress, setMenuProgress] = useState({ xp: 0, trophies: 0 });
  const [ownedCardSkins, setOwnedCardSkins] = useState<string[]>(["classic"]);
  const [equippedCardSkin, setEquippedCardSkin] = useState("classic");
  const [cosmeticsBusy, setCosmeticsBusy] = useState(false);
  const [cosmeticsError, setCosmeticsError] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const loadCardCosmetics = useServerFn(getCardCosmetics);
  const buyCardSkin = useServerFn(purchaseCardSkin);
  const equipSkin = useServerFn(equipCardSkin);
  const redeemCode = useServerFn(redeemRecoveryCode);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<"Bug report" | "Recommendation">("Bug report");
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [adminReportsOpen, setAdminReportsOpen] = useState(false);
  const [generateCodeOpen, setGenerateCodeOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const checkAdmin = useServerFn(getCodeAdminAccess);
  const { data: session } = lovable.auth.useSession();
  const isSignedIn = Boolean(session?.user);
  const sendFeedback = useServerFn(submitFeedback);
  const create = useServerFn(createRoom);
  const join = useServerFn(joinRoom);
  const read = useServerFn(readRoom);
  const listPublic = useServerFn(listPublicRooms);
  const act = useServerFn(actInRoom);

  useEffect(() => {
    let cancelled = false;
    setIsAdmin(false);
    if (session?.user) void checkAdmin().then((allowed) => { if (!cancelled) setIsAdmin(allowed); }).catch(() => { if (!cancelled) setIsAdmin(false); });
    return () => { cancelled = true; };
  }, [session?.user?.id, checkAdmin]);

  useEffect(() => {
    if (screen !== "cosmetics" || !isSignedIn) return;
    let cancelled = false;
    setCosmeticsBusy(true);
    setCosmeticsError("");
    void loadCardCosmetics().then((data) => {
      if (cancelled) return;
      setOwnedCardSkins(data.ownedSkins);
      setEquippedCardSkin(data.equippedSkin);
      setMenuProgress((current) => ({ ...current, trophies: data.trophies }));
      localStorage.setItem("story-trophies", String(data.trophies));
      localStorage.setItem("equipped-card-skin", data.equippedSkin);
    }).catch((error) => {
      if (!cancelled) setCosmeticsError(error instanceof Error ? error.message : "Couldn't load your card collection.");
    }).finally(() => { if (!cancelled) setCosmeticsBusy(false); });
    return () => { cancelled = true; };
  }, [screen, isSignedIn, loadCardCosmetics]);

  const purchaseOrEquipCardSkin = async (skinId: string) => {
    if (cosmeticsBusy || !isSignedIn) return;
    setCosmeticsBusy(true);
    setCosmeticsError("");
    try {
      if (!ownedCardSkins.includes(skinId)) {
        const purchased = await buyCardSkin({ data: { skinId: skinId as "royal-blue" | "green" | "stained-glass" | "black-silver-gold" } });
        setOwnedCardSkins(purchased.ownedSkins);
        setMenuProgress((current) => ({ ...current, trophies: purchased.trophies }));
        localStorage.setItem("story-trophies", String(purchased.trophies));
        return;
      }
      const equipped = await equipSkin({ data: { skinId: skinId as "classic" | "royal-blue" | "green" | "stained-glass" | "black-silver-gold" } });
      setEquippedCardSkin(equipped.equippedSkin);
      localStorage.setItem("equipped-card-skin", equipped.equippedSkin);
    } catch (error) {
      setCosmeticsError(error instanceof Error ? error.message : "Couldn't update your card skin.");
      try {
        const latest = await loadCardCosmetics();
        setOwnedCardSkins(latest.ownedSkins);
        setEquippedCardSkin(latest.equippedSkin);
        setMenuProgress((current) => ({ ...current, trophies: latest.trophies }));
      } catch { /* Keep the original error visible. */ }
    } finally {
      setCosmeticsBusy(false);
    }
  };

  useEffect(() => {
    if (screen !== "menu") return;
    setMenuProgress({
      xp: Math.max(0, Number(localStorage.getItem("story-xp") || 0)),
      trophies: Math.max(0, Number(localStorage.getItem("story-trophies") || 0)),
    });
  }, [screen, isSignedIn]);

  useEffect(() => {
    const saved = sessionStorage.getItem("21-room-code");
    sessionStorage.removeItem("21-room-seat");
    if (saved) void read({ data: { code: saved } }).then((r) => { setRoom(r); setScreen("multi"); }).catch(() => { sessionStorage.removeItem("21-room-code"); sessionStorage.removeItem("21-room-seat"); });
    else { sessionStorage.removeItem("21-room-code"); sessionStorage.removeItem("21-room-seat"); }
  }, [read]);

  useEffect(() => {
    if (screen !== "multi" || room) return;
    let stopped = false;
    const refreshRooms = async () => {
      try { const items = await listPublic(); if (!stopped) setPublicRooms(items); }
      catch { if (!stopped) setError("Could not load public rooms. Try refreshing."); }
    };
    void refreshRooms();
    const timer = setInterval(() => void refreshRooms(), 4000);
    return () => { stopped = true; clearInterval(timer); };
  }, [screen, room?.code, listPublic]);

  useEffect(() => {
    if (!room || room.status !== "waiting" || !room.isPublic) return;
    let stopped = false;
    const refreshPublicRoomNumber = async () => {
      try {
        const items = await listPublic();
        if (!stopped) setPublicRooms(items);
      } catch {
        // Keep the last known room list if a refresh briefly fails.
      }
    };
    void refreshPublicRoomNumber();
    const timer = setInterval(() => void refreshPublicRoomNumber(), 2000);
    return () => { stopped = true; clearInterval(timer); };
  }, [room?.code, room?.status, room?.isPublic, listPublic]);

  useEffect(() => {
    if (!room || room.status === "closed") return;
    let stopped = false;
    let running = false;
    const refresh = async () => {
      if (running || document.hidden) return;
      running = true;
      try {
        const next = await read({ data: { code: room.code } });
        if (!stopped) {
          setRoom((prev) => prev && prev.code === next.code && next.version >= prev.version ? next : prev);
          setError("");
        }
      } catch (e) {
        if (!stopped) setError(e instanceof Error ? e.message : "Connection lost. Reconnecting…");
      } finally { running = false; }
    };
    const timer = setInterval(() => void refresh(), 1500);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { stopped = true; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [room?.code, room?.status, read]);

  const enterRoom = async (hosting: boolean, publicRoom = isPublicRoom) => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const next = hosting ? await create({ data: { isPublic: publicRoom } }) : await join({ data: { code: code.trim().toUpperCase() } });
      if (hosting && publicRoom) {
        try { setPublicRooms(await listPublic()); } catch { /* The room can still be created if the list refresh fails. */ }
      }
      sessionStorage.setItem("21-room-code", next.code);
      setRoom(next);
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't connect. Try again."); }
    finally { setBusy(false); }
  };

  const sendMove = async (action: RoomAction | "leave", index = 0) => {
    if (!room || busy) return;
    setBusy(true); setError("");
    try {
      const next = await act({ data: { code: room.code, version: room.version, action, index } });
      setRoom(next);
      if (action === "leave") { sessionStorage.removeItem("21-room-code"); sessionStorage.removeItem("21-room-seat"); setRoom(null); setScreen("menu"); }
    } catch (e) {
      if (action === "leave") {
        sessionStorage.removeItem("21-room-code"); sessionStorage.removeItem("21-room-seat");
        setRoom(null); setScreen("menu"); setError("");
      } else setError(e instanceof Error ? e.message : "Couldn't send your move. Try again.");
    }
    finally { setBusy(false); }
  };

  if (screen === "ai") return <TwentyOne difficulty={difficulty} onMenu={() => setScreen("menu")} />;
  if (screen === "story") return <StoryMode onBack={() => setScreen("menu")} isSignedIn={isSignedIn} />;
  if (room?.status === "playing") return <>
    {error && <div role="alert" className="bg-background p-3 text-center font-display text-primary">{error}</div>}
    <TwentyOne room={room} busy={busy} onAction={(action, index) => void sendMove(action, index)} onMenu={() => { if (window.confirm("Leave this room and end the match?")) void sendMove("leave"); }} />
  </>;

  return (
    <main className="game-menu min-h-dvh bg-menu-background font-display text-menu-ink">
      <AccountBar />
      {isAdmin && <button type="button" onClick={() => setAdminReportsOpen(true)} className="fixed right-4 top-16 z-40 rounded-md border border-[#b99a5c] bg-[#171411]/95 px-3 py-2 text-xs tracking-wide text-[#ead9b5] shadow-lg transition hover:bg-[#30271b] sm:right-6 sm:top-16 sm:text-sm" style={{ fontFamily: '"Rye", Georgia, serif' }}>Admin Reports</button>}
      {isAdmin && <button type="button" onClick={() => setGenerateCodeOpen(true)} className="fixed right-4 top-28 z-40 rounded-md border border-accent bg-menu-background px-3 py-2 text-xs tracking-wide text-menu-ink shadow-lg sm:right-6 sm:text-sm">Generate Code</button>}
      {generateCodeOpen && isAdmin && <GenerateCodePanel onClose={() => setGenerateCodeOpen(false)} />}
      {adminReportsOpen && isAdmin && <FeedbackAdminPanel onClose={() => setAdminReportsOpen(false)} />}
      <button
        type="button"
        onClick={() => { setRecoveryOpen(true); setRecoveryMessage(""); setRecoveryError(""); }}
        className="fixed bottom-4 right-4 z-40 rounded-md border border-[#b99a5c] bg-[#171411]/95 px-3 py-2 text-xs tracking-wide text-[#ead9b5] shadow-lg transition hover:bg-[#30271b] sm:bottom-6 sm:right-6 sm:text-sm"
        style={{ fontFamily: '"Rye", Georgia, serif' }}
      >
        Redeem Code
      </button>
      {recoveryOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => { if (!recoveryBusy) setRecoveryOpen(false); }} role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="recovery-code-title" className="w-full max-w-sm rounded-xl border border-[#b99a5c] bg-[#171411] p-5 text-[#ead9b5] shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="recovery-code-title" className="text-xl tracking-wide text-[#e2bd78]" style={{ fontFamily: '"Rye", Georgia, serif' }}>Redeem Code</h2>
              <button type="button" disabled={recoveryBusy} onClick={() => setRecoveryOpen(false)} className="rounded px-2 py-1 text-menu-muted hover:text-[#ead9b5]" aria-label="Close">✕</button>
            </div>
            <p className="mb-3 text-sm text-menu-muted">Enter a one-time code to claim its reward. You must be signed in.</p>
            <form className="space-y-3" onSubmit={async (event) => {
              event.preventDefault();
              if (recoveryBusy || !recoveryCode.trim()) return;
              setRecoveryBusy(true); setRecoveryError(""); setRecoveryMessage("");
              try {
                const result = await redeemCode({ data: { code: recoveryCode.trim() } });
                localStorage.setItem("story-trophies", String(result.trophies));
                localStorage.setItem("story-xp", String(result.xp));
                localStorage.setItem("story-chips", String(result.chips));
                localStorage.setItem("story-lives", String(result.lives));
                setMenuProgress({ xp: result.xp, trophies: result.trophies });
                const rewards = [
                  result.rewardTrophies ? result.rewardTrophies.toLocaleString() + " trophies" : "",
                  result.rewardChips ? result.rewardChips.toLocaleString() + " credits" : "",
                  result.rewardLives ? result.rewardLives.toLocaleString() + " lives" : "",
                  result.rewardXp ? result.rewardXp.toLocaleString() + " XP" : "",
                ].filter(Boolean).join(" and ");
                setRecoveryMessage("Code redeemed! You received " + rewards + ". Your trophy balance is now " + result.trophies.toLocaleString() + ".");
                setRecoveryCode("");
              } catch (e) {
                setRecoveryError(e instanceof Error ? e.message : "Could not redeem that code. Please try again.");
              } finally { setRecoveryBusy(false); }
            }}>
              <input aria-label="Redemption code" value={recoveryCode} onChange={(event) => setRecoveryCode(event.target.value.toUpperCase().replace(/\s/g, "").slice(0, 40))} autoComplete="off" spellCheck={false} placeholder="ENTER CODE" className="h-12 w-full rounded-md border border-accent/40 bg-black/40 px-3 text-center font-mono text-lg tracking-wider text-[#ead9b5] outline-none focus:border-[#e2bd78]" />
              {recoveryError && <p role="alert" className="text-center text-sm text-primary">{recoveryError}</p>}
              {recoveryMessage && <p role="status" className="text-center text-sm text-[#9bd49b]">{recoveryMessage}</p>}
              <Button type="submit" variant="menuGold" className="w-full" disabled={recoveryBusy || !recoveryCode.trim()}>{recoveryBusy ? "Redeeming..." : "Redeem"}</Button>
            </form>
          </section>
        </div>
      )}
      <button
        type="button"
        onClick={() => setFeedbackOpen(true)}
        className="fixed left-4 top-4 z-40 rounded-md border border-[#b99a5c] bg-[#171411]/95 px-3 py-2 text-xs tracking-wide text-[#ead9b5] shadow-lg transition hover:bg-[#30271b] sm:left-6 sm:top-6 sm:text-sm"
        style={{ fontFamily: '"Rye", Georgia, serif' }}
      >
        Bugs / Recommendations
      </button>
      {feedbackOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setFeedbackOpen(false)} role="presentation">
          <section role="dialog" aria-modal="true" aria-labelledby="menu-feedback-title" className="w-full max-w-lg rounded-xl border border-[#b99a5c] bg-[#171411] p-5 text-[#ead9b5] shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="menu-feedback-title" className="text-xl tracking-wide text-[#e2bd78]" style={{ fontFamily: '"Rye", Georgia, serif' }}>Bugs / Recommendations</h2>
              <button type="button" onClick={() => { setFeedbackOpen(false); setFeedbackMessage(""); setFeedbackError(""); }} className="rounded px-2 py-1 text-xl hover:bg-white/10" aria-label="Close feedback">×</button>
            </div>
            <p className="mb-4 text-sm text-[#d3c4a6]">Found a bug or have an idea to improve the game? Send it in here. Reports are private and only visible to the game administrator.</p>
            {feedbackMessage && <p role="status" className="mb-3 rounded-md border border-emerald-800 bg-emerald-950/40 p-3 text-sm text-emerald-200">{feedbackMessage}</p>}
            {feedbackError && <p role="alert" className="mb-3 rounded-md border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{feedbackError}</p>}
            <form onSubmit={async (event) => {
              event.preventDefault();
              if (feedbackSending) return;
              setFeedbackSending(true); setFeedbackError(""); setFeedbackMessage("");
              try {
                await sendFeedback({ data: { type: feedbackType, message: feedbackText.trim() } });
                setFeedbackMessage("Your report has been sent privately. Thank you!");
                setFeedbackText("");
              } catch (e) {
                setFeedbackError(e instanceof Error ? e.message : "Couldn't send your report. Please try again.");
              } finally { setFeedbackSending(false); }
            }} className="flex flex-col gap-3">
              <label className="text-xs uppercase tracking-widest text-[#c9ad78]" htmlFor="menu-feedback-type">Type</label>
              <select id="menu-feedback-type" value={feedbackType} onChange={(event) => setFeedbackType(event.target.value as "Bug report" | "Recommendation")} className="rounded-md border border-[#8e7448] bg-[#29231b] px-3 py-2 text-sm text-[#f4e7ca] outline-none focus:ring-2 focus:ring-[#c9ad78]">
                <option>Bug report</option>
                <option>Recommendation</option>
              </select>
              <label className="text-xs uppercase tracking-widest text-[#c9ad78]" htmlFor="menu-feedback-message">Your message</label>
              <textarea id="menu-feedback-message" value={feedbackText} onChange={(event) => setFeedbackText(event.target.value)} required minLength={8} maxLength={2000} rows={5} placeholder="Describe the bug or your idea..." className="resize-y rounded-md border border-[#8e7448] bg-[#29231b] px-3 py-2 text-sm text-[#f4e7ca] outline-none placeholder:text-[#9d8d70] focus:ring-2 focus:ring-[#c9ad78]" />
              <p className="text-[11px] leading-relaxed text-[#b8a98d]">Your message is saved privately. Only the game administrator can view it. Don’t include personal information.</p>
              <div className="mt-1 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setFeedbackOpen(false)}>Cancel</Button>
                <Button type="submit" variant="menuGold" disabled={feedbackText.trim().length < 8 || feedbackSending}>{feedbackSending ? "Sending…" : "Send privately"}</Button>
              </div>
            </form>
          </section>
        </div>
      )}
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col items-center px-6 pb-8 pt-6 sm:pt-8">
        <div className="menu-fan mb-5 flex justify-center gap-2 sm:gap-3" aria-hidden="true">
          {[1, 5, 9, 3, 11, 7].map((n, i) => <div key={n} className={`menu-card flex items-center justify-center rounded-sm bg-card text-2xl font-bold sm:text-3xl ${i >= 2 ? "text-primary" : "text-card-foreground"}`}>{n}</div>)}
        </div>
        <div className="menu-logo" aria-label="Twenty One">
          <span className="menu-logo-spade" aria-hidden="true">♠</span>
          <span className="menu-logo-wordmark"><span className="menu-logo-wordmark-text">TWENTY ONE</span><span className="menu-logo-shine" aria-hidden="true" /></span>
        </div>
        <p className="-mt-2 text-sm uppercase tracking-[0.4em] text-menu-muted sm:text-lg">A Deadly Card Game</p>
        <div className="menu-divider my-7 flex w-full items-center gap-5 text-accent" aria-hidden="true"><span className="h-px flex-1 bg-accent/25" />✦<span className="h-px flex-1 bg-accent/25" /></div>

        <div className="menu-panel w-full max-w-md space-y-4">
          {room?.status === "waiting" ? <>
            <h2 className="menu-heading text-center text-xl">{room.isPublic ? "Public room created" : "Your room code"}</h2>
            <div className="flex items-center justify-center gap-3">
              {room.isPublic ? (
                <output aria-label="Public room number" className="menu-room-code rounded-md px-5 py-2 text-3xl sm:text-4xl">
                  Room {Math.max(1, publicRooms.findIndex((item) => item.code === room.code) + 1)}
                </output>
              ) : (
                <>
                  <output aria-label="Room code" className="menu-room-code rounded-md px-5 py-2 text-3xl sm:text-4xl">{room.code}</output>
                  <Button variant="ghost" size="icon" title={copied ? "Copied" : "Copy room code"} aria-label="Copy room code" onClick={() => { void navigator.clipboard.writeText(room.code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => setError("Select the code to copy it.")); }}>{copied ? <Check /> : <Copy />}</Button>
                </>
              )}
            </div>
            <p role="status" className="flex items-center justify-center gap-2 text-sm text-menu-muted"><LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" />Waiting for another player…</p>
            <Button variant="menu" className="w-full" disabled={busy} onClick={() => void sendMove("leave")}>Exit room</Button>
          </> : room?.status === "closed" ? <>
            <h2 className="menu-heading text-center text-xl">Room closed</h2>
            <p className="text-center text-menu-muted">The other player left the room.</p>
            <Button variant="menu" className="w-full" onClick={() => { sessionStorage.removeItem("21-room-code"); sessionStorage.removeItem("21-room-seat"); setRoom(null); setScreen("menu"); }}>Back to menu</Button>
          </> : screen === "menu" ? <>
            {isSignedIn && <div className="mb-1 flex items-center justify-center gap-5 rounded-md border border-accent/30 bg-black/25 px-3 py-2 text-xs tracking-widest text-menu-muted"><span>LVL <strong className="ml-1 text-[#e8c77f]">{Math.floor(menuProgress.xp / 500) + 1}</strong></span><span className="h-4 w-px bg-accent/30" /><span>🏆 <strong className="ml-1 text-[#e8c77f]">{menuProgress.trophies.toLocaleString()}</strong></span></div>}
            <Button variant="menuGold" className="w-full" onClick={() => { setError(""); setScreen("multi"); }}>Multiplayer</Button>
            <div className="h-px bg-accent/20" />
            <Button variant="menu" className="w-full" onClick={() => setScreen("difficulty")}>AI</Button>
            <div className="space-y-1">
              <Button variant="menuGold" className={"w-full " + (!isSignedIn ? "cursor-not-allowed opacity-45 grayscale" : "")} disabled={!isSignedIn} onClick={() => setScreen("story")}>{!isSignedIn && <LockKeyhole className="mr-2 size-4" />}Story Mode</Button>
              {!isSignedIn && <p className="text-center text-xs tracking-wide text-menu-muted">Story Mode is only available once you sign in.</p>}
            </div>
            <Button variant="menu" className="w-full" onClick={() => setScreen("cosmetics")}>Cosmetics</Button>
          </> : screen === "cosmetics" ? <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="menu-heading text-xl">Card Cosmetics</h2>
              <span className="rounded-md border border-accent/30 bg-black/25 px-3 py-1 text-sm text-[#e8c77f]">🏆 {menuProgress.trophies.toLocaleString()}</span>
            </div>
            <p className="mb-4 text-center text-xs text-menu-muted">Buy a skin once, then equip it whenever you want. Only your cards use your equipped design.</p>
            {!isSignedIn && <p className="mb-3 text-center text-xs text-menu-muted">Sign in to buy and save card skins to your account.</p>}
            {cosmeticsError && <p role="alert" className="mb-3 text-center text-sm text-primary">{cosmeticsError}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([
                { id: "royal-blue", name: "Royal Blue", color: "#174a9c", number: "#174a9c" },
                { id: "green", name: "Emerald Green", color: "#176b43", number: "#176b43" },
                { id: "stained-glass", name: "Stained Glass", color: "#a8434b", number: "#e56b72" },
                { id: "black-silver-gold", name: "Obsidian Silver & Gold", color: "#111216", number: "#d8c28e" },
              ] as const).map((skin) => {
                const owned = ownedCardSkins.includes(skin.id);
                const equipped = equippedCardSkin === skin.id;
                return <section key={skin.id} className="rounded-lg border border-accent/30 bg-black/25 p-3">
                  <h3 className="mb-3 text-center font-semibold tracking-wide text-[#ead9b5]">{skin.name}</h3>
                  <div className="flex items-center justify-center gap-3">
                    <div className={`worn-card flex h-28 w-[4.5rem] flex-col items-center justify-center rounded-md text-3xl font-bold ${skin.id === "royal-blue" ? "card-number-blue" : skin.id === "green" ? "card-number-green" : "card-skin-stained-glass card-number-stained-red"}`} style={{ ["--tilt" as string]: "0deg" }}>
                      <span>{skin.id === "stained-glass" ? "6" : skin.id === "black-silver-gold" ? "8" : "21"}</span>
                    </div>
                    <div className={`worn-card card-back h-28 w-[4.5rem] rounded-md ${skin.id === "royal-blue" ? "card-skin-royal-blue" : skin.id === "green" ? "card-skin-green" : "card-skin-stained-glass"}`} aria-label={`${skin.name} card back preview`} />
                  </div>
                  <p className="my-3 text-center text-[11px] uppercase tracking-widest text-menu-muted">Front <span className="mx-2">·</span> Back</p>
                  <Button variant={equipped ? "menuGold" : "menu"} className="w-full" disabled={!isSignedIn || cosmeticsBusy || (!owned && menuProgress.trophies < (skin.id === "stained-glass" || skin.id === "black-silver-gold" ? 3000 : 20))} onClick={() => void purchaseOrEquipCardSkin(skin.id)}>
                    {cosmeticsBusy ? "Please wait..." : equipped ? "Equipped" : owned ? "Equip" : `Buy · ${skin.id === "stained-glass" || skin.id === "black-silver-gold" ? 3000 : 20} Trophies`}
                  </Button>
                </section>;
              })}
            </div>
          </> : screen === "difficulty" ? <>
            <h2 className="menu-heading mb-5 text-center text-xl">Choose difficulty</h2>
            {(["easy", "medium", "hard", "nightmare", "extreme", "deathwish"] as const).map((level) => <Button key={level} variant={level === "nightmare" ? "menuGold" : "menu"} className={`w-full ${level === "extreme" ? "extreme-difficulty-button" : level === "deathwish" ? "deathwish-difficulty-button" : ""}`} onClick={() => { setDifficulty(level); setScreen("ai"); }}>{level === "extreme" ? "EXTREME" : level === "deathwish" ? "DEATH WISH" : level}</Button>)}
          </> : screen === "multi" ? <>
            <h2 className="menu-heading mb-4 text-center text-xl">Multiplayer</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <section className="space-y-3 rounded-md border border-accent/25 bg-black/20 p-3">
                <Button variant="menuGold" className="w-full min-h-14" onClick={() => { setError(""); setScreen("create"); }}>Create Room</Button>
                <Button
                  variant="menu"
                  className="w-full min-h-14 px-2 py-2 text-sm leading-tight tracking-normal sm:text-base"
                  aria-expanded={showCodeForm}
                  aria-controls="join-room-code-form"
                  onClick={() => { setError(""); setShowCodeForm((v) => !v); }}
                >
                  {showCodeForm ? "Close Code Entry" : "Join with Code"}
                </Button>
                {showCodeForm && <form id="join-room-code-form" onSubmit={(e) => { e.preventDefault(); void enterRoom(false); }} className="space-y-3 rounded-md border border-accent/25 p-3">
                  <label htmlFor="room-code" className="block text-center text-sm text-menu-muted">Enter the 8-character room code</label>
                  <input id="room-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, "").slice(0, 8))} maxLength={8} autoComplete="off" spellCheck={false} placeholder="XXXXXXXX" className="menu-room-code h-14 w-full rounded-md text-center text-2xl outline-none focus:border-total-gold" />
                  <Button type="submit" variant="menu" className="w-full" disabled={busy || code.length !== 8}>Join room</Button>
                </form>}
              </section>
              <section className="min-h-48 space-y-2 rounded-md border border-accent/25 bg-black/20 p-3">
                <h3 className="menu-heading text-center">Active Public Games</h3>
                <p className="text-center text-xs text-menu-muted">Tap a room once to select it, then tap it again to join.</p>
                {publicRooms.length === 0 ? <p className="py-4 text-center text-sm text-menu-muted">No public rooms are open right now.</p> : publicRooms.map((item, index) => <button key={item.code} type="button" disabled={busy} onClick={() => {
                  if (selectedPublicCode !== item.code) { setSelectedPublicCode(item.code); return; }
                  setBusy(true); setError("");
                  void join({ data: { code: item.code } }).then((next) => {
                    sessionStorage.setItem("21-room-code", next.code);
                                  setRoom(next);
                  }).catch((e) => setError(e instanceof Error ? e.message : "Couldn't join this room.")).finally(() => setBusy(false));
                }} className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-md border px-3 py-3 text-left transition hover:border-accent hover:bg-accent/10 disabled:opacity-50 ${selectedPublicCode === item.code ? "border-total-gold bg-accent/15" : "border-accent/30 bg-black/25"}`}>
                  <span className="min-w-0 flex-1"><span className="block whitespace-nowrap font-semibold text-[#ead9b5]">Game {index + 1}</span><span className="block text-xs leading-snug text-menu-muted">{selectedPublicCode === item.code ? "Selected — tap again to join" : "Waiting for a player"}</span></span>
                  <span className="shrink-0 rounded border border-accent/30 px-3 py-1 font-mono text-lg text-[#e8c77f]">{index + 1}</span>
                </button>)}
              </section>
            </div>
          </> : screen === "create" ? <>
            <h2 className="menu-heading mb-4 text-center text-xl">Create Room</h2>
            <p className="text-center text-sm text-menu-muted">Choose whether your room should be public or private.</p>
            <Button variant="menuGold" className="w-full min-h-14" disabled={busy} onClick={() => { setIsPublicRoom(true); void enterRoom(true, true); }}>Public</Button>
            <Button variant="menu" className="w-full min-h-14" disabled={busy} onClick={() => { setIsPublicRoom(false); void enterRoom(true, false); }}>Private</Button>
          </> : null}
          {error && <p role="alert" className="text-center text-sm text-primary">{error}</p>}
          {screen !== "menu" && !room && <Button variant="ghost" className="mx-auto flex text-menu-muted" onClick={() => { setError(""); setScreen(screen === "create" ? "multi" : "menu"); }}><ArrowLeft />Back</Button>}
        </div>
      </div>
    </main>
  );
}