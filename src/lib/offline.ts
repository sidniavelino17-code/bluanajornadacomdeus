import type { Song } from './library';

/** All uploaded variants are required, never a partial green status. */
export function preparationPaths(songs: Song[]): string[] {
  return [...new Set(songs.flatMap(s => [s.audio_path, s.backing_path, s.chorus_path]).filter((p): p is string => !!p))];
}

// Session-only cache: original files remain in Cloud. No service worker/stale app shell.
const prepared = new Map<string, string>();
export function preparedAudio(path: string): string | undefined { return prepared.get(path); }
export function storePreparedAudio(path: string, blob: Blob): void {
  if (!prepared.has(path)) prepared.set(path, URL.createObjectURL(blob));
}
export function clearPreparedAudio(): void {
  for (const url of prepared.values()) URL.revokeObjectURL(url);
  prepared.clear();
}
export function preparationReady(paths: string[]): boolean {
  return paths.length > 0 && paths.every(p => prepared.has(p));
}
