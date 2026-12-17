import { useEffect, useId, useState } from "react";
import { lowLifePulseDuration } from "../lib/low-life";
import { totalStatus } from "../lib/total-status";
import { Button } from "./ui/button";
import type { RoomAction, RoomView } from "../lib/room-game";
import {
  aiStep, hit, newGame, playTrump, startRound, stay, total, TRUMPS, START_HP, MAX_HAND_CARDS, type Difficulty, type State, type TrumpEvent, type TrumpId,
} from "../lib/twentyone";

function GameOverScene({ won, onRestart, onRematch, busy, multiplayer, storyMode, rematchRequested, opponentRequested }: {
  won: boolean; onRestart: () => void; onRematch?: () => void; busy: boolean;
  multiplayer: boolean; storyMode: boolean; rematchRequested: boolean; opponentRequested: boolean;
}) {
  return (
    <div className="ending-cinematic" role="dialog" aria-modal="true" aria-label={won ? "You won" : "You lose"}>
      <div className="ending-flicker" aria-hidden="true" />
      <div className="ending-title">
        <div className="ending-title-main">{won ? "YOU WON..." : "YOU LOSE"}</div>
        {won && <div className="ending-title-sub">but at what cost?</div>}
        {multiplayer ? (
          <div className="ending-rematch-area">
            <Button className="ending-rematch-button" disabled={busy || rematchRequested} onClick={onRematch}>
              {rematchRequested ? "Waiting for opponent..." : "Rematch"}
            </Button>
            {opponentRequested && !rematchRequested && <div className="ending-rematch-note">Your opponent wants a rematch</div>}
            {rematchRequested && <div className="ending-rematch-note">The game restarts when both players agree.</div>}
          </div>
        ) : <Button variant="ghost" className="btn mt-8 h-auto" disabled={busy} onClick={onRestart}>{storyMode ? "Continue" : "New game"}</Button>}
      </div>
    </div>
  );
}

function Card({ value, hidden, from, skin = "classic" }: { value: number; hidden?: boolean; from: "up" | "down"; skin?: string }) {
  const tilt = ((value * 37) % 7) - 3;
  const skinClass = skin === "royal-blue" ? "card-skin-royal-blue" : skin === "green" ? "card-skin-green" : skin === "stained-glass" ? "card-skin-stained-glass" : skin === "black-silver-gold" ? "card-skin-black-silver-gold" : "";
  const numberClass = skin === "royal-blue" ? "card-number-blue" : skin === "green" ? "card-number-green" : skin === "stained-glass" ? (value <= 5 ? "card-number-stained-blue" : "card-number-stained-red") : skin === "black-silver-gold" ? (value < 6 ? "card-number-black-silver" : "card-number-black-gold") : "";
  const stainedFaceClass = skin === "stained-glass" ? (value < 6 ? "card-face-stained-blue" : "card-face-stained-red") : skin === "black-silver-gold" ? (value < 6 ? "card-face-black-silver" : "card-face-black-gold") : "";
  return (
    <div
      style={{ ["--tilt" as string]: `${tilt}deg` }}
      className={`${from === "up" ? "deal-from-up" : "deal-from-down"} ${hidden ? "" : "card-face-reveal"} card-3d worn-card relative flex h-24 w-16 shrink-0 items-center justify-center rounded-md text-3xl font-bold sm:h-28 sm:w-20 ${hidden ? `card-back ${skinClass} text-primary` : `${skinClass} ${stainedFaceClass} text-card-foreground`}`}
    >
      {hidden ? "" : <span className={numberClass}>{value}</span>}
      {!hidden && <span className={`absolute top-1 left-1.5 text-xs opacity-70 ${numberClass}`}>{value}</span>}
    </div>
  );
}

