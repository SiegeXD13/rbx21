import { describe, expect, it } from "vitest";
import { totalStatus } from "../lib/total-status";

describe("total compared with the current target", () => {
  it("recognizes the exact target", () => {
    expect(totalStatus(21, 21)).toBe("exact");
    expect(totalStatus(24, 24)).toBe("exact");
  });
  it("recognizes exactly one below the target", () => {
    expect(totalStatus(20, 21)).toBe("near");
    expect(totalStatus(23, 24)).toBe("near");
    expect(totalStatus(19, 21)).toBe("normal");
  });
  it("does not reveal hidden totals", () => {
    expect(totalStatus(null, 21)).toBe("normal");
  });
  it("keeps over-target totals distinct", () => {
    expect(totalStatus(22, 21)).toBe("bust");
    expect(totalStatus(21, 24)).toBe("normal");
  });
});