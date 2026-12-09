export type TrumpId =
  | "draw2" | "draw3" | "draw4" | "draw5" | "draw6" | "draw7"
  | "remove" | "return" | "exchange" | "perfect" | "perfectplus" | "refresh"
  | "oneup" | "twoup" | "shield" | "insurance" | "handover" | "trumpshuffle" | "friendship" | "go17" | "allin" | "go24" | "go27";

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
  perfectplus: { name: "Perfect Draw +", text: "Draw the best possible card left and raise opponent's bet by 3." },
  refresh: { name: "Refresh", text: "Return your cards to the deck and draw two new ones." },
  oneup: { name: "One-Up", text: "Your opponent's bet goes up by 1 this round." },
  twoup: { name: "Two-Up", text: "Your opponent's bet goes up by 2 this round." },
  shield: { name: "Shield", text: "Your bet goes down by 1 this round." },
  insurance: { name: "Insurance", text: "Reduce your bet by 3 this round, down to a minimum of 0." },
  handover: { name: "Hand It Over", text: "Cancel the effect of your opponent’s most recently played trump card and draw two new trump cards." },
  trumpshuffle: { name: "Trump Refresh", text: "Discard all your trump cards and draw three new random ones." },
  friendship: { name: "Friendship", text: "You and your opponent each receive one random trump card." },
  go17: { name: "Go for 17", text: "The target becomes 17 this round." },
  go24: { name: "Go for 24", text: "The target becomes 24 this round." },
  go27: { name: "Go for 27", text: "The target becomes 27 this round." },
  allin: { name: "All In", text: "Increase both players' bets by 4. Each player can use All In only once per game." },
};


const ALL_TRUMPS = Object.keys(TRUMPS) as TrumpId[];

export type Side = "player" | "ai";
export type Difficulty = "easy" | "medium" | "hard" | "nightmare" | "extreme" | "deathwish";
export type Hand = { cards: number[]; trumps: TrumpId[]; hp: number; bet: number };
export type TrumpEvent = { side: Side; id: TrumpId; detail: string; seq: number };
export type Phase = "turn" | "roundOver" | "gameOver";
export type TrumpUndoFrame = { deck: number[]; playerCards: number[]; aiCards: number[]; playerBet: number; aiBet: number; target: number };
export type TrumpUndoSnapshot = { side: Side; before: TrumpUndoFrame; after: TrumpUndoFrame };
export type State = {
  deck: number[];
  player: Hand;
  ai: Hand;
  target: number;
  turn: Side;
  passes: number;
  /** Whether the current player has already used a trump card during this turn. */
  trumpUsedThisTurn?: boolean;
  phase: Phase;
  round: number;
  log: string[];
  result: string;
  lastTrump: TrumpEvent | null;
  lastTrumpUndo?: TrumpUndoSnapshot | null;
  /** All In is a once-per-player, whole-game trump. */
  allInUsed?: { player: boolean; ai: boolean };
  trumpHandLimit?: number;
};

export const START_HP = 10;
export const MAX_HAND_CARDS = 10;
export const other = (s: Side): Side => (s === "player" ? "ai" : "player");
export const total = (h: Hand) => h.cards.reduce((a, b) => a + b, 0);
const who = (s: Side) => (s === "player" ? "You" : "Hoffman");

export function randomTrump(): TrumpId {
  return ALL_TRUMPS[Math.floor(Math.random() * ALL_TRUMPS.length)] ?? "perfect";
}

function drawRandom(s: State, side: Side) {
  if (!s.deck.length || s[side].cards.length >= MAX_HAND_CARDS) return;
  const i = Math.floor(Math.random() * s.deck.length);
  const [c] = s.deck.splice(i, 1);
  if (c !== undefined) s[side].cards.push(c);
}

function giveTrump(s: State, side: Side) {
  const h = s[side];
  if (side === "player" && h.trumps.length >= (s.trumpHandLimit ?? 6)) return;
  const used = s.allInUsed?.[side] ?? false;
  const pool = used ? ALL_TRUMPS.filter((id) => id !== "allin") : ALL_TRUMPS;
  h.trumps.push(pool[Math.floor(Math.random() * pool.length)] ?? "perfect");
}

