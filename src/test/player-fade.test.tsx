import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LiveLyrics } from '../components/lyric-reader';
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
  private source = '';
  get src() { return this.source; }
  set src(value: string) {
    this.source = value;
    this.currentTime = 0;
    this.paused = true;
    if (value) queueMicrotask(() => {
      if (this.source === value) this.dispatchEvent(new Event('loadedmetadata'));
    });
  }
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

function Controls({ withLyrics = false }: { withLyrics?: boolean }) {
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
    <button onClick={p.toggle}>Tocar</button>
    <button onClick={p.cancelFade}>Cancelar</button>
    <button onClick={p.next}>Avançar</button>
    {withLyrics && p.current && <LiveLyrics song={{
      ...p.current, user_id: 'owner', lyrics: '[00:20]A\n[00:25]B'
    }} email="test" version={p.variant}/>}
    <output data-testid="position">{p.meetingId} / {p.index} / {p.variant}</output>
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
function audio() { return audioInstances[0]!; }

async function play(name: string) {
  await click(name);
  await advance(3200); // Allow both 1.5s ramps to finish, including the last timer tick.
}

async function startSetlist() {
  await play('Música');
  audio().currentTime = 23;
}

async function endTrack() {
  await act(async () => {
    audio().pause();
    audio().dispatchEvent(new Event('ended'));
  });
}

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

it('keeps the queue, meeting and current song while the shortcut plays on the same player', async () => {
  await startSetlist();
  await play('forte');

  expect(audioInstances).toHaveLength(1);
  expect(audio().src).toContain('forte.wav');
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: prayer:forte')).toBeInTheDocument();
  expect(screen.getByTestId('position')).toHaveTextContent('meeting-1 / 0 / voz');
  expect(logPlay).toHaveBeenCalledTimes(1);
});

it('fades the background over four seconds and resumes at the exact saved position', async () => {
  await startSetlist();
  await play('forte');
  audio().currentTime = 7;
  await click('Fade');
  await advance(2000);
  expect(audio().volume).toBeCloseTo(0.5, 1);
  expect(audio().src).toContain('forte.wav');
  await advance(2000);
  expect(audio().src).toContain('music.wav');
  expect(audio().currentTime).toBe(23);
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
  expect(logPlay).toHaveBeenCalledTimes(1);
});

it('stops immediately without losing the saved queue or automatically restarting music', async () => {
  await startSetlist();
  await play('clamor');
  await click('Parar');
  expect(audio().paused).toBe(true);
  expect(audio().src).toContain('music.wav');
  expect(audio().currentTime).toBe(23);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('keeps an already paused song paused after a natural ending', async () => {
  await startSetlist();
  await click('Parar');
  await play('buscar');
  await endTrack();
  expect(audio().paused).toBe(true);
  expect(audio().src).toContain('music.wav');
  expect(audio().currentTime).toBe(23);
});

it('keeps the original position across consecutive background changes and natural ending', async () => {
  await startSetlist();
  await play('forte');
  audio().currentTime = 12;
  await play('clamor');
  await endTrack();
  expect(audio().src).toContain('music.wav');
  expect(audio().paused).toBe(false);
  expect(audio().currentTime).toBe(23);
  expect(screen.getByTestId('position')).toHaveTextContent('meeting-1 / 0 / voz');
});

it('returns to the setlist using play without overlapping audio', async () => {
  await startSetlist();
  await play('buscar');
  await click('Tocar');
  expect(audio().currentTime).toBe(23);
  expect(audio().src).toContain('music.wav');
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('cancels a background fade without restoring the song prematurely', async () => {
  await startSetlist();
  await play('forte');
  await click('Fade');
  await advance(1000);
  await click('Cancelar');
  await advance(5000);
  expect(audio().src).toContain('forte.wav');
  expect(audio().volume).toBe(1);
  expect(audio().paused).toBe(false);
});

it('does not restore an old song after advancing during a fade', async () => {
  await startSetlist();
  await play('forte');
  await click('Fade');
  await advance(500);
  await click('Avançar');
  await advance(5000);
  expect(screen.getByText('Próxima música / fila: 2 / fundo: nenhum')).toBeInTheDocument();
  expect(audio().currentTime).toBe(0);
  expect(audio().paused).toBe(false);
});

it('plays only the last shortcut on rapid taps and can finish without a setlist', async () => {
  await click('forte');
  await click('clamor');
  await play('buscar');
  expect(audio().src).toContain('buscar.wav');
  expect(audio().paused).toBe(false);
  await endTrack();
  expect(audio().paused).toBe(true);
  expect(audio().src).toBe('');
  expect(logPlay).not.toHaveBeenCalled();
});

it('keeps the active background when the next URL cannot be resolved', async () => {
  await startSetlist();
  await play('forte');
  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error('offline'));
  await play('clamor');
  expect(audio().src).toContain('forte.wav');
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: prayer:forte')).toBeInTheDocument();
  await endTrack();
  expect(audio().currentTime).toBe(23);
});

it('does not restart a delayed shortcut after an immediate stop', async () => {
  await startSetlist();
  let resolveUrl!: (url: string) => void;
  vi.mocked(getSignedUrl).mockReturnValueOnce(new Promise<string>((resolve) => { resolveUrl = resolve; }));
  await click('clamor');
  await click('Parar');
  await act(async () => { resolveUrl('https://example.com/clamor.wav'); });
  await advance(5000);
  expect(audio().src).toContain('music.wav');
  expect(audio().paused).toBe(true);
  expect(audio().currentTime).toBe(23);
});

it('keeps playing the same music if the first background URL is unavailable', async () => {
  await startSetlist();
  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error('offline'));
  await play('buscar');
  expect(audio().src).toContain('music.wav');
  expect(audio().currentTime).toBe(23);
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('restores the song if the background file cannot play after its URL is loaded', async () => {
  await startSetlist();
  vi.spyOn(audio(), 'play').mockRejectedValueOnce(new Error('invalid audio'));
  await play('forte');
  expect(audio().src).toContain('music.wav');
  expect(audio().currentTime).toBe(23);
  expect(audio().paused).toBe(false);
  expect(screen.getByText('Música do roteiro / fila: 2 / fundo: nenhum')).toBeInTheDocument();
});

it('cancels a pending initial track when the operator taps play again', async () => {
  let resolveUrl!: (url: string) => void;
  vi.mocked(getSignedUrl).mockReturnValueOnce(new Promise<string>(resolve => { resolveUrl = resolve; }));
  await click('Música');
  await click('Tocar');
  await act(async () => { resolveUrl('https://example.com/owner/music.wav'); });
  await advance(5000);
  expect(audio().paused).toBe(true);
  expect(audio().src).not.toContain('music.wav');
  await play('Tocar');
  expect(audio().src).toContain('music.wav');
  expect(audio().paused).toBe(false);
});

it('retries the selected track after a failed URL lookup', async () => {
  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error('offline'));
  await click('Música');
  expect(audio().paused).toBe(true);
  await play('Tocar');
  expect(audio().src).toContain('music.wav');
  expect(audio().paused).toBe(false);
});

it('acompanha o relógio do PlayerProvider sem alterar áudio, posição ou fila', async () => {
  cleanup();
  audioInstances = [];
  render(<QueryClientProvider client={new QueryClient()}>
    <PlayerProvider><Controls withLyrics /></PlayerProvider>
  </QueryClientProvider>);
  await startSetlist();
  const element = audio();
  const updateClock = () => act(() => { element.dispatchEvent(new Event('timeupdate')); });
  updateClock();
  const current = () => screen.getByRole('region', {name:'Letra completa'})
    .querySelector('[aria-current="true"]')?.textContent;
  expect(current()).toBe('A');
  expect(screen.getByText('Próximo verso · 2 s')).toBeInTheDocument();
  await click('Letras · Modo púlpito');
  expect(element.paused).toBe(false);
  expect(element.currentTime).toBe(23);
  await click('Fechar letra');
  await play('forte');
  element.currentTime = 31;
  updateClock();
  expect(current()).toBe('A');
  expect(element.src).toContain('forte.wav');
  await click('Fade');
  await advance(4200);
  expect(element.currentTime).toBe(23);
  expect(element.paused).toBe(false);
  expect(current()).toBe('A');
  element.currentTime = 25;
  updateClock();
  expect(current()).toBe('B');
  expect(audioInstances).toHaveLength(1);
  expect(logPlay).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('position')).toHaveTextContent('meeting-1 / 0 / voz');
  await click('Letras · Modo púlpito');
  await click('Pausa imediata');
  expect(element.paused).toBe(true);
  expect(element.currentTime).toBe(25);
});
