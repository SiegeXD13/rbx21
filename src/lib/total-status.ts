/** Unknown totals stay neutral so hidden cards cannot be inferred. */
export function totalStatus(value: number | null, target: number) {
  if (value === null) return "normal";
  if (value === target) return "exact";
  if (value === target - 1) return "near";
  return value > target ? "bust" : "normal";
}