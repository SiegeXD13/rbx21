import { hit, newGame, other, playTrump, startRound, stay, type Side, type State } from "./twentyone";

export type RoomAction = "draw" | "stay" | "trump" | "next" | "restart" | "rematch";
export type RoomTimeout = {
  message: "TIMES UP!" | "OPPONENT DIDN'T MOVE...";
  at: number;
};
export type RoomView = {
  code: string;
  isPublic: boolean;
  status: "waiting" | "playing" | "closed";
  version: number;
  state: State;
  opponentTrumps: number;
  turnDeadline: number | null;
  timeout: RoomTimeout | null;
  serverNow: number;
  rematchRequestedByMe: boolean;
  rematchRequestedByOpponent: boolean;
};

export function roomGameAction(state: State, seat: Side, action: RoomAction, index = 0): State {
  if (action === "rematch") throw new Error("Rematches are handled by the room server.");
  if (action === "next" || action === "restart") {
    if (action === "next" && state.phase !== "roundOver") throw new Error("The round is not over yet.");
    if (action === "restart" && state.phase !== "gameOver") throw new Error("The game is not over yet.");
    return action === "next" ? startRound(state) : newGame();
  }
  if (state.phase !== "turn" || state.turn !== seat) throw new Error("Wait for your turn.");
  if (action === "draw") {
    if (!state.deck.length) throw new Error("The deck is empty.");
    return hit(state);
  }
  if (action === "trump") {
    if (state.trumpUsedThisTurn) throw new Error("You can only use one trump card per turn.");
    if (!state[seat].trumps[index]) throw new Error("That trump card is no longer available.");
    return playTrump(state, index);
  }
  return stay(state);
}

function perspectiveText(text: string, seat: Side) {
  if (seat === "player") return text.replaceAll("Hoffman", "Opponent");
  return text.replace(/Hoffman's/g, "__OWN__").replace(/Hoffman/g, "__YOU__")
    .replace(/You're/g, "Opponent is").replace(/You/g, "Opponent")
    .replace(/your/g, "opponent's").replace(/Your/g, "Opponent's")
    .replace(/__OWN__/g, "Your").replace(/__YOU__/g, "You")
    .replace(/Opponent win\b/g, "Opponent wins").replace(/Opponent take\b/g, "Opponent takes")
    .replace(/You wins\b/g, "You win").replace(/You takes\b/g, "You take");
}

/** Only this projection may leave the server: never reveal deck values or opponent trumps. */
export function roomPlayerView(state: State, seat: Side): State {
  const view = structuredClone(state);
  view.player = structuredClone(state[seat]);
  view.ai = structuredClone(state[other(seat)]);
  view.turn = state.turn === seat ? "player" : "ai";
  view.deck = state.deck.map(() => 0);
  view.ai.trumps = [];
  view.lastTrumpUndo = null;
  if (state.phase === "turn" && view.ai.cards.length) view.ai.cards[0] = 0;
  view.log = state.log.slice(0, 5).map((line) => perspectiveText(line, seat));
  view.result = perspectiveText(state.result, seat);
  if (view.lastTrump) {
    view.lastTrump.side = state.lastTrump?.side === seat ? "player" : "ai";
    view.lastTrump.detail = perspectiveText(view.lastTrump.detail, seat);
  }
  return view;
}
