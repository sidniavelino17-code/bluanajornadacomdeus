import { isCorinho } from "./corinho";
import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { preparedAudio, clearPreparedAudio } from "./offline";
import { FADE_MS, PRAYER_FADE_MS, SWITCH_FADE_MS, STOP_FADE_MS, fadeLevel } from "./fade";
import { isPrayerSong } from './prayer-backgrounds';
import { audioPath, getSignedUrl, logPlay, type Song, type Variant } from "./library";
import { chorusEndAction, variantPosition, type ChorusEndMode } from "./chorus";
import { nextIndex, prevIndex, type RepeatMode } from "./queue";

interface State {
  corinhoRepeat: boolean;
  miniPlayerHidden: boolean;
  queue: Song[];
  index: number;
  variant: Variant;
  chorusEndMode: ChorusEndMode;
  isPlaying: boolean;
  loading: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  /** True while the volume is going down towards a pause. */
  fading: boolean;
  meetingId: string | null;
  prayerBackground: Song | null;
}

interface PlayerValue extends State {
  setCorinhoRepeat: (enabled: boolean) => void;
  setManualMeeting: (id: string | null) => void;
  current: Song | null;
  playPrayerBackground: (song: Song) => void;
  playQueue: (
    songs: Song[],
    start: number,
    meetingId: string | null,
    preferredVariant?: Variant,
  ) => void;
  jumpTo: (index: number) => void;
  toggle: () => void;
  /** Stops at once, with no fade. */
  pause: () => void;
  closeMiniPlayer: () => void;
  /** Lowers the volume to zero over 5 seconds, then pauses. */
  fadeOutForPrayer: () => void;
  stopWithFade: () => void;
  /** Stops a fade in progress and brings the volume back. */
  cancelFade: () => void;
  next: () => void;
  prev: () => void;
  setVariant: (variant: Variant) => void;
  setChorusEndMode: (mode: ChorusEndMode) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (volume: number, separate?: boolean) => void;
  toggleMute: () => void;
  seek: (seconds: number) => void;
  removeFromQueue: (index: number) => void;
  syncSong: (song: Song) => void;
}

interface Progress {
  currentTime: number;
  duration: number;
}

const PlayerContext = createContext<PlayerValue | null>(null);
const ProgressContext = createContext<Progress>({ currentTime: 0, duration: 0 });

// A tiny silent clip, played inside the tap so phones allow the real track to start afterwards.
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

const initial: State = {
  corinhoRepeat: false,
  miniPlayerHidden: false,
  queue: [],
  index: 0,
  variant: "voz",
  chorusEndMode: "stop",
  isPlaying: false,
  loading: false,
  shuffle: false,
  repeat: "off",
  volume: 1,
  muted: false,
  fading: false,
  meetingId: null,
  prayerBackground: null,
};

