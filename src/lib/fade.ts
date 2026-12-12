/** Fade used when pausing, resuming and switching between "Música" and "Fundo". */
export const FADE_MS = 700;
/** Slow fade for when the pastor starts praying or speaking. */
export const PRAYER_FADE_MS = 5000;

/** Volume (0..1) at a given moment of a linear fade from one level to another. */
export function fadeLevel(from: number, to: number, elapsedMs: number, durationMs: number): number {
  const t = durationMs <= 0 ? 1 : Math.min(1, Math.max(0, elapsedMs / durationMs));
  return Math.min(1, Math.max(0, from + (to - from) * t));
}
