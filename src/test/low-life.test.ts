import { describe, expect, it } from "vitest";
import { lowLifePulseDuration } from "../lib/low-life";

describe("player low-life danger", () => {
  it("starts below five hearts, not at five or above", () => {
    expect(lowLifePulseDuration(5)).toBeNull();
    expect(lowLifePulseDuration(10)).toBeNull();
    expect(lowLifePulseDuration(4)).toBe(1.8);
  });
  it("gets faster at each heart down to one", () => {
    expect([4, 3, 2, 1].map(lowLifePulseDuration)).toEqual([1.8, 1.3, 0.85, 0.45]);
  });
  it("stops when no hearts remain", () => {
    expect(lowLifePulseDuration(0)).toBeNull();
  });
});