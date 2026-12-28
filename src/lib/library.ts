import { transfer } from "./audio-resume";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cleanSermonDraft, type Sermon, type SermonDraft } from "./sermons";
import { parsePrayerBackgrounds, type PrayerBackground, type PrayerKind } from './prayer-backgrounds';

export type { Sermon } from "./sermons";

type Tables = Database["public"]["Tables"];
export type Song = Tables["songs"]["Row"];
export type SlotItem = Tables["slot_items"]["Row"];
export type SetlistItem = Tables["setlist_items"]["Row"];
export type HistoryItem = Tables["play_history"]["Row"];
export type Variant = "voz" | "fundo" | "refrao";

export function audioPath(song: Song, variant: Variant): string | null {
  return variant === "refrao"
    ? song.chorus_path
    : variant === "fundo"
      ? song.backing_path
      : song.audio_path;
}

export async function downloadAudio(song: Song, variant: Variant): Promise<void> {
  const path = audioPath(song, variant);
  if (!path) throw new Error("Esta versão ainda não tem arquivo.");
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error || !data) throw new Error("Não foi possível baixar o áudio. Tente novamente.");
  const { downloadBlob } = await import("./backup");
  const ext = path.split(".").pop() ?? "mp3";
  const label = variant === "refrao" ? "refrão" : variant === "fundo" ? "fundo" : "música";
  downloadBlob(data, `${song.title.replace(/[\\/:*?"<>|]/g, "-")} - ${label}.${ext}`);
}

export const BUCKET = "audio";
/** Must match the size limit configured on the storage bucket. */
export const MAX_AUDIO_MB = 500;

export const keys = {
  songs: ["songs"] as const,
  prayerBackgrounds: ['prayer_backgrounds'] as const,
  slots: (meetingId: string) => ["slot_items", meetingId] as const,
  setlist: (meetingId: string) => ["setlist_items", meetingId] as const,
  history: (meetingId: string) => ["play_history", meetingId] as const,
  sermons: ["sermons"] as const,
  sermon: (id: string) => ["sermon", id] as const,
  spiritualJournal: ["spiritual_journal"] as const,
};

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error("Sua sessão expirou. Entre novamente.");
  return id;
}

export const songsQuery = queryOptions({
  queryKey: keys.songs,
  queryFn: async (): Promise<Song[]> => {
    const { data, error } = await supabase.from("songs").select("*").order("title");
    fail(error);
    return data ?? [];
  },
});

export const slotsQuery = (meetingId: string) =>
  queryOptions({
    queryKey: keys.slots(meetingId),
    queryFn: async (): Promise<SlotItem[]> => {
      const { data, error } = await supabase
        .from("slot_items")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("position");
      fail(error);
      return data ?? [];
    },
  });

export const setlistQuery = (meetingId: string) =>
  queryOptions({
    queryKey: keys.setlist(meetingId),
    queryFn: async (): Promise<SetlistItem[]> => {
      const { data, error } = await supabase
        .from("setlist_items")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("position");
      fail(error);
      return data ?? [];
    },
  });

export const historyQuery = (meetingId: string) =>
  queryOptions({
    queryKey: keys.history(meetingId),
    queryFn: async (): Promise<HistoryItem[]> => {
      const { data, error } = await supabase
        .from("play_history")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("played_at", { ascending: false })
        .limit(100);
      fail(error);
      return data ?? [];
    },
  });

/* ---------- audio files ---------- */

const urlCache = new Map<string, { url: string; expires: number }>();

export async function getSignedUrl(path: string): Promise<string> {
  const cached = urlCache.get(path);
  if (cached && cached.expires > Date.now()) return cached.url;
  const ttl = 60 * 60 * 6;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, ttl);
  if (error || !data) throw new Error(error?.message ?? "Arquivo não encontrado");
  urlCache.set(path, { url: data.signedUrl, expires: Date.now() + (ttl - 600) * 1000 });
  return data.signedUrl;
}

export async function uploadAudio(file: File): Promise<string> {
  return sendFile(file);
}

