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

import { getSignedUrl, logPlay, type Song, type Variant } from "./library";
import { nextIndex, prevIndex, type RepeatMode } from "./queue";

interface State {
  queue: Song[];
  index: number;
  variant: Variant;
  isPlaying: boolean;
  loading: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  meetingId: string | null;
}

interface PlayerValue extends State {
  current: Song | null;
  playQueue: (songs: Song[], start: number, meetingId: string | null) => void;
  jumpTo: (index: number) => void;
  toggle: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  setVariant: (variant: Variant) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (volume: number) => void;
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
  queue: [],
  index: 0,
  variant: "voz",
  isPlaying: false,
  loading: false,
  shuffle: false,
  repeat: "off",
  volume: 1,
  muted: false,
  meetingId: null,
};

function isReal(audio: HTMLAudioElement) {
  return !!audio.src && !audio.src.startsWith("data:");
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>(initial);
  const [progress, setProgress] = useState<Progress>({ currentTime: 0, duration: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stateRef = useRef(state);
  const tokenRef = useRef(0);
  const unlockedRef = useRef(false);
  const endedRef = useRef<() => void>(() => {});

  const update = useCallback((patch: Partial<State>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    setState(stateRef.current);
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    const onTime = () => {
      if (isReal(audio)) {
        setProgress({
          currentTime: audio.currentTime,
          duration: Number.isFinite(audio.duration) ? audio.duration : 0,
        });
      }
    };
    const onPlay = () => isReal(audio) && update({ isPlaying: true });
    const onPause = () => isReal(audio) && update({ isPlaying: false });
    const onEnded = () => isReal(audio) && endedRef.current();
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("durationchange", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [update]);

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
    async (song: Song, variant: Variant, position: number, autoplay: boolean) => {
      const audio = audioRef.current;
      if (!audio) return;
      const path = variant === "fundo" ? song.backing_path : song.audio_path;
      const token = ++tokenRef.current;
      if (!path) {
        audio.pause();
        toast.error(`"${song.title}" ainda não tem arquivo de áudio.`);
        return;
      }
      update({ loading: true });
      try {
        const url = await getSignedUrl(path);
        if (token !== tokenRef.current) return;
        audio.src = url;
        audio.volume = stateRef.current.volume;
        audio.muted = stateRef.current.muted;
        if (position > 0) {
          audio.addEventListener(
            "loadedmetadata",
            () => {
              if (token !== tokenRef.current) return;
              const max = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 1) : position;
              audio.currentTime = Math.min(position, max);
            },
            { once: true },
          );
        }
        if (autoplay) await audio.play();
      } catch (error) {
        if (token !== tokenRef.current) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        toast.error(`Não foi possível tocar "${song.title}".`);
      } finally {
        if (token === tokenRef.current) update({ loading: false });
      }
    },
    [update],
  );

  const start = useCallback(
    (queue: Song[], index: number, meetingId: string | null) => {
      const song = queue[index];
      if (!song) return;
      // Always starts on the voice version when it exists: switching to "Fundo" is a manual choice.
      const variant: Variant = song.audio_path ? "voz" : "fundo";
      update({ queue, index, meetingId, variant });
      setProgress({ currentTime: 0, duration: 0 });
      void load(song, variant, 0, true);
      void logPlay(song, meetingId, variant).then(() =>
        queryClient.invalidateQueries({ queryKey: ["play_history"] }),
      );
    },
    [load, queryClient, update],
  );

  const playQueue = useCallback(
    (songs: Song[], startIndex: number, meetingId: string | null) => {
      unlock();
      start(songs, startIndex, meetingId);
    },
    [start, unlock],
  );

  const jumpTo = useCallback(
    (index: number) => {
      const s = stateRef.current;
      unlock();
      start(s.queue, index, s.meetingId);
    },
    [start, unlock],
  );

  const next = useCallback(() => {
    const s = stateRef.current;
    const n = nextIndex({ index: s.index, length: s.queue.length, shuffle: s.shuffle, repeat: s.repeat });
    if (n === null) {
      if (s.queue.length > 0) toast("Fim da sequência.");
      return;
    }
    start(s.queue, n, s.meetingId);
  }, [start]);

  const prev = useCallback(() => {
    const s = stateRef.current;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    const p = prevIndex({ index: s.index, length: s.queue.length, shuffle: s.shuffle, repeat: s.repeat });
    if (p !== null) start(s.queue, p, s.meetingId);
  }, [start]);

  endedRef.current = () => {
    const s = stateRef.current;
    const audio = audioRef.current;
    if (!audio) return;
    if (s.repeat === "one") {
      audio.currentTime = 0;
      void audio.play().catch(() => {});
      return;
    }
    const n = nextIndex({ index: s.index, length: s.queue.length, shuffle: s.shuffle, repeat: s.repeat });
    if (n !== null) start(s.queue, n, s.meetingId);
  };

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    const s = stateRef.current;
    const song = s.queue[s.index];
    if (!audio || !song) return;
    if (!isReal(audio)) {
      unlock();
      void load(song, s.variant, 0, true);
    } else if (audio.paused) {
      void audio.play().catch(() => toast.error("Não foi possível retomar a música."));
    } else {
      audio.pause();
    }
  }, [load, unlock]);

  const pause = useCallback(() => audioRef.current?.pause(), []);

  const setVariant = useCallback(
    (variant: Variant) => {
      const audio = audioRef.current;
      const s = stateRef.current;
      const song = s.queue[s.index];
      if (!audio || !song || variant === s.variant) return;
      const path = variant === "fundo" ? song.backing_path : song.audio_path;
      if (!path) {
        toast.error(
          variant === "fundo"
            ? "Esta música ainda não tem fundo instrumental."
            : "Esta música ainda não tem a versão com voz.",
        );
        return;
      }
      const wasPlaying = isReal(audio) && !audio.paused;
      const position = isReal(audio) ? audio.currentTime : 0;
      update({ variant });
      void load(song, variant, position, wasPlaying);
    },
    [load, update],
  );

  const toggleShuffle = useCallback(() => update({ shuffle: !stateRef.current.shuffle }), [update]);

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ["off", "all", "one"];
    const i = order.indexOf(stateRef.current.repeat);
    update({ repeat: order[(i + 1) % order.length] ?? "off" });
  }, [update]);

  const setVolume = useCallback(
    (volume: number) => {
      const v = Math.min(1, Math.max(0, volume));
      if (audioRef.current) {
        audioRef.current.volume = v;
        if (v > 0) audioRef.current.muted = false;
      }
      update(v > 0 ? { volume: v, muted: false } : { volume: v });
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
    if (!audio || !isReal(audio)) return;
    audio.currentTime = seconds;
    setProgress((p) => ({ ...p, currentTime: seconds }));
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

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (current) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: "Bluana",
      });
    }
    navigator.mediaSession.setActionHandler("play", toggle);
    navigator.mediaSession.setActionHandler("pause", pause);
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("previoustrack", prev);
  }, [current, toggle, pause, next, prev]);

  const value = useMemo<PlayerValue>(
    () => ({
      ...state,
      current,
      playQueue,
      jumpTo,
      toggle,
      pause,
      next,
      prev,
      setVariant,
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
      playQueue,
      jumpTo,
      toggle,
      pause,
      next,
      prev,
      setVariant,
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