function TrumpSymbol({ id, className = "" }: { id: TrumpId; className?: string }) {
  if (id === "insurance") {
    return (
      <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Honeycomb shield" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M60 7C44 17 28 21 12 23V54C12 81 31 101 60 113C89 101 108 81 108 54V23C92 21 76 17 60 7Z"
          fill="currentColor"
          fillOpacity=".08"
        />
        <path d="M60 7C44 17 28 21 12 23V54C12 81 31 101 60 113C89 101 108 81 108 54V23C92 21 76 17 60 7Z" />
        <g strokeWidth="2.1">
          <path d="M38 31L48 25L58 31V43L48 49L38 43Z" />
          <path d="M62 31L72 25L82 31V43L72 49L62 43Z" />
          <path d="M26 49L36 43L46 49V61L36 67L26 61Z" />
          <path d="M50 49L60 43L70 49V61L60 67L50 61Z" />
          <path d="M74 49L84 43L94 49V61L84 67L74 61Z" />
          <path d="M38 67L48 61L58 67V79L48 85L38 79Z" />
          <path d="M62 67L72 61L82 67V79L72 85L62 79Z" />
          <path d="M50 85L60 79L70 85V97L60 103L50 97Z" />
        </g>
      </svg>
    );
  }
  if (id === "perfectplus") {
    return (
      <span className={`relative inline-flex items-center justify-center leading-none ${className}`} aria-label="Perfect Draw Plus">
        <span className="text-[1em]">★</span>
        <span className="absolute -right-[0.01em] -top-[0.08em] text-[0.28em] font-black leading-none">+</span>
      </span>
    );
  }
  if (id === "allin") {
    return (
      <svg viewBox="0 0 120 90" className={className} role="img" aria-label="A huge pile of poker chips" fill="none" stroke="#c62835" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <g>
          <path d="M12 63v8c0 5 13 9 29 9s29-4 29-9v-8" />
          <ellipse cx="41" cy="63" rx="29" ry="9" />
          <path d="M12 55v8c0 5 13 9 29 9s29-4 29-9v-8" />
          <ellipse cx="41" cy="55" rx="29" ry="9" />
          <path d="M12 47v8c0 5 13 9 29 9s29-4 29-9v-8" />
          <ellipse cx="41" cy="47" rx="29" ry="9" />
        </g>
        <g>
          <path d="M53 39v8c0 5 12 9 27 9s27-4 27-9v-8" />
          <ellipse cx="80" cy="39" rx="27" ry="9" />
          <path d="M53 31v8c0 5 12 9 27 9s27-4 27-9v-8" />
          <ellipse cx="80" cy="31" rx="27" ry="9" />
          <path d="M53 23v8c0 5 12 9 27 9s27-4 27-9v-8" />
          <ellipse cx="80" cy="23" rx="27" ry="9" />
        </g>
        <g>
          <path d="M4 35v7c0 4 8 7 18 7s18-3 18-7v-7" />
          <ellipse cx="22" cy="35" rx="18" ry="7" />
          <path d="M4 27v8c0 4 8 7 18 7s18-3 18-7v-8" />
          <ellipse cx="22" cy="27" rx="18" ry="7" />
        </g>
        <path d="M22 27l4 3m-4-3-4 3M41 47l5 3m-5-3-5 3M80 23l5 3m-5-3-5 3" strokeWidth="2" />
      </svg>
    );
  }
  return <span className={className}>{trumpSymbol(id)}</span>;
}

function trumpSymbol(id: TrumpId): string {
  const symbols: Record<string, string> = {
    draw2: "②", draw3: "③", draw4: "④", draw5: "⑤", draw6: "⑥", draw7: "⑦",
    remove: "⊖", return: "↶", exchange: "⇄", perfect: "★", perfectplus: "★+", insurance: "⬡",
    refresh: "⟳", handover: "⇥", trumpshuffle: "♻", friendship: "♥", oneup: "↑1", twoup: "⇈", shield: "⛨", go17: "17",
    allin: "♦", go24: "24", go27: "27",
  };
  return symbols[id] ?? "★";
}

const totalClasses = {
  exact: "text-total-gold total-golden-glow",
  near: "text-total-gold",
  bust: "text-primary",
  normal: "text-foreground",
};

function BigTotal({ value, score, target, label }: { value: string; score: number | null; target: number; label: string }) {
  const status = totalStatus(score, target);
  return (
    <div className="flex shrink-0 flex-col items-center leading-none">
      <span className={`${status === "exact" ? "" : "total-glow"} text-5xl sm:text-6xl ${totalClasses[status]}`}>{value}</span>
      <span className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
    </div>
  );
}