async function sendFile(file: File, expectedUser?: string, signature?: string): Promise<string> {
  if (file.size > MAX_AUDIO_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" é grande demais (máximo de ${MAX_AUDIO_MB} MB por arquivo).`);
  }
  const uid = await currentUserId();
  if (expectedUser && uid !== expectedUser) throw new Error("A conta mudou. Reabra a caixa de entrada.");
  const rawExt = file.name.includes(".") ? (file.name.split(".").pop() ?? "") : "";
  const ext =
    rawExt
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 6) || "mp3";
  const path = `${uid}/${crypto.randomUUID()}${signature ? "-"+signature : ""}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type || "audio/mpeg" });
  if (error) {
    throw new Error(
      /size|large|exceed/i.test(error.message)
        ? `O arquivo é grande demais (máximo de ${MAX_AUDIO_MB} MB por arquivo).`
        : `Não foi possível enviar "${file.name}".`,
    );
  }
  return path;
}

async function removeFiles(paths: (string | null)[]): Promise<void> {
  const list = paths.filter((p): p is string => !!p);
  if (list.length === 0) return;
  for (const p of list) urlCache.delete(p);
  await supabase.storage.from(BUCKET).remove(list);
}

/* ---------- independent quick prayer backgrounds ---------- */
export async function loadPrayerBackgrounds(): Promise<PrayerBackground[]> {
  const { data, error } = await supabase.from('prayer_backgrounds').select('*').order('kind');
  fail(error);
  return parsePrayerBackgrounds(data ?? []);
}
export const prayerBackgroundsQuery = queryOptions({
  queryKey: keys.prayerBackgrounds,
  queryFn: loadPrayerBackgrounds,
});

export async function savePrayerBackground(kind: PrayerKind, file: File): Promise<void> {
  if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|aac|ogg|flac|webm)$/i.test(file.name)) {
    throw new Error('Escolha um arquivo de áudio.');
  }
  const uid = await currentUserId();
  const { data: old, error: readError } = await supabase.from('prayer_backgrounds')
    .select('audio_path').eq('kind', kind).maybeSingle();
  fail(readError);
  const path = await uploadAudio(file);
  const { error } = await supabase.from('prayer_backgrounds').upsert({
    user_id: uid, kind, audio_path: path, filename: file.name, updated_at: new Date().toISOString(),
  });
  if (error) { await removeFiles([path]); fail(error); }
  if (old?.audio_path) await removeFiles([old.audio_path]);
}

export async function deletePrayerBackground(background: PrayerBackground): Promise<void> {
  const { error } = await supabase.from('prayer_backgrounds').delete().eq('kind', background.kind);
  fail(error);
  await removeFiles([background.audio_path]);
}

export async function restorePrayerBackgrounds(backgrounds: PrayerBackground[]): Promise<void> {
  const uid = await currentUserId();
  for (const background of backgrounds) {
    // Never erase a more recent account-only choice during restoration.
    const { data: existing, error } = await supabase.from('prayer_backgrounds')
      .select('kind').eq('kind', background.kind).maybeSingle();
    fail(error);
    if (existing) continue;
    const saved = await supabase.from('prayer_backgrounds').insert({ ...background, user_id: uid });
    fail(saved.error);
  }
}

/* ---------- songs ---------- */

export type FileChoice = File | "keep" | "remove";

export interface SongInput {
  existing: Song | null;
  title: string;
  artist: string;
  lyrics: string;
  meetings: string[];
  category: string;
  notes: string;
  audio: FileChoice;
  backing: FileChoice;
  chorus: FileChoice;
}

async function resolveFile(choice: FileChoice, oldPath: string | null) {
  if (choice === "keep") return { path: oldPath, stale: null };
  if (choice === "remove") return { path: null, stale: oldPath };
  return { path: await uploadAudio(choice), stale: oldPath };
}

export async function saveSong(input: SongInput): Promise<Song> {
  const audio = await resolveFile(input.audio, input.existing?.audio_path ?? null);
  const backing = await resolveFile(input.backing, input.existing?.backing_path ?? null);
  const chorus = await resolveFile(input.chorus, input.existing?.chorus_path ?? null);
  const row = {
    title: input.title.trim(),
    artist: input.artist.trim(),
    lyrics: input.lyrics,
    meetings: input.meetings,
    category: input.category,
    notes: input.notes.trim(),
    audio_path: audio.path,
    backing_path: backing.path,
    chorus_path: chorus.path,
    updated_at: new Date().toISOString(),
  };
  const query = input.existing
    ? supabase.from("songs").update(row).eq("id", input.existing.id).select().single()
    : supabase.from("songs").insert(row).select().single();
  const { data, error } = await query;
  if (error || !data) throw new Error("Não foi possível salvar a música.");
  await removeFiles([audio.stale, backing.stale, chorus.stale]);
  return data;
}

// A batch only inserts new songs. Reusing the entry ID prevents a second
// insert if the browser lost the acknowledgement of a successful request.
export async function saveBatchGroup(user: string, group: import("./audio-batch").Group, checks?: {
  hashes:Map<string,string>; simple:boolean; paused:()=>boolean; progress:(file:File,bytes:number)=>void;
}): Promise<Song> {
  const first = group.tracks[0];
  if (!first) throw new Error("Nenhum arquivo selecionado.");
  const paths: Partial<Record<Variant,string>> = {};
  try {
    for (const track of group.tracks) {
      if (track.entry.owner !== "user:" + user || paths[track.variant]) throw new Error("Confira os arquivos da caixa.");
      const {file,id}=track.entry;
      const hash=checks?.hashes.get(id);
      if (checks && !hash) throw new Error("Verifique os arquivos antes do envio.");
      paths[track.variant] = checks && hash ? await transfer({
        user, file, id, bucket:BUCKET, signature:hash,
        base:checks.simple ? "" : (import.meta.env["VITE_SUPABASE_URL"] ?? ""),
        headers:async()=>{
          const {data}=await supabase.auth.getSession();
          if (data.session?.user.id!==user || !data.session.access_token) throw new Error("Entre novamente para continuar.");
          return {Authorization:"Bearer "+data.session.access_token, apikey:import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]};
        },
        paused:checks.paused, progress:bytes=>checks.progress(file,bytes),
        fallback:()=>sendFile(file,user,hash),
      }) : await sendFile(file,user);
    }
    if (await currentUserId() !== user) throw new Error("A conta mudou. Abra a biblioteca novamente.");
  } catch (error) {
    await removeFiles(Object.values(paths)).catch(() => {});
    throw error;
  }
  const {data,error} = await supabase.from("songs").insert({
    id:first.entry.id, user_id:user, title:group.title, meetings:[group.meeting], category:group.category,
    audio_path:paths.voz ?? null, backing_path:paths.fundo ?? null, chorus_path:paths.refrao ?? null,
    artist:"", notes:"", lyrics:"", updated_at:new Date().toISOString(),
  }).select().single();
  if (error || !data) {
    // Only clean up a definitive rejection. A lost response may mean the row already exists.
    if (error && /^[0-9A-Z]{5}$/.test(error.code)) await removeFiles(Object.values(paths)).catch(() => {});
    throw new Error("Não foi possível confirmar a gravação. Confira a biblioteca antes de repetir.");
  }
  return data;
}

export async function deleteSong(song: Song): Promise<void> {
  const { error } = await supabase.from("songs").delete().eq("id", song.id);
  fail(error);
  await removeFiles([song.audio_path, song.backing_path, song.chorus_path]);
}

/* ---------- category slots ---------- */

export async function addSlotItem(
  meetingId: string,
  categoryId: string,
  songId: string,
  position: number,
): Promise<void> {
  const { error } = await supabase
    .from("slot_items")
    .insert({ meeting_id: meetingId, category_id: categoryId, song_id: songId, position });
  fail(error);
}

export async function removeSlotItem(id: string): Promise<void> {
  const { error } = await supabase.from("slot_items").delete().eq("id", id);
  fail(error);
}

export async function clearCategory(meetingId: string, categoryId: string): Promise<void> {
  const { error } = await supabase
    .from("slot_items")
    .delete()
    .eq("meeting_id", meetingId)
    .eq("category_id", categoryId);
  fail(error);
}

export async function saveSlotOrder(items: SlotItem[]): Promise<void> {
  if (items.length === 0) return;
  const { error } = await supabase
    .from("slot_items")
    .upsert(items.map((item, position) => ({ ...item, position })));
  fail(error);
}

/* ---------- setlist (roteiro) ---------- */

export async function addSetlistItems(
  meetingId: string,
  songIds: string[],
  startPosition: number,
): Promise<void> {
  if (songIds.length === 0) return;
  const { error } = await supabase.from("setlist_items").insert(
    songIds.map((song_id, i) => ({
      meeting_id: meetingId,
      song_id,
      position: startPosition + i,
    })),
  );
  fail(error);
}

export async function removeSetlistItem(id: string): Promise<void> {
  const { error } = await supabase.from("setlist_items").delete().eq("id", id);
  fail(error);
}

export async function clearSetlist(meetingId: string): Promise<void> {
  const { error } = await supabase.from("setlist_items").delete().eq("meeting_id", meetingId);
  fail(error);
}

/** Swaps the whole running order of a meeting for the given songs. */
export async function replaceSetlist(meetingId: string, songIds: string[]): Promise<void> {
  await clearSetlist(meetingId);
  await addSetlistItems(meetingId, songIds, 0);
}

export async function saveSetlistOrder(items: SetlistItem[]): Promise<void> {
  if (items.length === 0) return;
  const { error } = await supabase
    .from("setlist_items")
    .upsert(items.map((item, position) => ({ ...item, position })));
  fail(error);
}

/* ---------- history ---------- */

export async function logPlay(song: Song, meetingId: string | null, variant: Variant) {
  await supabase.from("play_history").insert({
    song_id: song.id,
    song_title: song.title,
    artist: song.artist,
    meeting_id: meetingId,
    variant,
  });
}

export async function clearHistory(meetingId: string): Promise<void> {
  const { error } = await supabase.from("play_history").delete().eq("meeting_id", meetingId);
  fail(error);
}

/* ---------- Bible reading (shared plan/checklist progress) ---------- */
export const bibleQuery = queryOptions({
  queryKey: ["bible_progress"],
  queryFn: loadBibleProgress,
});
export async function loadBibleProgress(): Promise<import("./bible").BibleProgress> {
  const [plan, chapters] = await Promise.all([
    supabase.from("bible_plans").select("start_date").maybeSingle(),
    supabase.from("bible_chapters").select("book_id, chapter"),
  ]);
  fail(plan.error);
  fail(chapters.error);
  return { startDate: plan.data?.start_date ?? null, chapters: chapters.data ?? [] };
}
export async function saveBibleStart(startDate: string): Promise<void> {
  const { validDate } = await import("./bible");
  if (!validDate(startDate)) throw new Error("Escolha uma data de início válida.");
  const { error } = await supabase
    .from("bible_plans")
    .upsert({ user_id: await currentUserId(), start_date: startDate });
  fail(error);
}
export async function markBibleChapters(input: {
  chapters: import("./bible").BibleChapter[];
  read: boolean;
}): Promise<void> {
  const { isBibleChapter } = await import("./bible");
  if (!input.chapters.every(isBibleChapter)) throw new Error("Capítulo inválido.");
  if (!input.chapters.length) return;
  const uid = await currentUserId();
  if (input.read) {
    const { error } = await supabase.from("bible_chapters").upsert(
      input.chapters.map((c) => ({ ...c, user_id: uid })),
      { onConflict: "user_id,book_id,chapter" },
    );
    fail(error);
  } else {
    const filter = input.chapters
      .map((c) => `and(book_id.eq.${c.book_id},chapter.eq.${c.chapter})`)
      .join(",");
    const { error } = await supabase.from("bible_chapters").delete().eq("user_id", uid).or(filter);
    fail(error);
  }
}
export async function restoreBibleProgress(value: unknown): Promise<void> {
  const { parseBibleProgress } = await import("./bible");
  const progress = parseBibleProgress(value);
  // Merge read chapters instead of erasing newer reading progress.
  await markBibleChapters({ chapters: progress.chapters, read: true });
  if (progress.startDate) await saveBibleStart(progress.startDate);
}

/* ---------- independent messages and sermon drafts ---------- */
export interface SermonCursor {
  updatedAt: string;
  id: string;
}
export interface SermonPage {
  items: Sermon[];
  nextCursor: SermonCursor | null;
}

const SERMON_PAGE_SIZE = 20;

async function loadSermonPage(search: string, cursor: SermonCursor | null): Promise<SermonPage> {
  let query = supabase
    .from("sermons")
    .select("*")
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(SERMON_PAGE_SIZE);
  const term = search
    .trim()
    .replace(/[\\%_,()."]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (term) {
    query = query.or(
      ["title", "theme", "scripture", "content"]
        .map((field) => `${field}.ilike.%${term}%`)
        .join(","),
    );
  }
  if (cursor) {
    query = query.or(
      `updated_at.lt.${cursor.updatedAt},and(updated_at.eq.${cursor.updatedAt},id.lt.${cursor.id})`,
    );
  }
  const { data, error } = await query;
  fail(error);
  const items = data ?? [];
  const last = items.at(-1);
  return {
    items,
    nextCursor:
      items.length === SERMON_PAGE_SIZE && last
        ? { updatedAt: last.updated_at, id: last.id }
        : null,
  };
}

export const sermonsQuery = (search: string) =>
  infiniteQueryOptions({
    queryKey: [...keys.sermons, search] as const,
    queryFn: ({ pageParam }) => loadSermonPage(search, pageParam),
    initialPageParam: null as SermonCursor | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

export const sermonQuery = (id: string) =>
  queryOptions({
    queryKey: keys.sermon(id),
    queryFn: async (): Promise<Sermon | null> => {
      const { data, error } = await supabase.from("sermons").select("*").eq("id", id).maybeSingle();
      fail(error);
      return data;
    },
  });

/** Full backup export follows the same deterministic pages as the notebook. */
export async function loadAllSermons(): Promise<Sermon[]> {
  const all: Sermon[] = [];
  let cursor: SermonCursor | null = null;
  do {
    const page: SermonPage = await loadSermonPage("", cursor);
    all.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return all;
}

export interface SaveSermonInput extends SermonDraft {
  existing: Sermon | null;
}

export async function saveSermon(input: SaveSermonInput): Promise<Sermon> {
  const row = { ...cleanSermonDraft(input), updated_at: new Date().toISOString() };
  const query = input.existing
    ? supabase.from("sermons").update(row).eq("id", input.existing.id).select().single()
    : supabase.from("sermons").insert(row).select().single();
  const { data, error } = await query;
  if (error || !data) throw new Error("Não foi possível salvar a mensagem.");
  return data;
}

export async function deleteSermon(id: string): Promise<void> {
  const { error } = await supabase.from("sermons").delete().eq("id", id);
  fail(error);
}

/** Restores messages without deleting drafts that only exist in the current account. */
export async function restoreSermons(sermons: Sermon[], sameAccount: boolean): Promise<void> {
  const userId = await currentUserId();
  for (const sermon of sermons) {
    const { error } = await supabase.from("sermons").upsert({
      ...sermon,
      id: sameAccount ? sermon.id : crypto.randomUUID(),
      user_id: userId,
    });
    if (error) throw new Error(`Não foi possível restaurar "${sermon.title}".`);
  }
}

/* ---------- meeting recordings and session preparation ---------- */
export type MeetingRecording = Tables["meeting_recordings"]["Row"];
export async function prepareMeetingAudio(
  songs: Song[],
  onProgress: (done: number, total: number) => void,
): Promise<void> {
  const { preparationPaths, preparedAudio, storePreparedAudio } = await import("./offline");
  const paths = preparationPaths(songs);
  for (const [i, path] of paths.entries()) {
    if (!preparedAudio(path)) {
      const { data, error } = await supabase.storage.from(BUCKET).download(path);
      if (error || !data)
        throw new Error(
          "Não foi possível preparar todos os áudios. Confira a conexão e tente novamente.",
        );
      storePreparedAudio(path, data);
    }
    onProgress(i + 1, paths.length);
  }
}
export const recordingsQuery = (meetingId: string) =>
  queryOptions({
    queryKey: ["meeting_recordings", meetingId],
    queryFn: async (): Promise<MeetingRecording[]> => {
      const { data, error } = await supabase
        .from("meeting_recordings")
        .select("*")
        .eq("meeting_id", meetingId)
        .order("created_at", { ascending: false });
      fail(error);
      return data ?? [];
    },
  });
export async function saveRecording(meetingId: string, blob: Blob, seconds: number): Promise<void> {
  const uid = await currentUserId();
  const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
  const file = new File([blob], `reuniao.${ext}`, { type: blob.type });
  const path = await uploadAudio(file);
  const { error } = await supabase.from("meeting_recordings").insert({
    user_id: uid,
    meeting_id: meetingId,
    title: `Reunião ${new Date().toLocaleString("pt-BR")}`,
    audio_path: path,
    duration_seconds: Math.max(0, Math.round(seconds)),
  });
  if (error) {
    await removeFiles([path]);
    fail(error);
  }
}
export async function downloadRecording(recording: MeetingRecording): Promise<void> {
  const { data, error } = await supabase.storage.from(BUCKET).download(recording.audio_path);
  fail(error);
  if (!data) throw new Error("Áudio não encontrado.");
  const { downloadBlob } = await import("./backup");
  downloadBlob(
    data,
    `${recording.title.replace(/[\\/:*?"<>|]/g, "-")}.${recording.audio_path.split(".").pop() ?? "webm"}`,
  );
}
