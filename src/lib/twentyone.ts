export type TrumpId =
  | "draw2" | "draw3" | "draw4" | "draw5" | "draw6" | "draw7"
  | "remove" | "return" | "exchange" | "perfect" | "refresh"
  | "oneup" | "twoup" | "shield" | "go17" | "go24" | "go27";

export const TRUMPS: Record<TrumpId, { name: string; text: string }> = {
  draw2: { name: "2 Card", text: "Draw the 2 card, if it's still in the deck." },
  draw3: { name: "3 Card", text: "Draw the 3 card, if it's still in the deck." },
  draw4: { name: "4 Card", text: "Draw the 4 card, if it's still in the deck." },
  draw5: { name: "5 Card", text: "Draw the 5 card, if it's still in the deck." },
  draw6: { name: "6 Card", text: "Draw the 6 card, if it's still in the deck." },
  draw7: { name: "7 Card", text: "Draw the 7 card, if it's still in the deck." },
  remove: { name: "Remove", text: "Return your opponent's last face-up card to the deck." },
  return: { name: "Return", text: "Return your last face-up card to the deck." },
  exchange: { name: "Exchange", text: "Swap your last face-up card with your opponent's." },
  perfect: { name: "Perfect Draw", text: "Draw the best possible card from the deck." },
  refresh: { name: "Refresh", text: "Return your cards to the deck and draw two new ones." },
  oneup: { name: "One-Up", text: "Your opponent's bet goes up by 1 this round." },
  twoup: { name: "Two-Up", text: "Your opponent's bet goes up by 2 this round." },
  shield: { name: "Shield", text: "Your bet goes down by 1 this round." },
  go17: { name: "Go for 17", text: "The target becomes 17 this round." },
  go24: { name: "Go for 24", text: "The target becomes 24 this round." },
  go27: { name: "Go for 27", text: "The target becomes 27 this round." },
};

const ALL_TRUMPS = Object.keys(TRUMPS) as TrumpId[];

export type Side = "player" | "ai";
export type Hand = { cards: number[]; trumps: TrumpId[]; hp: number; bet: number };
export type TrumpEvent = { side: Side; id: TrumpId; detail: string; seq: number };
export type Phase = "turn" | "roundOver" | "gameOver";
export type State = {
  deck: number[];
  player: Hand;
  ai: Hand;
  target: number;
  turn: Side;
  passes: number;
  phase: Phase;
  round: number;
  log: string[];
  result: string;
  lastTrump: TrumpEvent | null;
};

export const START_HP = 10;
export const other = (s: Side): Side => (s === "player" ? "ai" : "player");
export const total = (h: Hand) => h.cards.reduce((a, b) => a + b, 0);
const who = (s: Side) => (s === "player" ? "You" : "Hoffman");

export function randomTrump(): TrumpId {
  return ALL_TRUMPS[Math.floor(Math.random() * ALL_TRUMPS.length)] ?? "perfect";
}

function drawRandom(s: State, side: Side) {
  if (!s.deck.length) return;
  const i = Math.floor(Math.random() * s.deck.length);
  const [c] = s.deck.splice(i, 1);
  if (c !== undefined) s[side].cards.push(c);
}

function giveTrump(h: Hand) {
  if (h.trumps.length < 6) h.trumps.push(randomTrump());
}

export function newGame(): State {
  return startRound({
    deck: [], player: { cards: [], trumps: [], hp: START_HP, bet: 1 },
    ai: { cards: [], trumps: [], hp: START_HP, bet: 1 },
    target: 21, turn: "player", passes: 0, phase: "turn", round: 0, log: [], result: "", lastTrump: null,
  });
}

