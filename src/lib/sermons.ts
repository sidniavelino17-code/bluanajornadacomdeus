export interface Sermon {
  id: string;
  user_id: string;
  title: string;
  theme: string;
  scripture: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface SermonDraft {
  title: string;
  theme: string;
  scripture: string;
  content: string;
}

export function cleanSermonDraft(draft: SermonDraft): SermonDraft {
  const title = draft.title.trim();
  if (!title) throw new Error("Dê um título para a mensagem.");
  return {
    title,
    theme: draft.theme.trim(),
    scripture: draft.scripture.trim(),
    content: draft.content.trim(),
  };
}

/** Reads the optional sermon section of a backup without accepting malformed rows. */
export function parseSermons(value: unknown): Sermon[] {
  if (!Array.isArray(value)) throw new Error("As mensagens deste backup estão inválidas.");
  return value.map((row) => {
    if (!row || typeof row !== "object")
      throw new Error("As mensagens deste backup estão inválidas.");
    const item = row as Record<string, unknown>;
    const fields = [
      "id",
      "user_id",
      "title",
      "theme",
      "scripture",
      "content",
      "created_at",
      "updated_at",
    ] as const;
    if (!fields.every((field) => typeof item[field] === "string")) {
      throw new Error("As mensagens deste backup estão inválidas.");
    }
    const draft = cleanSermonDraft({
      title: item["title"] as string,
      theme: item["theme"] as string,
      scripture: item["scripture"] as string,
      content: item["content"] as string,
    });
    return {
      id: item["id"] as string,
      user_id: item["user_id"] as string,
      ...draft,
      created_at: item["created_at"] as string,
      updated_at: item["updated_at"] as string,
    };
  });
}

export function clampPulpitFontSize(size: number): number {
  return Math.min(64, Math.max(20, size));
}

export function formatPulpitDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`
    : `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}
