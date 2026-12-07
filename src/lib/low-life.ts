/** Seconds per edge pulse; null means the player is not in low-life danger. */
export function lowLifePulseDuration(hp: number): number | null {
  if (hp <= 0 || hp >= 5) return null;
  if (hp <= 1) return 0.45;
  if (hp <= 2) return 0.85;
  if (hp <= 3) return 1.3;
  return 1.8;
}