export function newGame(difficulty: Difficulty = "medium"): State {
  const state = startRound({
    deck: [], player: { cards: [], trumps: [], hp: difficulty === "deathwish" ? 3 : START_HP, bet: 1 },
    ai: { cards: [], trumps: [], hp: difficulty === "deathwish" ? 15 : START_HP, bet: 1 },
    target: 21, turn: "player", passes: 0, trumpUsedThisTurn: false, phase: "turn", round: 0, log: [], result: "", lastTrump: null, lastTrumpUndo: null, allInUsed: { player: false, ai: false }, trumpHandLimit: difficulty === "deathwish" ? 2 : 6,
  });
  if (difficulty === "extreme") state.ai.hp += 3;
  return state;
}

export function startRound(prev: State): State {
  const s = structuredClone(prev);
  s.deck = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  s.player.cards = []; s.ai.cards = [];
  s.player.bet = 1 + Math.floor(s.round / 3); s.ai.bet = s.player.bet;
  s.target = 21; s.passes = 0; s.trumpUsedThisTurn = false; s.phase = "turn"; s.result = "";
  s.round += 1;
  s.lastTrump = null;
  s.lastTrumpUndo = null;
  s.turn = s.round % 2 === 1 ? "player" : "ai";
  for (const side of ["player", "ai"] as Side[]) {
    drawRandom(s, side); drawRandom(s, side); giveTrump(s, side);
  }
  s.log = [`Round ${s.round}. Bet is ${s.player.bet}.`];
  return s;
}

export function hit(prev: State): State {
  const s = structuredClone(prev);
  const side = s.turn;
  if (!s.deck.length || s[side].cards.length >= MAX_HAND_CARDS) return s;
  drawRandom(s, side);
  if (Math.random() < 0.35) giveTrump(s, side);
  s.log.unshift(`${who(side)} drew a card.`);
  s.passes = 0;
  s.trumpUsedThisTurn = false;
  s.turn = other(side);
  return s;
}

