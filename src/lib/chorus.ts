import type { Variant } from "./library";

export type ChorusEndMode = "stop" | "loop" | "backing";

/** Chorus choices override queue repeat; no automatic backing without explicit opt-in. */
export function chorusEndAction(variant: Variant, mode: ChorusEndMode, hasBacking: boolean) {
  if (variant !== "refrao") return "queue";
  if (mode === "loop") return "loop";
  if (mode === "backing" && hasBacking) return "backing";
  return "stop";
}

/** A separate chorus clip always starts at zero, not at the full song's timestamp. */
export function variantPosition(from: Variant, to: Variant, current: number, beforeChorus: number) {
  if (to === "refrao") return 0;
  return from === "refrao" ? beforeChorus : current;
}