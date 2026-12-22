import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PlayerProvider, usePlayer } from '../lib/player';
import { prayerSong, type PrayerKind } from '../lib/prayer-backgrounds';
import type { Song } from '../lib/library';
import { getSignedUrl, logPlay } from '../lib/library';

vi.mock('../lib/library', () => ({
  audioPath: (song: { audio_path?: string | null; backing_path?: string | null }, variant: string) =>
    variant === 'fundo' ? song.backing_path : song.audio_path,
  getSignedUrl: vi.fn((path: string) => Promise.resolve(`https://example.com/${path}`)),
  logPlay: vi.fn().mockResolvedValue(undefined),
}));

let audioInstances: TestAudio[] = [];
class TestAudio extends EventTarget {
  src = '';
  volume = 1;
  muted = false;
  paused = true;
  currentTime = 0;
  duration = 60;
  preload = '';

  constructor() {
    super();
    audioInstances.push(this);
  }

  play() {
    this.paused = false;
    this.dispatchEvent(new Event('play'));
    return Promise.resolve();
  }

  pause() {
    this.paused = true;
    this.dispatchEvent(new Event('pause'));
  }

  load() {}
  removeAttribute() { this.src = ''; }
}

const music: Song = {
  id: 'music',
  title: 'Música do roteiro',
  audio_path: 'owner/music.wav',
  backing_path: null,
} as Song;

function Controls() {
  const p = usePlayer();
  return <>
    <button onClick={() => p.playQueue([music, { ...music, id: 'next', title: 'Próxima música' }], 0, 'meeting-1')}>Música</button>
    {(['forte', 'clamor', 'buscar'] as PrayerKind[]).map(kind => (
      <button key={kind} onClick={() => p.playPrayerBackground(prayerSong({
        user_id: 'owner',
        kind,
        audio_path: `owner/${kind}.wav`,
        filename: `${kind}.wav`,
        updated_at: '',
      }))}>{kind}</button>
    ))}
    <button onClick={p.stopWithFade}>Fade</button>
    <button onClick={p.pause}>Parar</button>
    <output>{p.current?.title} / fila: {p.queue.length} / fundo: {p.prayerBackground?.id ?? 'nenhum'}</output>
  </>;
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name }));
  });
}
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}
function mainAudio() { return audioInstances[0]!; }
function prayerAudio() { return audioInstances[1]!; }

beforeEach(() => {
  audioInstances = [];
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance', 'Date'] });
  vi.stubGlobal('Audio', TestAudio);
  render(<QueryClientProvider client={new QueryClient()}><PlayerProvider><Controls /></PlayerProvider></QueryClientProvider>);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('plays a quick background in a separate audio channel and preserves the music queue', async () => {
  await click('Música');
  await advance(0);
  await waitFor(() => expect(mainAudio().src).toContain('music.wav'));
  mainAudio().currentTime = 23;

  await click('forte');
  await advance(0);

  expect(mainAudio().paused).toBe(true);
  expect(prayerAudio().src).toContain('forte.wav');
  expect(prayerAudio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: prayer:forte')).toBeInTheDocument();
});

it('fades the quick background over four seconds and resumes the previous music', async () => {
  await click('Música');
  await advance(0);
  await waitFor(() => expect(mainAudio().src).toContain('music.wav'));
  mainAudio().currentTime = 23;

  await click('forte');
  await advance(0);
  await click('Fade');
  await advance(2000);

  expect(prayerAudio().volume).toBeCloseTo(0.5, 1);
  expect(prayerAudio().paused).toBe(false);

  await advance(2000);
  await waitFor(() => expect(mainAudio().paused).toBe(false));
  expect(prayerAudio().paused).toBe(true);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('immediate pause stops the quick background without replacing the saved queue', async () => {
  await click('Música');
  await advance(0);
  await waitFor(() => expect(mainAudio().src).toContain('music.wav'));

  await click('clamor');
  await advance(0);
  await click('Parar');

  expect(prayerAudio().paused).toBe(true);
  expect(mainAudio().paused).toBe(true);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('the latest shortcut wins when buttons are tapped rapidly', async () => {
  await click('forte');
  await click('clamor');
  await click('buscar');
  await advance(0);

  expect(prayerAudio().src).toContain('buscar.wav');
  expect(prayerAudio().paused).toBe(false);
});

it('keeps the current quick background if the next file cannot be loaded', async () => {
  await click('forte');
  await advance(0);
  await waitFor(() => expect(prayerAudio().src).toContain('forte.wav'));

  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error('offline'));
  await click('clamor');
  await advance(0);

  expect(prayerAudio().src).toBe('');
  expect(prayerAudio().paused).toBe(true);
});
