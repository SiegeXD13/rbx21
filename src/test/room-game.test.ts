import { describe, expect, it } from "vitest";
import { newGame, total, aiStep, type State } from "../lib/twentyone";
import { roomGameAction, roomPlayerView } from "../lib/room-game";

function match(): State {
  const s = newGame(); s.turn = "player"; s.player.cards = [7, 6, 8]; s.ai.cards = [4, 10];
  s.deck = [1, 2, 3, 5, 9, 11]; s.ai.trumps = ["draw7"]; return s;
}
describe("private two-player rooms", () => {
  it("keeps your exact 21 visible only to you during play", () => {
    const s = match();
    const host = roomPlayerView(s, "player"); const guest = roomPlayerView(s, "ai");
    expect(total(host.player)).toBe(21);
    expect(guest.ai.cards).toEqual([0, 6, 8]);
    expect(total(guest.ai)).toBe(14);
    expect(host.deck).toEqual([0, 0, 0, 0, 0, 0]);
    expect(host.ai.trumps).toEqual([]);
    expect(guest.player.cards).toEqual([4, 10]);
    expect(s.player.cards[0]).toBe(7);
  });
  it("reveals both hidden cards only after the round ends", () => {
    const s = match(); s.phase = "roundOver";
    expect(roomPlayerView(s, "ai").ai.cards).toEqual([7, 6, 8]);
  });
  it("allows only the player whose turn it is to act", () => {
    expect(() => roomGameAction(match(), "ai", "draw")).toThrow("Wait for your turn");
    const next = roomGameAction(match(), "player", "stay");
    expect(next.turn).toBe("ai");
    expect(roomPlayerView(next, "ai").turn).toBe("player");
  });
  it("does not allow premature next rounds or restarts", () => {
    expect(() => roomGameAction(match(), "player", "next")).toThrow();
    expect(() => roomGameAction(match(), "ai", "restart")).toThrow();
  });
  it("applies trump bets and damage for either player", () => {
    const s = match(); s.turn = "ai"; s.ai.trumps = ["twoup"];
    const bet = roomGameAction(s, "ai", "trump", 0);
    expect(bet.player.bet).toBe(3);
    expect(roomPlayerView(bet, "player").player.bet).toBe(3);
  });
});
describe("three AI difficulty levels", () => {
  it("Easy stops earlier and does not use offensive trumps", () => {
    const s = match(); s.turn = "ai"; s.ai.cards = [9, 7]; s.ai.trumps = ["twoup"];
    expect(aiStep(s, "easy").turn).toBe("player");
    expect(aiStep(s, "easy").ai.cards).toEqual([9, 7]);
    expect(aiStep(s, "easy").ai.trumps).toEqual(["twoup"]);
  });
  it("Medium uses its existing safe draw-card strategy", () => {
    const s = match(); s.turn = "ai";
    expect(aiStep(s, "medium").lastTrump?.id).toBe("draw7");
  });
  it("Hard attacks threatening visible cards earlier than Medium", () => {
    const s = match(); s.turn = "ai"; s.player.cards = [7, 6, 7]; s.ai.cards = [10, 8]; s.ai.trumps = ["remove"];
    expect(aiStep(s, "hard").lastTrump?.id).toBe("remove");
    expect(aiStep(s, "medium").lastTrump).toBeNull();
  });
});