'use client';

import { useCallback, useEffect, useRef } from 'react';

export function useMessageArrivalSound(ready: boolean, audioUrl: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const primingRef = useRef(false);
  const playbackVersionRef = useRef(0);

  const prime = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || unlockedRef.current || primingRef.current) return;
    primingRef.current = true;
    const version = ++playbackVersionRef.current;
    audio.muted = true;
    audio.currentTime = 0;
    void audio.play().then(() => {
      if (audioRef.current !== audio || playbackVersionRef.current !== version) return;
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      unlockedRef.current = true;
    }).catch(() => {
      if (audioRef.current === audio && playbackVersionRef.current === version) audio.muted = false;
    }).finally(() => {
      if (playbackVersionRef.current === version) primingRef.current = false;
    });
  }, []);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    // An incoming message supersedes a pending silent activation.
    const version = ++playbackVersionRef.current;
    primingRef.current = false;
    audio.muted = false;
    audio.currentTime = 0;
    void audio.play().then(() => {
      if (audioRef.current === audio && playbackVersionRef.current === version) unlockedRef.current = true;
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audioRef.current = audio;
    unlockedRef.current = false;
    primingRef.current = false;
    const activate = () => prime();
    window.addEventListener('pointerdown', activate, { passive: true });
    window.addEventListener('keydown', activate);
    return () => {
      window.removeEventListener('pointerdown', activate);
      window.removeEventListener('keydown', activate);
      ++playbackVersionRef.current;
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [ready, prime, audioUrl]);

  return play;
}