function isReal(audio: HTMLAudioElement) {
  return !!audio.src && !audio.src.startsWith("data:");
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>(initial);
  const [progress, setProgress] = useState<Progress>({ currentTime: 0, duration: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Keep the queue, index and variant intact while the same audio element plays a shortcut.
  const prayerSessionRef = useRef<{ position: number; wasPlaying: boolean; duration: number } | null>(null);
  const originalLevel = useRef<{volume: number; muted: boolean} | null>(null);
  const manualMeeting = useRef<string | null>(null);
  const setManualMeeting = useCallback((id: string | null) => { manualMeeting.current = id; }, []);
  const stateRef = useRef(state);
  const tokenRef = useRef(0);
  const unlockedRef = useRef(false);
  const loadedPathRef = useRef<string | null>(null);
  const endedRef = useRef<() => void>(() => {});
  const fadeRef = useRef(0);
  const beforeChorusRef = useRef(0);
  const switchRef = useRef(0);
  const switchingRef = useRef(false);

  const update = useCallback((patch: Partial<State>) => {
    if ((Object.keys(patch) as (keyof State)[]).every(key => Object.is(stateRef.current[key], patch[key]))) return;
    stateRef.current = { ...stateRef.current, ...patch };
    setState(stateRef.current);
  }, []);

  const setCorinhoRepeat = useCallback((enabled: boolean) => update({corinhoRepeat: enabled}), [update]);
  const cancelPendingAudio = useCallback(() => {
    switchRef.current++;
    tokenRef.current++;
    fadeRef.current++;
    switchingRef.current = false;
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    unlockedRef.current = false;
    loadedPathRef.current = null;
    const onTime = () => {
      if (isReal(audio) && !stateRef.current.prayerBackground) {
        const currentTime = audio.currentTime;
        const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        setProgress(previous => previous.currentTime === currentTime && previous.duration === duration ? previous : {currentTime,duration});
      }
    };
    const onPlay = () => isReal(audio) && update({ isPlaying: true });
    const onPause = () => isReal(audio) && update({ isPlaying: false });
    const onEnded = () => isReal(audio) && endedRef.current();
    const onError = () => {
      if (!isReal(audio) || !audio.error) return;
      loadedPathRef.current = null;
      update({ isPlaying: false, fading: false, loading: false });
    };
    audio.addEventListener("error", onError);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      cancelPendingAudio();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("durationchange", onTime);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
      clearPreparedAudio();
    };
  }, [cancelPendingAudio, update]);

  /** Moves the volume between two levels; resolves false when another action took over. */
  const ramp = useCallback((from: number, to: number, ms: number) => {
    return new Promise<boolean>((resolve) => {
      const audio = audioRef.current;
      if (!audio) return resolve(false);
      const id = ++fadeRef.current;
      const startedAt = performance.now();
      const tick = () => {
        if (id !== fadeRef.current) return resolve(false);
        const elapsed = performance.now() - startedAt;
        audio.volume = fadeLevel(from, to, elapsed, ms);
        if (elapsed >= ms) return resolve(true);
        // Timer, not animation frame: fades must keep running with the tab in the background.
        setTimeout(tick, 40);
      };
      tick();
    });
  }, []);

  const cancelFade = useCallback(() => {
    fadeRef.current++;
    if (audioRef.current) audioRef.current.volume = stateRef.current.volume;
    if (stateRef.current.fading) update({ fading: false });
  }, [update]);

  const fadeOutAndPause = useCallback(
    async (ms: number) => {
      const audio = audioRef.current;
      if (!audio || !isReal(audio) || audio.paused) return;
      update({ fading: true });
      const done = await ramp(audio.volume, 0, ms);
      if (!done) return;
      audio.pause();
      audio.volume = stateRef.current.volume;
      update({ fading: false });
    },
    [ramp, update],
  );

  const unlock = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || unlockedRef.current) return;
    unlockedRef.current = true;
    if (!isReal(audio)) {
      audio.src = SILENCE;
      void audio.play().catch(() => {});
    }
  }, []);

  const load = useCallback(
    async (song: Song, variant: Variant, position: number, autoplay: boolean, fadeIn = false, readyUrl?: string, fadeMs = FADE_MS) => {
      const audio = audioRef.current;
      if (!audio) return;
      fadeRef.current++;
      if (stateRef.current.fading) update({ fading: false });
      const path = audioPath(song, variant);
      const token = ++tokenRef.current;
      if (!path) {
        audio.pause();
        loadedPathRef.current = null;
        audio.removeAttribute("src");
        audio.load();
        update({ loading: false, isPlaying: false });
        toast.error(`"${song.title}" ainda não tem arquivo de áudio.`);
        return false;
      }
      update({ loading: true });
      try {
        const url = readyUrl ?? preparedAudio(path) ?? (await getSignedUrl(path));
        if (token !== tokenRef.current) return;
        loadedPathRef.current = path;
        audio.src = url;
        if (!stateRef.current.prayerBackground) setProgress({ currentTime: position, duration: 0 });
        audio.volume = fadeIn && autoplay ? 0 : stateRef.current.volume;
        audio.muted = stateRef.current.muted;
        if (position > 0) {
          audio.addEventListener(
            "loadedmetadata",
            () => {
              if (token !== tokenRef.current) return;
              const max = Number.isFinite(audio.duration)
                ? Math.max(0, audio.duration - 1)
                : position;
              audio.currentTime = Math.min(position, max);
            },
            { once: true },
          );
        }
        if (autoplay) await audio.play();
        if (token !== tokenRef.current) return;
        if (fadeIn && autoplay && token === tokenRef.current) {
          void ramp(0, stateRef.current.volume, fadeMs);
        }
        return true;
      } catch (error) {
        if (token !== tokenRef.current) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        loadedPathRef.current = null;
        audio.pause();
        update({ isPlaying: false, fading: false });
        toast.error(`Não foi possível tocar "${song.title}".`);
        return false;
      } finally {
        if (token === tokenRef.current) update({ loading: false });
      }
    },
    [ramp, update],
  );

  const restoreLevel = useCallback(() => {
    if (!originalLevel.current) return;
    const level = originalLevel.current;
    originalLevel.current = null;
    update(level);
    if (audioRef.current) {
      audioRef.current.volume = level.volume;
      audioRef.current.muted = level.muted;
    }
  }, [update]);
  const finishPrayerBackground = useCallback(async (fadeMs = 0, resume?: boolean) => {
    const audio = audioRef.current;
    const session = prayerSessionRef.current;
    if (!audio || !session) return;
    cancelPendingAudio();
    const id = switchRef.current;
    update({ loading: false });
    if (fadeMs && !audio.paused) {
      update({ fading: true });
      const done = await ramp(audio.volume, 0, fadeMs);
      if (!done || id !== switchRef.current) return;
    }
    prayerSessionRef.current = null;
      restoreLevel();
    audio.pause();
    loadedPathRef.current = null;
    audio.removeAttribute("src");
    audio.load();
    update({ prayerBackground: null, fading: false, isPlaying: false });
    const { queue, index, variant } = stateRef.current;
    const song = queue[index];
    if (song) void load(song, variant, session.position, resume ?? session.wasPlaying, true);
  }, [cancelPendingAudio, load, ramp, restoreLevel, update]);

  const start = useCallback(
    (queue: Song[], index: number, meetingId: string | null, preferredVariant?: Variant, readyUrl?: string, fadeIn = false) => {
      const song = queue[index];
      if (!song) return;
      // Voice remains the default; an explicit operator action may request an available backing track.
      const variant: Variant =
        preferredVariant && audioPath(song, preferredVariant)
          ? preferredVariant
          : song.audio_path
            ? "voz"
            : song.backing_path
              ? "fundo"
              : "refrao";
      switchRef.current++;
      switchingRef.current = false;
      beforeChorusRef.current = 0;
      prayerSessionRef.current = null;
      restoreLevel();
      update({ corinhoRepeat: isCorinho(meetingId, song.category), queue, index, meetingId, variant, chorusEndMode: "stop", miniPlayerHidden: false, prayerBackground: null });
      setProgress({ currentTime: 0, duration: 0 });
      void load(song, variant, 0, true, fadeIn, readyUrl, SWITCH_FADE_MS);
      if (!isPrayerSong(song)) void logPlay(song, meetingId, variant)
        .then(() => queryClient.invalidateQueries({ queryKey: ["play_history"] }))
        .catch(() => {
          /* Playback stays available when history cannot reach Cloud. */
        });
    },
    [load, queryClient, restoreLevel, update],
  );

  /** Resolve the new file before interrupting the current audio. Only the last tap can switch it. */
  const switchAudio = useCallback(
    (path: string, onReady: (url: string) => void) => {
      unlock();
      const switchId = ++switchRef.current;
      tokenRef.current++;
      if (switchingRef.current || stateRef.current.fading) cancelFade();
      switchingRef.current = true;
      update({ loading: true, fading: false });
      void (async () => {
        try {
          const url = preparedAudio(path) ?? await getSignedUrl(path);
          if (switchId !== switchRef.current) return;
          const audio = audioRef.current;
          if (audio && isReal(audio) && !audio.paused && !(await ramp(audio.volume, 0, SWITCH_FADE_MS))) return;
          if (switchId !== switchRef.current) return;
          switchingRef.current = false;
          onReady(url);
        } catch {
          if (switchId === switchRef.current) toast.error("Não foi possível carregar o próximo áudio. O som atual foi mantido.");
        } finally {
          if (switchId === switchRef.current && switchingRef.current) {
            switchingRef.current = false;
            update({ loading: false });
          }
        }
      })();
    },
    [cancelFade, unlock, ramp, update],
  );

  const playPrayerBackground = useCallback((song: Song) => {
    const path = audioPath(song, "fundo");
    if (!path) {
      toast.error("Fundo sem arquivo.");
      return;
    }
    switchAudio(path, (url) => {
      const audio = audioRef.current;
      if (!audio) return;
      // A second shortcut must keep the original song's timestamp and play/pause state.
      prayerSessionRef.current ??= {
        position: isReal(audio) ? audio.currentTime : 0,
        wasPlaying: isReal(audio) && !audio.paused,
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      };
      audio.pause();
      update({ prayerBackground: song, isPlaying: false, miniPlayerHidden: false });
      void load(song, "fundo", 0, true, true, url, SWITCH_FADE_MS).then((ok) => {
        if (ok === false && stateRef.current.prayerBackground === song) void finishPrayerBackground();
      });
    });
  }, [finishPrayerBackground, load, switchAudio, update]);

  const playQueue = useCallback(
    (songs: Song[], startIndex: number, meetingId: string | null, preferredVariant?: Variant) => {
      const song = songs[startIndex];
      if (!song) return;
      if(!song.audio_path&&!song.backing_path&&!song.chorus_path){
        toast.error("Esta música ainda não tem áudio. Adicione um arquivo na Biblioteca.");
        return;
      }
      const audio = audioRef.current;
      if (!audio || !isReal(audio) || audio.paused) {
        unlock();
        start(songs, startIndex, meetingId, preferredVariant, undefined, true);
        return;
      }
      const variant = preferredVariant && audioPath(song, preferredVariant) ? preferredVariant
        : song.audio_path ? "voz" : song.backing_path ? "fundo" : "refrao";
      const path = audioPath(song, variant);
      if (!path) { toast.error("Este áudio ainda não foi enviado."); return; }
      switchAudio(path, (url) => start(songs, startIndex, meetingId, variant, url, true));
    },
    [start, unlock, switchAudio],
  );

  const jumpTo = useCallback(
    (index: number) => {
      const s = stateRef.current;
      unlock();
      playQueue(s.queue, index, s.meetingId);
    },
    [playQueue, unlock],
  );

  const next = useCallback(() => {
    const s = stateRef.current;
    const n = nextIndex({
      index: s.index,
      length: s.queue.length,
      shuffle: s.shuffle,
      repeat: s.repeat,
    });
    if (n === null) {
      if (s.queue.length > 0) toast("Fim da sequência.");
      return;
    }
    playQueue(s.queue, n, s.meetingId);
  }, [playQueue]);

  const prev = useCallback(() => {
    const s = stateRef.current;
    const audio = audioRef.current;
    if (audio && !s.prayerBackground && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const p = prevIndex({
      index: s.index,
      length: s.queue.length,
      shuffle: s.shuffle,
      repeat: s.repeat,
    });
    if (p !== null) playQueue(s.queue, p, s.meetingId);
  }, [playQueue]);

  endedRef.current = () => {
    const s = stateRef.current;
    const audio = audioRef.current;
    if (!audio || switchingRef.current) return;
    if (s.prayerBackground) {
      void finishPrayerBackground();
      return;
    }
    const song = s.queue[s.index];
    if (isCorinho(s.meetingId, song?.category)) {
      audio.currentTime = 0;
      if (s.corinhoRepeat) void audio.play().catch(() => toast.error("Não foi possível repetir o corinho."));
      else { audio.pause(); update({isPlaying:false}); }
      return;
    }
    const action = chorusEndAction(s.variant, s.chorusEndMode, !!song?.backing_path);
    if (action === "stop") {
      cancelFade();
      audio.pause();
      update({ isPlaying: false });
      return;
    }
    if (action === "backing" && song) {
      update({ variant: "fundo", chorusEndMode: "stop" });
      void load(song, "fundo", beforeChorusRef.current, true, true);
      return;
    }
    if (action === "loop") {
      audio.currentTime = 0;
      void audio.play().catch(() => toast.error("Não foi possível repetir o refrão."));
      return;
    }
    if (s.meetingId && manualMeeting.current === s.meetingId) {
      audio.pause();
      audio.currentTime = 0;
      update({ isPlaying: false });
      return;
    }
    if (s.repeat === "one") {
      audio.currentTime = 0;
      void audio.play().catch(() => {});
      return;
    }
    const n = nextIndex({
      index: s.index,
      length: s.queue.length,
      shuffle: s.shuffle,
      repeat: s.repeat,
    });
    if (n !== null) start(s.queue, n, s.meetingId);
  };

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const s = stateRef.current;
    const song = s.queue[s.index];
    if (!audio) return;
    if (s.prayerBackground) {
      void finishPrayerBackground(0, true);
      return;
    }
    if (!song) return;
    update({ miniPlayerHidden: false });
    if (s.loading || switchingRef.current) {
      cancelPendingAudio();
      cancelFade();
      audio.pause();
      update({ loading: false, isPlaying: false });
      return;
    }
    if (!isReal(audio) || loadedPathRef.current !== audioPath(song, s.variant)) {
      unlock();
      void load(song, s.variant, 0, true);
    } else if (s.fading) {
      // Tapping again while the volume is going down keeps the music playing.
      cancelFade();
    } else if (audio.paused) {
      audio.volume = 0;
      audio
        .play()
        .then(() => { if (!audio.paused && !stateRef.current.loading && !switchingRef.current) return ramp(0, stateRef.current.volume, FADE_MS); })
        .catch(() => {
          audio.volume = stateRef.current.volume;
          toast.error("Não foi possível retomar a música.");
        });
    } else {
      void fadeOutAndPause(FADE_MS);
    }
  }, [cancelFade, cancelPendingAudio, fadeOutAndPause, finishPrayerBackground, load, ramp, unlock, update]);

  const pause = useCallback(() => {
    if (stateRef.current.prayerBackground) {
      void finishPrayerBackground(0, false);
      return;
    }
    cancelPendingAudio();
    update({ loading: false });
    cancelFade();
    audioRef.current?.pause();
  }, [cancelFade, cancelPendingAudio, finishPrayerBackground, update]);

  const closeMiniPlayer = useCallback(() => {
    pause();
    update({ miniPlayerHidden: true, isPlaying: false });
  }, [pause, update]);

  const fadeOutForPrayer = useCallback(
    () => {
      if (stateRef.current.prayerBackground) void finishPrayerBackground(PRAYER_FADE_MS, false);
      else {
        cancelPendingAudio();
        update({ loading: false });
        void fadeOutAndPause(PRAYER_FADE_MS);
      }
    },
    [cancelPendingAudio, fadeOutAndPause, finishPrayerBackground, update],
  );

  const stopWithFade = useCallback(() => {
    if (stateRef.current.prayerBackground) {
      void finishPrayerBackground(STOP_FADE_MS);
      return;
    }
    cancelPendingAudio();
    update({ loading: false });
    void fadeOutAndPause(STOP_FADE_MS);
  }, [cancelPendingAudio, fadeOutAndPause, finishPrayerBackground, update]);

  const setVariant = useCallback(
    (variant: Variant) => {
      const audio = audioRef.current;
      const s = stateRef.current;
      const song = s.queue[s.index];
      if (!audio || !song || s.prayerBackground || variant === s.variant || s.loading || switchingRef.current) return;
      const path = audioPath(song, variant);
      if (!path) {
        toast.error(
          variant === "refrao"
            ? "Esta música ainda não tem arquivo de refrão."
            : variant === "fundo"
              ? "Esta música ainda não tem fundo instrumental."
              : "Esta música ainda não tem a versão com voz.",
        );
        return;
      }
      const wasPlaying = isReal(audio) && !audio.paused;
      const previous = s.variant;
      let originalPosition = isReal(audio) ? audio.currentTime : 0;
      const switchId = ++switchRef.current;
      tokenRef.current++;
      switchingRef.current = true;
      update({ loading: true, fading: false });

      void (async () => {
        try {
          // Resolve the next file before fading the current audio, so network errors
          // never interrupt the version that is already playing.
          const readyUrl = preparedAudio(path) ?? await getSignedUrl(path);
          if (switchId !== switchRef.current) return;

          if (wasPlaying && !(await ramp(audio.volume, 0, FADE_MS))) {
            if (switchId === switchRef.current) update({ loading: false });
            return;
          }
          if (switchId !== switchRef.current) return;

          originalPosition = isReal(audio) ? audio.currentTime : originalPosition;
          if (variant === "refrao") beforeChorusRef.current = originalPosition;
          const position = variantPosition(
            previous,
            variant,
            originalPosition,
            beforeChorusRef.current,
          );
          update({ variant, loading: false });
          await load(song, variant, position, wasPlaying, true, readyUrl);
        } catch {
          if (switchId === switchRef.current) {
            toast.error("Não foi possível carregar esta versão. A música atual foi mantida.");
            update({ loading: false });
            if (wasPlaying && !audio.paused) audio.volume = stateRef.current.volume;
          }
        } finally {
          if (switchId === switchRef.current) switchingRef.current = false;
        }
      })();
    },
    [load, ramp, update],
  );

  const toggleShuffle = useCallback(() => update({ shuffle: !stateRef.current.shuffle }), [update]);

  const setChorusEndMode = useCallback(
    (mode: ChorusEndMode) => {
      const s = stateRef.current;
      const song = s.queue[s.index];
      if (!song?.chorus_path || (mode === "backing" && !song.backing_path)) return;
      update({ chorusEndMode: mode });
    },
    [update],
  );

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ["off", "all", "one"];
    const i = order.indexOf(stateRef.current.repeat);
    update({ repeat: order[(i + 1) % order.length] ?? "off" });
  }, [update]);

  const setVolume = useCallback(
    (volume: number, separate = false) => {
      if (separate && stateRef.current.prayerBackground) originalLevel.current ??= {volume: stateRef.current.volume, muted: stateRef.current.muted};
      if (!Number.isFinite(volume)) return;
      const v = Math.min(1, Math.max(0, volume));
      fadeRef.current++;
      if (audioRef.current) {
        audioRef.current.volume = v;
        if (v > 0) audioRef.current.muted = false;
      }
      update(v > 0 ? { volume: v, muted: false, fading: false } : { volume: v, fading: false });
    },
    [update],
  );

  const toggleMute = useCallback(() => {
    const muted = !stateRef.current.muted;
    if (audioRef.current) audioRef.current.muted = muted;
    update({ muted });
  }, [update]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !isReal(audio) || !Number.isFinite(seconds)) return;
    const duration = prayerSessionRef.current ? prayerSessionRef.current.duration : audio.duration;
    const position = Math.max(0, Number.isFinite(duration) && duration > 0 ? Math.min(seconds, duration) : seconds);
    if (prayerSessionRef.current) prayerSessionRef.current.position = position;
    else if (audio.readyState > 0) audio.currentTime = position;
    else return;
    setProgress((p) => ({ ...p, currentTime: position }));
  }, []);

  const removeFromQueue = useCallback(
    (index: number) => {
      const s = stateRef.current;
      if (index === s.index || index < 0 || index >= s.queue.length) return;
      update({
        queue: s.queue.filter((_, i) => i !== index),
        index: index < s.index ? s.index - 1 : s.index,
      });
    },
    [update],
  );

  const syncSong = useCallback(
    (song: Song) => {
      const s = stateRef.current;
      if (s.queue.some((q) => q.id === song.id)) {
        update({ queue: s.queue.map((q) => (q.id === song.id ? song : q)) });
      }
    },
    [update],
  );

  const current = state.queue[state.index] ?? null;
  const audible = state.prayerBackground ?? current;

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = audible
      ? new MediaMetadata({ title: audible.title, artist: audible.artist, album: "Bluana" })
      : null;
    const handlers = [["play", () => { if (!stateRef.current.isPlaying && !stateRef.current.loading) toggle(); }], ["pause", pause], ["nexttrack", next], ["previoustrack", prev]] as const;
    for (const [action, handler] of handlers) {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* Browser does not support this action. */ }
    }
    return () => {
      for (const [action] of handlers) {
        try { navigator.mediaSession.setActionHandler(action, null); } catch { /* Unsupported action. */ }
      }
    };
  }, [audible, toggle, pause, next, prev]);

  const value = useMemo<PlayerValue>(
    () => ({
      ...state,
      current,
      setCorinhoRepeat,
      setManualMeeting,
      playQueue,
      playPrayerBackground,
      jumpTo,
      toggle,
      pause,
      closeMiniPlayer,
      fadeOutForPrayer,
      stopWithFade,
      cancelFade,
      next,
      prev,
      setVariant,
      setChorusEndMode,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      toggleMute,
      seek,
      removeFromQueue,
      syncSong,
    }),
    [
      state,
      current,
      setCorinhoRepeat,
      setManualMeeting,
      playQueue,
      playPrayerBackground,
      jumpTo,
      toggle,
      pause,
      closeMiniPlayer,
      fadeOutForPrayer,
      stopWithFade,
      cancelFade,
      next,
      prev,
      setVariant,
      setChorusEndMode,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      toggleMute,
      seek,
      removeFromQueue,
      syncSong,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      <ProgressContext.Provider value={progress}>{children}</ProgressContext.Provider>
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error("usePlayer must be used inside PlayerProvider");
  return value;
}

export function useProgress(): Progress {
  return useContext(ProgressContext);
}
