import { describe, expect, it } from "vitest";
import { winner } from "../lib/twentyone";

describe("winner", () => {
  it("closest to target wins", () => expect(winner(20, 18, 21)).toBe("player"));
  it("going over loses", () => expect(winner(22, 15, 21)).toBe("ai"));
  it("both over: lower wins", () => expect(winner(23, 25, 21)).toBe("player"));
  it("equal totals draw", () => expect(winner(19, 19, 21)).toBe("draw"));
  it("target changes", () => expect(winner(24, 20, 24)).toBe("player"));
});

import { aiKnowledge, aiStep, newGame, playTrump, resolve, total, type State, type TrumpId } from "../lib/twentyone";
const withTrump = (id: TrumpId): State => { const s = newGame(); s.turn = "player"; s.player.trumps = [id]; s.player.bet = 1; s.ai.bet = 1; return s; };
describe("multiple trump cards in one turn", () => {
  it("allows the player to play consecutive trump cards without ending their turn", () => {
    const initial = withTrump("twoup");
    initial.player.trumps.push("shield");
    initial.player.bet = 2;

    const first = playTrump(initial, 0);
    expect(first.turn).toBe("player");
    expect(first.player.trumps).toEqual(["shield"]);
    expect(first.player.bet).toBe(2);
    expect(first.ai.bet).toBe(3);

    const second = playTrump(first, 0);
    expect(second.turn).toBe("player");
    expect(second.player.trumps).toEqual([]);
    expect(second.player.bet).toBe(1);
    expect(second.passes).toBe(0);
    expect(second.lastTrump?.id).toBe("shield");
  });
});

describe("trump bets decide lives lost", () => {
  it("Two-Up: opponent who loses loses 3 lives", () => {
    const s = playTrump(withTrump("twoup"), 0);
    s.player.cards = [10, 9]; s.ai.cards = [2, 3];
    expect(resolve(s).ai.hp).toBe(7);
  });
  it("Shield: you lose 0 lives at bet 1", () => {
    const s = playTrump(withTrump("shield"), 0);
    s.player.cards = [2, 3]; s.ai.cards = [10, 9];
    expect(resolve(s).player.hp).toBe(10);
  });
});

describe("your exact target is private from Hoffman", () => {
  const hand = (hidden: number): State => {
    const s = newGame();
    s.turn = "ai";
    s.player.cards = [hidden, 6, 8];
    s.ai.cards = [4, 10];
    s.ai.trumps = ["draw7"];
    s.deck = [1, 2, 3, 5, 7, 9, 11].filter((c) => c !== hidden);
    return s;
  };

  it("shows Hoffman identical information whether you have 21 or 19", () => {
    const exact = hand(7);
    const below = hand(5);
    expect(total(exact.player)).toBe(21);
    expect(total(below.player)).toBe(19);
    expect(aiKnowledge(exact)).toEqual(aiKnowledge(below));
    expect(aiKnowledge(exact).playerVisible).toBe(14);
  });

  it("cannot peek at the deck to discover your hidden 7 and exact total", () => {
    const exact = aiStep(hand(7));
    const below = aiStep(hand(5));
    expect(exact.lastTrump?.id).toBe("draw7");
    expect(below.lastTrump?.id).toBe("draw7");
    expect(exact.ai.trumps).toEqual([]);
    expect(below.ai.trumps).toEqual([]);
  });
});
