import type { Song } from './library';

export const PRAYER_BUTTONS = [
  { kind: 'forte', label: 'Oração Forte' },
  { kind: 'clamor', label: 'Clamor' },
  { kind: 'buscar', label: 'Buscar' },
] as const;
export type PrayerKind = (typeof PRAYER_BUTTONS)[number]['kind'];
export interface PrayerBackground {
  user_id: string;
  kind: PrayerKind;
  audio_path: string;
  filename: string;
  updated_at: string;
}

export function parsePrayerBackgrounds(value: unknown): PrayerBackground[] {
  if (!Array.isArray(value)) throw new Error('Fundos de oração inválidos no backup.');
  const seen = new Set<string>();
  return value.map((row: unknown) => {
    if (!row || typeof row !== 'object') throw new Error('Fundo de oração inválido.');
    const r = row as Record<string, unknown>;
    const kind = PRAYER_BUTTONS.find(b => b.kind === r['kind'])?.kind;
    if (!kind || seen.has(kind) || typeof r['user_id'] !== 'string' ||
      typeof r['audio_path'] !== 'string' || !r['audio_path'].startsWith(`${r['user_id']}/`) ||
      typeof r['filename'] !== 'string' || typeof r['updated_at'] !== 'string') {
      throw new Error('Fundo de oração inválido no backup.');
    }
    seen.add(kind);
    return { kind, user_id: r['user_id'], audio_path: r['audio_path'], filename: r['filename'], updated_at: r['updated_at'] };
  });
}

/** Playback adapter only: independent backgrounds are never inserted as library songs. */
export function prayerSong(background: PrayerBackground): Song {
  const title = PRAYER_BUTTONS.find(b => b.kind === background.kind)?.label ?? 'Fundo de oração';
  return {
    id: `prayer:${background.kind}`, title, artist: 'Fundo de oração',
    user_id: background.user_id, audio_path: null, backing_path: background.audio_path,
    chorus_path: null, lyrics: '', notes: '', meetings: [], category: '',
    created_at: background.updated_at, updated_at: background.updated_at,
  };
}

export function isPrayerSong(song: Song): boolean { return song.id.startsWith('prayer:'); }