export function startRound(prev: State): State {
  const s = structuredClone(prev);
  s.deck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  s.player.cards = []; s.ai.cards = [];
  s.player.bet = 1 + Math.floor(s.round / 3); s.ai.bet = s.player.bet;
  s.target = 21; s.passes = 0; s.phase = "turn"; s.result = "";
  s.round += 1;
  s.lastTrump = null;
  s.turn = s.round % 2 === 1 ? "player" : "ai";
  for (const side of ["player", "ai"] as Side[]) {
    drawRandom(s, side); drawRandom(s, side); giveTrump(s[side]);
  }
  s.log = [`Round ${s.round}. Bet is ${s.player.bet}.`];
  return s;
}

export function hit(prev: State): State {
  const s = structuredClone(prev);
  const side = s.turn;
  if (!s.deck.length) return s;
  drawRandom(s, side);
  if (Math.random() < 0.35) giveTrump(s[side]);
  s.log.unshift(`${who(side)} drew a card.`);
  s.passes = 0;
  s.turn = other(side);
  return s;
}

export function stay(prev: State): State {
  const s = structuredClone(prev);
  s.log.unshift(`${who(s.turn)} stayed.`);
  s.passes += 1;
  s.turn = other(s.turn);
  return s.passes >= 2 ? resolve(s) : s;
}

export function playTrump(prev: State, index: number): State {
  const s = structuredClone(prev);
  const side = s.turn;
  const me = s[side];
  const opp = s[other(side)];
  const id = me.trumps[index];
  if (!id) return s;
  me.trumps.splice(index, 1);
  const n = id.startsWith("draw") ? Number(id.slice(4)) : 0;
  const me_ = side === "player" ? "your" : "Hoffman's";
  const opp_ = side === "player" ? "Hoffman's" : "your";
  const sub = side === "player" ? "You" : "Hoffman";
  let detail = "";
  if (n) {
    const i = s.deck.indexOf(n);
    if (i >= 0) { s.deck.splice(i, 1); me.cards.push(n); detail = `${sub} drew the ${n}.`; }
    else detail = `The ${n} wasn't in the deck. Nothing happened.`;
  } else if (id === "remove") {
    const c = opp.cards.length > 1 ? opp.cards.pop() : undefined;
    if (c !== undefined) { s.deck.push(c); detail = `${opp_[0]?.toUpperCase()}${opp_.slice(1)} ${c} went back into the deck.`; }
    else detail = "There was no face-up card to remove.";
  } else if (id === "return") {
    const c = me.cards.length > 1 ? me.cards.pop() : undefined;
    if (c !== undefined) { s.deck.push(c); detail = `${sub} put the ${c} back into the deck.`; }
    else detail = "There was no face-up card to return.";
  } else if (id === "exchange") {
    const a = me.cards.length > 1 ? me.cards.pop() : undefined;
    const b = a !== undefined && opp.cards.length > 1 ? opp.cards.pop() : undefined;
    if (a !== undefined && b !== undefined) { me.cards.push(b); opp.cards.push(a); detail = `${sub} swapped a ${a} for ${opp_} ${b}.`; }
    else { if (a !== undefined) me.cards.push(a); detail = "There was nothing to swap."; }
  } else if (id === "perfect") {
    if (s.deck.length) {
      const room = s.target - total(me);
      const fits = s.deck.filter((c) => c <= room);
      const pick = fits.length ? Math.max(...fits) : Math.min(...s.deck);
      s.deck.splice(s.deck.indexOf(pick), 1); me.cards.push(pick);
      detail = `${sub} drew the best card left: ${pick}.`;
    } else detail = "The deck is empty.";
  } else if (id === "refresh") {
    s.deck.push(...me.cards); me.cards = [];
    drawRandom(s, side); drawRandom(s, side);
    detail = `${sub} shuffled ${me_} hand back and drew two new cards.`;
  } else if (id === "oneup" || id === "twoup") {
    const up = id === "oneup" ? 1 : 2;
    opp.bet += up; detail = `${opp_[0]?.toUpperCase()}${opp_.slice(1)} bet went up by ${up} to ${opp.bet}.`;
  } else if (id === "shield") {
    me.bet = Math.max(0, me.bet - 1); detail = `${me_[0]?.toUpperCase()}${me_.slice(1)} bet went down to ${me.bet}.`;
  } else {
    s.target = id === "go17" ? 17 : id === "go24" ? 24 : 27;
    detail = `The target is now ${s.target}.`;
  }
  s.lastTrump = { side, id, detail, seq: (prev.lastTrump?.seq ?? 0) + 1 };
  s.log.unshift(`${who(side)} played ${TRUMPS[id].name}.`);
  return s;
}

