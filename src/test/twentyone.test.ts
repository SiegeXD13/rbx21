import { describe, expect, it } from "vitest";
import { winner } from "../lib/twentyone";

describe("winner", () => {
  it("closest to target wins", () => expect(winner(20, 18, 21)).toBe("player"));
  it("going over loses", () => expect(winner(22, 15, 21)).toBe("ai"));
  it("both over: lower wins", () => expect(winner(23, 25, 21)).toBe("player"));
  it("equal totals draw", () => expect(winner(19, 19, 21)).toBe("draw"));
  it("target changes", () => expect(winner(24, 20, 24)).toBe("player"));
});