export function stay(prev: State): State {
  const s = structuredClone(prev);
  s.log.unshift(`${who(s.turn)} stayed.`);
  s.passes += 1;
  s.trumpUsedThisTurn = false;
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
  s.allInUsed ??= { player: false, ai: false };
  if (id === "allin" && s.allInUsed[side]) {
    me.trumps.splice(index, 1);
    s.log.unshift(`${who(side)} has already used All In this game.`);
    return s;
  }
  me.trumps.splice(index, 1);
  const undoBefore: TrumpUndoFrame = { deck: [...s.deck], playerCards: [...s.player.cards], aiCards: [...s.ai.cards], playerBet: s.player.bet, aiBet: s.ai.bet, target: s.target };
  const n = id.startsWith("draw") ? Number(id.slice(4)) : 0;
  const me_ = side === "player" ? "your" : "Hoffman's";
  const opp_ = side === "player" ? "Hoffman's" : "your";
  const sub = side === "player" ? "You" : "Hoffman";
  let detail = "";
  if (n) {
    const i = s.deck.indexOf(n);
    if (me.cards.length >= MAX_HAND_CARDS) detail = `${sub} already has the maximum of ${MAX_HAND_CARDS} cards. Nothing was drawn.`;
    else if (i >= 0) { s.deck.splice(i, 1); me.cards.push(n); detail = `${sub} drew the ${n}.`; }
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
    if (me.cards.length >= MAX_HAND_CARDS) detail = `${sub} already has the maximum of ${MAX_HAND_CARDS} cards. Nothing was drawn.`;
    else if (s.deck.length) {
      const room = s.target - total(me);
      const fits = s.deck.filter((c) => c <= room);
      if (fits.length) {
        const pick = Math.max(...fits);
        s.deck.splice(s.deck.indexOf(pick), 1); me.cards.push(pick);
        detail = `${sub} drew the best safe card left: ${pick}.`;
      } else detail = `No card left could keep ${sub.toLowerCase()} at or below ${s.target}, so no card was drawn.`;
    } else detail = "The deck is empty.";
      } else if (id === "perfectplus") {
    opp.bet += 3;
    if (me.cards.length >= MAX_HAND_CARDS) detail = `${sub} already has the maximum of ${MAX_HAND_CARDS} cards. The opponent bet still increased by 3.`;
    else if (s.deck.length) {
      const room = s.target - total(me);
      const fits = s.deck.filter((c) => c <= room);
      if (fits.length) {
        const pick = Math.max(...fits);
        s.deck.splice(s.deck.indexOf(pick), 1); me.cards.push(pick);
        detail = `${sub} drew the best safe card (${pick}) and raised ${opp_} bet by 3!`;
      } else detail = `No card left could keep ${sub.toLowerCase()} at or below ${s.target}, so no card was drawn. ${opp_} bet still increased by 3!`;
    } else detail = `The deck is empty, but ${opp_} bet went up by 3!`;

  } else if (id === "refresh") {
    s.deck.push(...me.cards); me.cards = [];
    drawRandom(s, side); drawRandom(s, side);
    detail = `${sub} shuffled ${me_} hand back and drew two new cards.`;
  } else if (id === "oneup" || id === "twoup") {
    const up = id === "oneup" ? 1 : 2;    opp.bet += up; detail = `${opp_[0]?.toUpperCase()}${opp_.slice(1)} bet went up by ${up} to ${opp.bet}.`;
  } else if (id === "allin") {
    me.trumps = me.trumps.filter((trump) => trump !== "allin");
    me.bet += 3;
    opp.bet += 3;
    s.allInUsed[side] = true;
    detail = `${sub} played All In! Both players' bets increased by 4. Your bet is ${s.player.bet} and Hoffman's bet is ${s.ai.bet}. This player has used their All In for the game.`;
  } else if (id === "shield") {
    me.bet = Math.max(0, me.bet - 1); detail = `${me_[0]?.toUpperCase()}${me_.slice(1)} bet went down to ${me.bet}.`;
  } else if (id === "insurance") {
    const previousBet = me.bet;
    me.bet = Math.max(0, me.bet - 3);
    detail = `${me_[0]?.toUpperCase()}${me_.slice(1)} used Insurance: bet reduced from ${previousBet} to ${me.bet}.`;
  } else if (id === "handover") {
    const undo = s.lastTrumpUndo;
    if (undo && undo.side !== side) {
      const zone = (card: number, frame: TrumpUndoFrame) => frame.deck.includes(card) ? "deck" : frame.playerCards.includes(card) ? "player" : frame.aiCards.includes(card) ? "ai" : "none";
      for (let card = 1; card <= 11; card++) {
        const from = zone(card, undo.before), to = zone(card, undo.after);
        const current = zone(card, { deck: s.deck, playerCards: s.player.cards, aiCards: s.ai.cards, playerBet: 0, aiBet: 0, target: 0 });
        if (from === to || current !== to) continue;
        s.deck = s.deck.filter((value) => value !== card);
        s.player.cards = s.player.cards.filter((value) => value !== card);
        s.ai.cards = s.ai.cards.filter((value) => value !== card);
        if (from === "deck") s.deck.push(card);
        if (from === "player") s.player.cards.push(card);
        if (from === "ai") s.ai.cards.push(card);
      }
      s.player.bet -= undo.after.playerBet - undo.before.playerBet;
      s.ai.bet -= undo.after.aiBet - undo.before.aiBet;
      if (s.target === undo.after.target) s.target = undo.before.target;
      detail = `${sub} cancelled the effect of the opponent’s last trump card!`;
    } else detail = "There was no opponent trump effect to cancel."; 
    let received = 0;
    for (let i = 0; i < 2; i++) { const count = me.trumps.length; giveTrump(s, side); if (me.trumps.length > count) received++; }
    detail += ` Drew ${received} new trump card${received === 1 ? "" : "s"}.`;
    s.lastTrumpUndo = null;
  } else if (id === "trumpshuffle") {
    const discarded = me.trumps.length;
    me.trumps = [];
    for (let i = 0; i < 3; i++) giveTrump(s, side);
    detail = `${sub} discarded ${discarded} trump card${discarded === 1 ? "" : "s"} and drew ${me.trumps.length} new ones.`;
  } else if (id === "friendship") {
    const yourCount = me.trumps.length;
    const opponentCount = opp.trumps.length;
    giveTrump(s, side);
    giveTrump(s, other(side));
    const yourReceived = me.trumps.length - yourCount;
    const opponentReceived = opp.trumps.length - opponentCount;
    detail = `Friendship: You received ${yourReceived} trump card${yourReceived === 1 ? "" : "s"} and your opponent received ${opponentReceived}.`;
  } else {
    s.target = id === "go17" ? 17 : id === "go24" ? 24 : 27;
    detail = `The target is now ${s.target}.`;
  }
  if (id !== "handover") s.lastTrumpUndo = { side, before: undoBefore, after: { deck: [...s.deck], playerCards: [...s.player.cards], aiCards: [...s.ai.cards], playerBet: s.player.bet, aiBet: s.ai.bet, target: s.target } };
  s.lastTrump = { side, id, detail, seq: (prev.lastTrump?.seq ?? 0) + 1 };
  // A trump changes the round state, so any earlier stand no longer counts.
  // The opponent must get a fresh chance to respond before the round can end.
  s.passes = 0;
  s.trumpUsedThisTurn = true;
  s.log.unshift(`${who(side)} played ${TRUMPS[id].name}.`);
  return s;
}

