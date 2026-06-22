import { useCallback, useEffect, useRef, useState } from "react";
import { resolvePlayUrl } from "./radio";
import { rememberLastStation, patchSettings } from "./db";
import { toSaved, type Station } from "./types";

export type PlayState = "idle" | "connecting" | "buffering" | "playing" | "error";

export interface PlayerApi {
  current: Station | null;
  state: PlayState;
  error: string | null;
  volume: number;
  /** 0..1 instantaneous level for the VU meter. */
  level: number;
  play: (station: Station) => void;
  stop: () => void;
  toggle: () => void;
  setVolume: (v: number) => void;
}

const CONNECT_TIMEOUT = 12000;

export function usePlayer(initialVolume: number): PlayerApi {
  const [current, setCurrent] = useState<Station | null>(null);
  const [state, setState] = useState<PlayState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolumeState] = useState(initialVolume);
  const [level, setLevel] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const playTokenRef = useRef(0);

  // Lazily create the <audio> element + WebAudio graph once.
  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const el = new Audio();
      el.crossOrigin = "anonymous";
      el.preload = "none";
      el.volume = volume;
      audioRef.current = el;
    }
    return audioRef.current;
  }, [volume]);

  const ensureAnalyser = useCallback(() => {
    const el = ensureAudio();
    if (!ctxRef.current) {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.8;
        // crossOrigin "anonymous" lets the analyser read CORS-clean streams;
        // for streams without CORS headers the graph still plays, the meter
        // just reads silence — we guard against that gracefully below.
        const source = ctx.createMediaElementSource(el);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        ctxRef.current = ctx;
        analyserRef.current = analyser;
        sourceRef.current = source;
      } catch {
        // WebAudio unavailable — playback still works via the bare element.
      }
    }
    if (ctxRef.current?.state === "suspended") void ctxRef.current.resume();
  }, [ensureAudio]);

  // VU-meter loop.
  useEffect(() => {
    const tick = () => {
      const analyser = analyserRef.current;
      if (analyser && state === "playing") {
        const buf = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length) / 255;
        setLevel((prev) => prev * 0.6 + rms * 0.4);
      } else {
        setLevel((prev) => (prev > 0.01 ? prev * 0.85 : 0));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [state]);

  const clearConnectTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const stop = useCallback(() => {
    playTokenRef.current += 1;
    clearConnectTimeout();
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    setState("idle");
  }, []);

  const play = useCallback(
    (station: Station) => {
      const token = ++playTokenRef.current;
      setCurrent(station);
      setError(null);
      setState("connecting");

      const el = ensureAudio();
      ensureAnalyser();
      clearConnectTimeout();

      const onPlaying = () => {
        if (token !== playTokenRef.current) return;
        clearConnectTimeout();
        setState("playing");
      };
      const onWaiting = () => {
        if (token !== playTokenRef.current) return;
        setState((s) => (s === "playing" ? "buffering" : s));
      };
      const onError = () => {
        if (token !== playTokenRef.current) return;
        clearConnectTimeout();
        setError("dead");
        setState("error");
      };

      el.onplaying = onPlaying;
      el.onwaiting = onWaiting;
      el.onstalled = onWaiting;
      el.onerror = onError;

      timeoutRef.current = window.setTimeout(() => {
        if (token !== playTokenRef.current) return;
        // Still not playing after the grace window → treat as a dead stream.
        if (el.paused || el.readyState < 3) {
          setError("timeout");
          setState("error");
          el.pause();
        }
      }, CONNECT_TIMEOUT);

      void (async () => {
        const url = await resolvePlayUrl(station);
        if (token !== playTokenRef.current) return;
        try {
          el.src = url;
          el.volume = volume;
          await el.play();
          void rememberLastStation(toSaved(station));
        } catch {
          if (token !== playTokenRef.current) return;
          clearConnectTimeout();
          setError("blocked");
          setState("error");
        }
      })();
    },
    [ensureAudio, ensureAnalyser, volume],
  );

  const toggle = useCallback(() => {
    if (!current) return;
    if (state === "playing" || state === "buffering" || state === "connecting") {
      stop();
    } else {
      play(current);
    }
  }, [current, state, stop, play]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.min(1, Math.max(0, v));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
    void patchSettings({ volume: clamped });
  }, []);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      clearConnectTimeout();
      audioRef.current?.pause();
      void ctxRef.current?.close();
    };
  }, []);

  return { current, state, error, volume, level, play, stop, toggle, setVolume };
}