const HEART_PATH =
  "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z";

function Heart({ on, i, low, pulseDuration }: { on: boolean; i: number; low: boolean; pulseDuration: number | null }) {
  const gid = "hg" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <span className="inline-flex" style={{ transform: `rotate(${((i * 13) % 9) - 4}deg)` }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${on ? `text-primary ${low ? "heart-low" : "heart-on"}` : "text-muted-foreground/45 heart-empty"}`} style={low && pulseDuration !== null ? ({ ["--heart-pulse-duration" as string]: `${pulseDuration}s` } as React.CSSProperties) : undefined}>
        {on ? (
          <>
            <defs>
              <linearGradient id={gid} x1="0.15" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="var(--heart-hi)" />
                <stop offset="45%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--heart-lo)" />
              </linearGradient>
              <radialGradient id={`${gid}-sheen`} cx="0.32" cy="0.22" r="0.42">
                <stop offset="0%" stopColor="oklch(1 0 0 / 0.7)" />
                <stop offset="100%" stopColor="oklch(1 0 0 / 0)" />
              </radialGradient>
            </defs>
            <path d={HEART_PATH} fill={`url(#${gid})`} stroke="var(--heart-lo)" strokeWidth="0.7" />
            <path d={HEART_PATH} fill={`url(#${gid}-sheen)`} />
          </>
        ) : <path d={HEART_PATH} fill="none" stroke="currentColor" strokeWidth="1.8" />}
      </svg>
    </span>
  );
}

function Hp({ hp, label, maxLives = START_HP, pulseDuration = null }: { hp: number; label: string; maxLives?: number; pulseDuration?: number | null }) {
  const low = hp > 0 && hp <= 4;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 uppercase tracking-widest text-muted-foreground">{label}</span>
      <div className="flex flex-wrap gap-0.5" role="img" aria-label={`${label}: ${hp} lives left`}>
        {Array.from({ length: Math.max(maxLives, hp) }, (_, i) => <Heart key={i} i={i} on={i < hp} low={low} pulseDuration={pulseDuration} />)}
      </div>
    </div>
  );
}

