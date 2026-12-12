export interface Suggestion {
  categoryId: string;
  songId: string;
  reason: string;
}

export const THEME_MAX = 300;

/**
 * Keeps only what the AI is allowed to suggest: songs linked to the meeting (numbered from 1 in
 * `songIds`) inside that meeting's own categories, each song once, in the order of the meeting.
 */
export function cleanSuggestions(
  raw: unknown,
  songIds: readonly string[],
  categoryIds: readonly string[],
): Suggestion[] {
  const items =
    raw && typeof raw === "object" && Array.isArray((raw as { items?: unknown }).items)
      ? (raw as { items: unknown[] }).items
      : [];
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const categoryId = record["category_id"];
    const number = record["song"];
    const reason = record["reason"];
    if (typeof categoryId !== "string" || !categoryIds.includes(categoryId)) continue;
    if (typeof number !== "number" || !Number.isInteger(number)) continue;
    const songId = songIds[number - 1];
    if (!songId || seen.has(songId)) continue;
    seen.add(songId);
    out.push({ categoryId, songId, reason: typeof reason === "string" ? reason.slice(0, 200) : "" });
  }
  return out.sort((a, b) => categoryIds.indexOf(a.categoryId) - categoryIds.indexOf(b.categoryId));
}
