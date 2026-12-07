import { describe, expect, it } from "vitest";
import { winner } from "../lib/twentyone";

describe("winner", () => {
  it("closest to target wins", () => expect(winner(20, 18, 21)).toBe("player"));
  it("going over loses", () => expect(winner(22, 15, 21)).toBe("ai"));
  it("both over: lower wins", () => expect(winner(23, 25, 21)).toBe("player"));
  it("equal totals draw", () => expect(winner(19, 19, 21)).toBe("draw"));
  it("target changes", () => expect(winner(24, 20, 24)).toBe("player"));
});

import { changeBet, newGame, resolve, type State } from "../lib/twentyone";
const fresh = (): State => { const s = newGame(); s.turn = "player"; return s; };
describe("bets", () => {
  it("raising the bet makes the loser lose more lives", () => {
    const s = changeBet(changeBet(fresh(), 1), 1);
    s.player.cards = [10, 9]; s.ai.cards = [2, 3];
    const r = resolve(s);
    expect(r.ai.hp).toBe(10 - 3);
  });
  it("lowering never goes below 1", () => {
    expect(changeBet(fresh(), -1).player.bet).toBe(1);
  });
});