export default function TwentyOne({ difficulty = "medium", room, busy = false, onAction, onMenu, onStoryResult, onStoryForfeit }: {
  difficulty?: Difficulty;
  room?: RoomView;
  busy?: boolean;
  onAction?: (action: RoomAction, index?: number) => void;
  onMenu?: () => void;
  onStoryResult?: (won: boolean) => void;
  onStoryForfeit?: () => void;
}) {
  const [localState, setS] = useState<State | null>(null);
  const [equippedCardSkin, setEquippedCardSkin] = useState("classic");
  useEffect(() => {
    const readEquippedCardSkin = () => setEquippedCardSkin(localStorage.getItem("equipped-card-skin") || "classic");
    readEquippedCardSkin();
    window.addEventListener("storage", readEquippedCardSkin);
    return () => window.removeEventListener("storage", readEquippedCardSkin);
  }, []);
  const playerSkin = room?.playerCardSkin ?? equippedCardSkin;
  const opponentSkin = room?.opponentCardSkin ?? "classic";
  const deckSkinClass = playerSkin === "royal-blue" ? "card-skin-royal-blue" : playerSkin === "green" ? "card-skin-green" : playerSkin === "stained-glass" ? "card-skin-stained-glass" : "";
  const s = room?.state ?? localState;
  const opponent = room ? "Opponent" : "Hoffman";
  useEffect(() => {
    const initial = newGame(difficulty);
    setS(initial);
  }, []);

  const [shown, setShown] = useState<TrumpEvent | null>(null);
  const [selectedTrump, setSelectedTrump] = useState<number | null>(null);
  const [trumpFanOpen, setTrumpFanOpen] = useState(false);
  const [timerNow, setTimerNow] = useState(Date.now());
  const [serverOffset, setServerOffset] = useState(0);
  const [localTurnDeadline, setLocalTurnDeadline] = useState<number | null>(null);
  const [localTimeoutUntil, setLocalTimeoutUntil] = useState<number | null>(null);

  useEffect(() => {
    if (!room) return;
    setServerOffset(room.serverNow - Date.now());
  }, [room?.serverNow]);

  // In solo games, give the human player a fresh 30-second turn.
  // Hoffman continues to use the existing automatic AI delay.
  useEffect(() => {
    if (room || !s || s.phase !== "turn" || s.turn !== "player") {
      setLocalTurnDeadline(null);
      return;
    }
    setLocalTurnDeadline(Date.now() + (difficulty === "deathwish" ? 10_000 : difficulty === "extreme" ? 15_000 : 30_000));
    setLocalTimeoutUntil(null);
  }, [room, s?.phase, s?.turn, s?.round]);

  useEffect(() => {
    if (!room && !localTurnDeadline) return;
    const id = window.setInterval(() => setTimerNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [room?.turnDeadline, localTurnDeadline, localTimeoutUntil]);

  useEffect(() => {
    if (room || !localTurnDeadline || !s || s.phase !== "turn" || s.turn !== "player") return;
    const remaining = localTurnDeadline - Date.now();
    const id = window.setTimeout(() => {
      setS((current) => {
        if (!current || current.phase !== "turn" || current.turn !== "player") return current;
        return stay(current);
      });
      setLocalTurnDeadline(null);
      setLocalTimeoutUntil(Date.now() + 3500);
    }, Math.max(0, remaining));
    return () => window.clearTimeout(id);
  }, [room, localTurnDeadline, s?.phase, s?.turn, s?.round]);

  useEffect(() => {
    if (!localTimeoutUntil) return;
    const id = window.setTimeout(() => setLocalTimeoutUntil(null), Math.max(0, localTimeoutUntil - Date.now()));
    return () => window.clearTimeout(id);
  }, [localTimeoutUntil]);

  useEffect(() => {
    setSelectedTrump(null);
    setTrumpFanOpen(false);
  }, [s?.turn, s?.phase, s?.round, room?.status]);

  useEffect(() => {
    if (!s?.lastTrump) return;
    setShown(s.lastTrump);
    const id = setTimeout(() => setShown(null), 2500);
    return () => clearTimeout(id);
  }, [s?.lastTrump?.seq]);

  useEffect(() => {
    if (room || !s || s.phase !== "turn" || s.turn !== "ai") return;
    const wait = s.log[0]?.startsWith("Hoffman played") ? 2600 : 900;
    const id = setTimeout(() => setS((cur) => (cur ? aiStep(cur, difficulty) : cur)), wait);
    return () => clearTimeout(id);
  }, [s, room, difficulty]);

  const gameWon = s ? s.player.hp > 0 : false;
  if (!s) return <div className="min-h-dvh bg-background" />;
  const reveal = s.phase !== "turn";
  const myTurn = s.phase === "turn" && s.turn === "player" && !busy;
  const aiVisible = s.ai.cards.slice(1).reduce((a, b) => a + b, 0);
  const dangerPulse = lowLifePulseDuration(s.player.hp);
  const activeDeadline = room?.turnDeadline ?? localTurnDeadline;
  const secondsLeft = activeDeadline
    ? Math.max(0, Math.ceil((activeDeadline - (timerNow + (room ? serverOffset : 0))) / 1000))
    : null;
  const timeoutIsFresh = !!room?.timeout && timerNow + serverOffset - room.timeout.at <= 3500;
  const localTimeoutIsFresh = !room && !!localTimeoutUntil && timerNow <= localTimeoutUntil;
  const timeoutMessage = timeoutIsFresh
    ? room?.timeout?.message
    : localTimeoutIsFresh
      ? "TIMES UP!"
      : secondsLeft === 0 && room?.status === "playing"
        ? (s.turn === "player" ? "TIMES UP!" : "OPPONENT DIDN'T MOVE...")
        : null;



  return (
    <main className="vignette min-h-dvh bg-background font-display text-foreground">
      {s.phase === "gameOver" && (
        <GameOverScene
          won={gameWon}
          onRestart={() => onStoryResult ? onStoryResult(gameWon) : setS(newGame(difficulty))}
          onRematch={() => onAction?.("rematch")}
          busy={busy}
          multiplayer={!!room}
          storyMode={!!onStoryResult}
          rematchRequested={!!room?.rematchRequestedByMe}
          opponentRequested={!!room?.rematchRequestedByOpponent}
        />
      )}
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-4 px-4 py-5">
        {shown && (
          <div key={shown.seq} role="status" onClick={() => setShown(null)} className="trump-reveal fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6">
            <div className="worn-card max-w-xs rounded-lg p-6 text-center" style={{ ["--tilt" as string]: "0deg" }}>
              <div className="text-xs uppercase tracking-widest opacity-70">{shown.side === "player" ? "You played" : `${opponent} played`}</div>
              <div className="my-2 text-3xl text-primary">{TRUMPS[shown.id].name}</div>
              <div className="text-sm opacity-80">{TRUMPS[shown.id].text}</div>
              <div className="mt-4 border-t border-card-foreground/30 pt-3 text-base">{shown.detail}</div>
            </div>
          </div>
        )}

        {trumpFanOpen && s.player.trumps.length > 0 && (
          <div
            className="fixed inset-0 z-[65] flex items-center justify-center bg-black/45 px-3 backdrop-blur-[2px]"
            onClick={() => setTrumpFanOpen(false)}
            role="presentation"
          >
            <div className="w-full max-w-[1100px]">
              <div className="mb-3 text-center text-xs uppercase tracking-[0.25em] text-[#ead69b]">Choose a trump card</div>
              <div className="flex max-h-[72vh] items-center gap-2 overflow-x-auto overflow-y-hidden px-2 py-4">
                {s.player.trumps.map((id, i) => (
                  <button
                    key={`fan-${id}-${i}`}
                    type="button"
                    disabled={!myTurn}
                    onClick={(event) => {
                      event.stopPropagation();
                      setSelectedTrump(i);
                      setTrumpFanOpen(false);
                    }}
                    className={`trump-card-face ${playerSkin === "black-silver-gold" ? "trump-card-black-silver-gold" : "trump-card-ornate"} deal-from-up worn-card relative flex h-[min(52vw,210px)] min-h-[150px] w-[min(31vw,138px)] min-w-[105px] shrink-0 flex-col items-center justify-between overflow-hidden rounded-lg p-2.5 text-card-foreground shadow-xl transition-all duration-300 hover:-translate-y-3 hover:scale-105 hover:shadow-[0_0_32px_rgba(225,181,91,0.42)] disabled:cursor-not-allowed disabled:opacity-70`}
                    style={{ ["--tilt" as string]: "0deg" }}
                    aria-label={"Select " + TRUMPS[id].name}
                  >
                    <span className="self-start text-[9px] uppercase tracking-widest opacity-65">21 · Trump</span>
                    <TrumpSymbol id={id} className="trump-symbol-glow relative z-10 h-20 w-20 text-7xl leading-none text-primary" />
                    <span className="text-center">
                      <span className="block text-sm font-bold leading-tight">{TRUMPS[id].name}</span>
                      <span className="mt-1 block text-[10px] leading-tight opacity-75">{TRUMPS[id].text}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-2 text-center text-xs text-white/75">Tap a card to inspect it · Tap outside to close</div>
            </div>
          </div>
        )}
        {selectedTrump !== null && s.player.trumps[selectedTrump] && (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 p-6 backdrop-blur-[2px]"
            onClick={() => setSelectedTrump(null)}
            role="presentation"
          >
            <button
              type="button"
              disabled={!myTurn}
              onClick={(event) => {
                event.stopPropagation();
                const index = selectedTrump;
                setSelectedTrump(null);
                if (room) onAction?.("trump", index);
                else setS((current) => current ? playTrump(current, index) : current);
              }}
              className={`trump-card-face ${playerSkin === "black-silver-gold" ? "trump-card-black-silver-gold" : "trump-card-ornate"} worn-card relative flex h-[min(72vw,390px)] w-[min(54vw,270px)] flex-col items-center justify-between overflow-hidden rounded-xl p-5 text-card-foreground shadow-2xl transition-transform duration-300 hover:scale-[1.03] disabled:cursor-not-allowed`}
              style={{ ["--tilt" as string]: "0deg" }}
              aria-label={`Use ${TRUMPS[s.player.trumps[selectedTrump]].name}`}
            >
              <span className="self-start text-xs uppercase tracking-[0.2em] opacity-70">21 · Trump</span>
              <TrumpSymbol id={s.player.trumps[selectedTrump]} className="trump-symbol-glow relative z-10 h-48 w-56 text-[11rem] leading-none text-primary" />
              <span className="text-center">
                <span className="block text-2xl font-bold">{TRUMPS[s.player.trumps[selectedTrump]].name}</span>
                <span className="mt-2 block text-sm leading-relaxed opacity-80">{TRUMPS[s.player.trumps[selectedTrump]].text}</span>
              </span>
              <span className="absolute bottom-3 left-3 text-[10px] uppercase tracking-widest opacity-50">Tap again to use</span>
            </button>
          </div>
        )}

        <header className="flex items-end justify-between gap-2">
          <div className="flex items-center gap-3">
            {onMenu && s.phase !== "gameOver" && <Button variant="ghost" size="sm" onClick={onStoryForfeit ?? onMenu}>Menu</Button>}
            <h1 className="text-3xl tracking-wider text-primary">21</h1>
            <span className="text-xs text-muted-foreground">{room ? `Room ${room.code}` : difficulty}</span>
          </div>
          <div className="text-right text-xs text-muted-foreground">
              Round {s.round} · Target <span className="text-2xl text-foreground">{s.target}</span>
            </div>
        </header>

        <section
          className="felt relative overflow-hidden rounded-xl border border-border p-4"
          onClick={() => { if (selectedTrump !== null) setSelectedTrump(null); }}
        >
          <div className="lamp-dim pointer-events-none absolute inset-0" />
          <div className="spotlight pointer-events-none absolute inset-0" />
          {s.player.trumps.length > 0 && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelectedTrump(null);
                setTrumpFanOpen(true);
              }}
              className="absolute bottom-5 right-12 z-20 flex h-[142px] w-[230px] flex-col items-center justify-end"
              aria-label={`Open ${s.player.trumps.length} trump cards`}
            >
              <span className="relative block h-[112px] w-[220px]">
                {s.player.trumps.slice(0, Math.min(5, s.player.trumps.length)).map((id, i, shown) => {
                  const tilt = (i - (shown.length - 1) / 2) * 4;
                  return (
                    <span
                      key={`pile-${id}-${i}`}
                      className={`trump-card-back ${playerSkin === "black-silver-gold" ? "trump-card-black-silver-gold" : "trump-card-back-ornate"} worn-card absolute bottom-0 left-1/2 flex h-[104px] w-[72px] -translate-x-1/2 flex-col items-center justify-between rounded-lg border border-[#d6c49c] px-1.5 py-2 text-card-foreground shadow-xl transition-all duration-300`}
                      style={{ marginLeft: `${(i - (shown.length - 1) / 2) * 23}px`, transform: `translateX(-50%) rotate(${tilt}deg)`, ["--tilt" as string]: "0deg" }}
                    >
                      <span className="text-[9px] uppercase opacity-60">21</span>
                      <TrumpSymbol id={id} className="h-14 w-14 text-5xl leading-none text-primary" />
                      <span className="w-full truncate text-center text-[9px] font-bold">{TRUMPS[id].name}</span>
                    </span>
                  );
                })}
              </span>
              <span className="mt-1 rounded bg-black/65 px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#ead69b]">Trumps · {s.player.trumps.length}</span>
            </button>
          )}
          {(room?.status === "playing" || (!room && ((s.phase === "turn" && s.turn === "player") || localTimeoutIsFresh))) && (
            <div className="pointer-events-none absolute left-1/2 top-0 z-10 flex h-[100px] w-[220px] -translate-x-1/2 items-center justify-center px-2 text-center" aria-live="polite">
              {timeoutMessage ? (
                <span className="animate-pulse text-[clamp(1rem,3vw,1.5rem)] font-bold leading-tight text-[#ff2424]" style={{ fontFamily: '"Rye", Georgia, serif' }}>
                  {timeoutMessage}
                </span>
              ) : (
                <span className={`text-[42px] leading-none tabular-nums transition-colors duration-200 ${secondsLeft !== null && secondsLeft <= 10 ? "text-[#ff2424]" : "text-[#ead69b]"}`} style={{ fontFamily: '"Rye", Georgia, serif' }}>
                  {secondsLeft ?? 30}
                </span>
              )}
            </div>
          )}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Hp hp={s.ai.hp} label={opponent} maxLives={difficulty === "deathwish" ? 15 : difficulty === "extreme" ? 13 : START_HP} />
            <span className="text-xs text-muted-foreground">
              Bet {s.ai.bet} · Trumps {room?.opponentTrumps ?? s.ai.trumps.length} · {reveal ? total(s.ai) : `? + ${aiVisible}`}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 gap-2 overflow-x-auto p-3">
              {s.ai.cards.map((c, i) => <Card key={`${s.round}-${i}-${c}`} value={c} hidden={i === 0 && !reveal} from="down" skin={opponentSkin} />)}
            </div>
            <BigTotal value={reveal ? String(total(s.ai)) : `?+${aiVisible}`} score={reveal ? total(s.ai) : null} target={s.target} label={opponent} />
          </div>

          <div className="my-4 flex min-h-12 items-center justify-center gap-4 text-center text-sm">
            <div className={`deck-stack shrink-0 ${deckSkinClass}`} aria-label="Card draw pile" />
            {s.phase === "turn" ? (
              <span className={myTurn ? "text-primary" : "text-muted-foreground"}>
                {busy ? "Sending move…" : myTurn ? "Your move." : room ? "Opponent's move…" : "Hoffman is thinking…"}
              </span>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span>{s.result}</span>
                {s.phase === "gameOver" ? (
                  <>
                    <span className="text-xl text-primary">{s.player.hp > 0 ? "You survived." : "You're dead."}</span>
                    <Button variant="ghost" className="btn h-auto" disabled={busy} onClick={() => room ? onAction?.("restart") : setS(newGame())}>New game</Button>
                  </>
                ) : (
                  <Button variant="ghost" className="btn h-auto" disabled={busy} onClick={() => room ? onAction?.("next") : setS(startRound(s))}>Next round</Button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 overflow-x-auto p-3">
              {s.player.cards.length > 5 ? (
                <div className="grid w-max grid-cols-5 gap-x-1">
                  {s.player.cards.map((c, i) => (
                    <div
                      key={`${s.round}-${i}-${c}`}
                      className={`relative shrink-0 ${i >= 5 ? "-mt-12 sm:-mt-14" : ""}`}
                      style={{ zIndex: i >= 5 ? 10 + i : 1 + i }}
                    >
                      <Card value={c} from="up" skin={playerSkin} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex min-w-0 items-center">
                  {s.player.cards.map((c, i) => (
                    <div key={`${s.round}-${i}-${c}`} className="relative shrink-0">
                      <Card value={c} from="up" />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <BigTotal value={String(total(s.player))} score={total(s.player)} target={s.target} label={`You / ${s.target}`} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <Hp hp={s.player.hp} label="You" maxLives={difficulty === "deathwish" ? 3 : START_HP} pulseDuration={dangerPulse} />
            <span className="text-xs text-muted-foreground">
              Bet {s.player.bet} · Total{" "}
              <span className={totalClasses[totalStatus(total(s.player), s.target)]}>{total(s.player)}</span>
            </span>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" className="btn h-auto" disabled={!myTurn || !s.deck.length || s.player.cards.length >= MAX_HAND_CARDS} onClick={() => room ? onAction?.("draw") : setS(hit(s))}>Hit</Button>
          <Button variant="ghost" className="btn h-auto" disabled={!myTurn} onClick={() => room ? onAction?.("stay") : setS(stay(s))}>Stand</Button>
        </div>

        <section className="text-xs text-muted-foreground">
          {s.log.slice(0, 5).map((l, i) => <div key={i} className={i ? "opacity-60" : ""}>{l}</div>)}
        </section>
      </div>
    </main>
  );
}
