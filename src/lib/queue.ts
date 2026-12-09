export type RepeatMode = "off" | "all" | "one";

export interface StepInput {
  index: number;
  length: number;
  shuffle: boolean;
  repeat: RepeatMode;
  /** 0..1, injected so tests are deterministic */
  random?: number;
}

/** Index of the track that follows, or null when the sequence is over. */
export function nextIndex({ index, length, shuffle, repeat, random }: StepInput): number | null {
  if (length <= 0) return null;
  if (shuffle && length > 1) {
    const r = Math.min(Math.max(random ?? Math.random(), 0), 0.999999);
    const pick = Math.floor(r * (length - 1));
    return pick >= index ? pick + 1 : pick;
  }
  if (index + 1 < length) return index + 1;
  return repeat === "all" ? 0 : null;
}

/** Index of the previous track; stays on the first one unless repeating all. */
export function prevIndex({ index, length, repeat }: StepInput): number | null {
  if (length <= 0) return null;
  if (index > 0) return index - 1;
  return repeat === "all" ? length - 1 : 0;
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const copy = [...list];
  if (from < 0 || from >= copy.length || to < 0 || to >= copy.length) return copy;
  const [item] = copy.splice(from, 1);
  if (item !== undefined) copy.splice(to, 0, item);
  return copy;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
