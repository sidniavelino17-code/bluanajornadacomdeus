import { describe, expect, it } from 'vitest';
import { PRAYER_BUTTONS, parsePrayerBackgrounds, prayerSong } from '../lib/prayer-backgrounds';
import { preparationPaths } from '../lib/offline';

const background = { user_id: 'owner', kind: 'forte' as const, audio_path: 'owner/forte.mp3', filename: 'forte.mp3', updated_at: '2026-12-16T10:00:00Z' };
describe('Independent prayer backgrounds', () => {
  it('has exactly the three operator-requested shortcuts', () => {
    expect(PRAYER_BUTTONS.map(b => b.label)).toEqual(['Oração Forte', 'Clamor', 'Buscar']);
  });
  it('plays the independently uploaded instrumental, never a category song', () => {
    const song = prayerSong(background);
    expect(song.backing_path).toBe('owner/forte.mp3');
    expect(song.audio_path).toBeNull();
    expect(song.meetings).toEqual([]);
    expect(song.id).toBe('prayer:forte');
  });
  it('includes independent audio in connection-loss preparation', () => {
    expect(preparationPaths([prayerSong(background)])).toEqual(['owner/forte.mp3']);
  });
  it('validates backup choices and rejects duplicates or foreign paths', () => {
    expect(parsePrayerBackgrounds([background])).toEqual([background]);
    expect(() => parsePrayerBackgrounds([background, background])).toThrow();
    expect(() => parsePrayerBackgrounds([{ ...background, audio_path: 'another/forte.mp3' }])).toThrow();
  });
});