/** Who wins with these totals: closest to target without going over; both over → lower wins. */
export function winner(p: number, a: number, target: number): Side | "draw" {
  const pb = p > target, ab = a > target;
  if (pb && ab) return p === a ? "draw" : p < a ? "player" : "ai";
  if (pb) return "ai";
  if (ab) return "player";
  return p === a ? "draw" : p > a ? "player" : "ai";
}

export function resolve(s: State): State {
  const w = winner(total(s.player), total(s.ai), s.target);
  if (w === "draw") s.result = "It's a draw. Nobody gets hurt.";
  else {
    const loser = other(w);
    s[loser].hp = Math.max(0, s[loser].hp - s[loser].bet);
    s.result = w === "player"
      ? `You win the round. Hoffman takes ${s.ai.bet} damage.`
      : `Hoffman wins the round. You take ${s.player.bet} damage.`;
  }
  s.phase = s.player.hp <= 0 || s.ai.hp <= 0 ? "gameOver" : "roundOver";
  return s;
}

/** One AI action: plays at most one trump, otherwise hits or stays. */
export function aiStep(s: State): State {
  const me = s.ai;
  const t = total(me);
  const find = (id: TrumpId) => me.trumps.indexOf(id);
  const pVisible = s.player.cards.slice(1).reduce((a, b) => a + b, 0);
  if (t > s.target) {
    for (const id of ["return", "go24", "go27", "exchange"] as TrumpId[]) {
      const i = find(id);
      if (i >= 0 && (id !== "go24" || t <= 24)) return playTrump(s, i);
    }
  }
  for (let n = 2; n <= 7; n++) {
    const i = find(`draw${n}` as TrumpId);
    if (i >= 0 && s.deck.includes(n) && t + n <= s.target) return playTrump(s, i);
  }
  const pf = find("perfect");
  if (pf >= 0 && s.target - t >= 2 && s.deck.length) return playTrump(s, pf);
  if (pVisible >= s.target - 6) {
    const r = find("remove");
    if (r >= 0 && s.player.cards.length > 1) return playTrump(s, r);
  }
  if (t >= s.target - 3 && t <= s.target) {
    for (const id of ["twoup", "oneup"] as TrumpId[]) {
      const i = find(id); if (i >= 0) return playTrump(s, i);
    }
  }
  const sh = find("shield");
  if (sh >= 0 && me.bet > 1) return playTrump(s, sh);
  const unknown = [...s.deck, s.player.cards[0] ?? 0];
  const safe = unknown.filter((c) => t + c <= s.target).length / unknown.length;
  if (s.deck.length && t < s.target && (t <= s.target - 7 || safe > 0.55)) return hit(s);
  return stay(s);
}

export const MIN_BET = 1;
export const MAX_BET = 5;
/** Bet can change only on your turn before you have drawn. Changes both stakes; the loser loses lives equal to their bet. */
export function canChangeBet(s: State) {
  return s.phase === "turn" && s.turn === "player" && s.player.cards.length === 2 && s.ai.cards.length === 2;
}
export function changeBet(prev: State, delta: number): State {
  if (!canChangeBet(prev)) return prev;
  const s = structuredClone(prev);
  const next = Math.min(MAX_BET, Math.max(MIN_BET, s.player.bet + delta));
  const d = next - s.player.bet;
  if (!d) return s;
  s.player.bet = next;
  s.ai.bet = Math.max(0, s.ai.bet + d);
  s.log.unshift(`You ${d > 0 ? "raised" : "lowered"} the bet to ${next}.`);
  return s;
}
