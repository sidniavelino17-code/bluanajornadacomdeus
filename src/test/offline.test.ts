import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearPreparedAudio, preparationPaths, preparationReady, storePreparedAudio } from '../lib/offline';
import type { Song } from '../lib/library';
const song = { audio_path: 'user/voice', backing_path: 'user/backing', chorus_path: 'user/chorus' } as Song;
afterEach(() => { clearPreparedAudio(); vi.unstubAllGlobals(); });
describe('connection-loss preparation', () => {
  it('requires voice, backing and chorus, deduplicated', () => {
    expect(preparationPaths([song, song])).toEqual(['user/voice', 'user/backing', 'user/chorus']);
  });
  it('never marks empty or partial preparation ready', () => {
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:audio', revokeObjectURL: vi.fn() });
    expect(preparationReady([])).toBe(false);
    storePreparedAudio('user/voice', new Blob(['voice']));
    expect(preparationReady(preparationPaths([song]))).toBe(false);
    storePreparedAudio('user/backing', new Blob(['backing']));
    storePreparedAudio('user/chorus', new Blob(['chorus']));
    expect(preparationReady(preparationPaths([song]))).toBe(true);
    clearPreparedAudio();
    expect(preparationReady(preparationPaths([song]))).toBe(false);
  });
});
