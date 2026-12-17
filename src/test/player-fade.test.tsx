import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PlayerProvider, usePlayer } from '../lib/player';
import { prayerSong, type PrayerKind } from '../lib/prayer-backgrounds';
import { getSignedUrl, logPlay } from '../lib/library';

vi.mock('../lib/library', () => ({
  audioPath: (song: { backing_path: string }) => song.backing_path,
  getSignedUrl: vi.fn((path: string) => Promise.resolve(`https://example.com/${path}`)),
  logPlay: vi.fn().mockResolvedValue(undefined),
}));
let audio: TestAudio;
class TestAudio extends EventTarget {
  src = ''; volume = 1; muted = false; paused = true; currentTime = 0; duration = 60; preload = '';
  constructor() { super(); audio = this; }
  play() { this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve(); }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
  load() {}
  removeAttribute() { this.src = ''; }
}
function Controls() {
  const p = usePlayer();
  return <>
    {(['forte', 'clamor', 'buscar'] as PrayerKind[]).map(kind => <button key={kind} onClick={() => p.playQueue([prayerSong({ user_id: 'owner', kind, audio_path: `owner/${kind}.wav`, filename: `${kind}.wav`, updated_at: '' })], 0, 'prosperidade', 'fundo')}>{kind}</button>)}
    <button onClick={p.stopWithFade}>Fade</button><button onClick={p.pause}>Parar</button><button onClick={p.closeMiniPlayer}>Fechar</button>
    <output>{p.current?.title} / {p.isPlaying ? 'Tocando' : 'Pausado'}</output>
  </>;
}
async function click(name: string) { await act(async () => { fireEvent.click(screen.getByRole('button', { name })); }); }
async function advance(ms: number) { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); }
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  vi.stubGlobal('Audio', TestAudio);
  render(<QueryClientProvider client={new QueryClient()}><PlayerProvider><Controls /></PlayerProvider></QueryClientProvider>);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it('fades the old audio out and the independently uploaded background in, without song history', async () => {
  await click('forte'); await advance(1600);
  expect(audio.volume).toBe(1);
  await click('clamor'); await advance(760);
  expect(audio.src).toContain('forte.wav');
  expect(audio.volume).toBeCloseTo(0.493, 2);
  await advance(840);
  expect(audio.src).toContain('clamor.wav');
  expect(audio.volume).toBeLessThan(0.1);
  await advance(1600);
  expect(audio.volume).toBe(1);
  expect(logPlay).not.toHaveBeenCalled();
});
it('ends gradually in four seconds, then pauses', async () => {
  await click('forte'); await advance(1600); await click('Fade'); await advance(2000);
  expect(audio.volume).toBeCloseTo(0.5);
  expect(audio.paused).toBe(false);
  await advance(2000);
  expect(audio.paused).toBe(true);
  expect(screen.getByText('Oração Forte / Pausado')).toBeInTheDocument();
});
it('immediate pause cancels a pending background switch', async () => {
  await click('forte'); await advance(1600); await click('clamor'); await advance(400); await click('Parar'); await advance(4000);
  expect(audio.src).toContain('forte.wav'); expect(audio.paused).toBe(true);
});
it('the latest shortcut wins when buttons are tapped rapidly', async () => {
  await click('forte'); await advance(1600); await click('clamor'); await advance(400); await click('buscar'); await advance(3300);
  expect(audio.src).toContain('buscar.wav'); expect(audio.paused).toBe(false);
});
it('keeps the current sound when the next file cannot be loaded', async () => {
  await click('forte'); await advance(1600);
  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error('offline'));
  await click('clamor'); await advance(3300);
  expect(audio.src).toContain('forte.wav'); expect(audio.volume).toBe(1); expect(audio.paused).toBe(false);
});