/** Who wins with these totals: closest to target without going over; both over → lower wins. */
export function winner(p: number, a: number, target: number, playerCardCount = 0, aiCardCount = 0): Side | "draw" {
  // Equal totals are decided by who used fewer cards.
  if (p === a) {
    if (playerCardCount !== aiCardCount) return playerCardCount < aiCardCount ? "player" : "ai";
    return "draw";
  }
  const pb = p > target, ab = a > target;
  if (pb && ab) return p < a ? "player" : "ai";
  if (pb) return "ai";
  if (ab) return "player";
  return p > a ? "player" : "ai";
}

export function resolve(s: State): State {
  const w = winner(total(s.player), total(s.ai), s.target, s.player.cards.length, s.ai.cards.length);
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

/** Hoffman knows face-up cards, not your first card or your exact total. */
export function aiKnowledge(s: State) {
  const faceUp = s.player.cards.slice(1);
  const known = new Set([...s.ai.cards, ...faceUp]);
  return {
    playerVisible: faceUp.reduce((a, b) => a + b, 0),
    unknown: Array.from({ length: 11 }, (_, i) => i + 1).filter((c) => !known.has(c)),
    deckCount: s.deck.length,
  };
}

/** One AI action: plays at most one trump, otherwise hits or stays. */
export function aiStep(s: State, difficulty: Difficulty = "medium"): State {
  const me = s.ai;
  const t = total(me);
  if (me.cards.length >= MAX_HAND_CARDS) return stay(s);
  const find = (id: TrumpId) => me.trumps.indexOf(id);
  const knowledge = aiKnowledge(s);
  const pVisible = knowledge.playerVisible;
  if (difficulty === "deathwish") {
    const handover = find("handover");
    if (handover >= 0 && s.lastTrump?.side === "player") return playTrump(s, handover);
    const remove = find("remove");
    if (remove >= 0 && s.player.cards.length > 1 && (pVisible >= s.target - 9 || t >= s.target - 4)) return playTrump(s, remove);
    if (t > s.target) {
      for (const id of ["return", "exchange", "refresh"] as TrumpId[]) {
        const i = find(id);
        if (i >= 0 && (id !== "exchange" || (me.cards.length > 1 && s.player.cards.length > 1))) return playTrump(s, i);
      }
    }
    if (t <= s.target) {
      const pp = find("perfectplus");
      if (pp >= 0 && s.target - t >= 1 && knowledge.deckCount) return playTrump(s, pp);
      for (const n of [7, 6, 5, 4, 3, 2]) {
        const i = find(("draw" + n) as TrumpId);
        if (i >= 0 && knowledge.unknown.includes(n) && t + n <= s.target) return playTrump(s, i);
      }
      if (t >= s.target - 4) {
        const pressure = find("twoup") >= 0 ? find("twoup") : find("oneup");
        if (pressure >= 0) return playTrump(s, pressure);
      }
      if (me.bet > 0 && (me.hp <= 8 || me.hp <= s.player.hp)) {
        const insurance = find("insurance");
        if (insurance >= 0) return playTrump(s, insurance);
        const shield = find("shield");
        if (shield >= 0) return playTrump(s, shield);
      }
      const allin = find("allin");
      if (allin >= 0 && !s.allInUsed?.ai && t >= s.target - 3 && me.hp > s.player.hp) return playTrump(s, allin);
      const friendship = find("friendship");
      if (friendship >= 0 && me.trumps.length < 2 && s.player.trumps.length < 2) return playTrump(s, friendship);
      const shuffle = find("trumpshuffle");
      if (shuffle >= 0 && me.trumps.length <= 1) return playTrump(s, shuffle);
    }
    const safeDeathWish = knowledge.unknown.length ? knowledge.unknown.filter((card) => t + card <= s.target).length / knowledge.unknown.length : 0;
    const oppEstimate = pVisible + (knowledge.unknown.length ? knowledge.unknown.reduce((a,b)=>a+b,0) / knowledge.unknown.length : 0);
    if (knowledge.deckCount && t < s.target && (t <= s.target - 5 || (t < oppEstimate ? safeDeathWish > 0.18 : safeDeathWish > 0.72))) return hit(s);
    return stay(s);
  }
  if (difficulty === "easy") {
    if (t > s.target) {
      const i = find("return");
      if (i >= 0) return playTrump(s, i);
    }
    return knowledge.deckCount && t < s.target - 5 ? hit(s) : stay(s);
  }
  if (difficulty === "hard" || difficulty === "nightmare" || difficulty === "extreme") {
    const remove = find("remove");
    if (remove >= 0 && pVisible >= s.target - 8 && t <= s.target) return playTrump(s, remove);
    if (t > s.target) {
      const last = me.cards.at(-1);
      const theirs = s.player.cards.at(-1);
      const exchange = find("exchange");
      if (exchange >= 0 && last !== undefined && theirs !== undefined && s.player.cards.length > 1 && t - last + theirs <= s.target) return playTrump(s, exchange);
      const refresh = find("refresh");
      if (refresh >= 0 && !me.trumps.some((id) => id === "return" || id === "go24" || id === "go27")) return playTrump(s, refresh);
    }
  }
  if (difficulty === "extreme") {
    // EXTREME uses stronger tactical trump cards before taking ordinary turns.
    if (t <= s.target && me.cards.length < MAX_HAND_CARDS) {
      const best = find("perfectplus");
      if (best >= 0 && s.target - t >= 1 && knowledge.deckCount) return playTrump(s, best);
      for (const n of [7, 6, 5, 4, 3, 2]) {
        const i = find(("draw" + n) as TrumpId);
        if (i >= 0 && knowledge.unknown.includes(n) && t + n <= s.target) return playTrump(s, i);
      }
    }
    if (t <= s.target && t >= s.target - 3) {
      const pressure = find("twoup") >= 0 ? find("twoup") : find("oneup");
      if (pressure >= 0) return playTrump(s, pressure);
    }
    if (me.bet > 1 && me.hp <= s.player.hp) {
      const shield = find("shield");
      if (shield >= 0) return playTrump(s, shield);
    }
  }
  if (t > s.target) {
    for (const id of ["return", "go24", "go27", "exchange"] as TrumpId[]) {
      const i = find(id);
      if (i >= 0 && (id !== "go24" || t <= 24)) return playTrump(s, i);
    }
  }
  for (let n = 2; n <= 7; n++) {
    const i = find(`draw${n}` as TrumpId);
    if (i >= 0 && knowledge.unknown.includes(n) && t + n <= s.target) return playTrump(s, i);
  }
  const pf = find("perfectplus") >= 0 ? find("perfectplus") : find("perfect");
  if (pf >= 0 && s.target - t >= 2 && knowledge.deckCount) return playTrump(s, pf);
  if (pVisible >= s.target - 6) {
    const r = find("remove");
    if (r >= 0 && s.player.cards.length > 1) return playTrump(s, r);
  }
  if (t >= s.target - 3 && t <= s.target) {
    for (const id of ["twoup", "oneup"] as TrumpId[]) {
      const i = find(id); if (i >= 0) return playTrump(s, i);
    }
  }
    const allin = find("allin");
  if (allin >= 0 && !s.allInUsed?.ai && t >= s.target - 2 && t <= s.target && me.hp >= s.player.hp) return playTrump(s, allin);
  const sh = find("shield");
  if (sh >= 0 && me.bet > 1) return playTrump(s, sh);
  const safe = knowledge.unknown.length
    ? knowledge.unknown.filter((c) => t + c <= s.target).length / knowledge.unknown.length
    : 0;
  const estimatedOpponent = pVisible + (knowledge.unknown.length ? knowledge.unknown.reduce((a, b) => a + b, 0) / knowledge.unknown.length : 0);
  const threshold = difficulty === "extreme"
    ? (t < estimatedOpponent ? 0.08 : 0.97)
    : difficulty === "nightmare" ? (t < estimatedOpponent ? 0.2 : 0.88)
    : difficulty === "hard" ? (t < estimatedOpponent ? 0.4 : 0.7) : 0.55;
  if (knowledge.deckCount && t < s.target && (t <= s.target - 7 || safe > threshold)) return hit(s);
  return stay(s);
}

