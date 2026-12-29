import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
  AudioPlayer,
  AudioStatus,
  createAudioPlayer,
  setAudioModeAsync,
  setIsAudioActiveAsync,
} from 'expo-audio';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useAuthStore } from '@/store/useAuthStore';
import { recordSongPlay, resolveDirectStreamUrl } from '@/services/api';

interface AudioControls {
  togglePlayPause: () => void;
  seekToSeconds: (seconds: number) => void;
  retryPlayback: () => void;
}

const AudioControlsContext = createContext<AudioControls>({
  togglePlayPause: () => {},
  seekToSeconds: () => {},
  retryPlayback: () => {},
});

export function useAudioControls(): AudioControls {
  return useContext(AudioControlsContext);
}

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const playerRef = useRef<AudioPlayer | null>(null);
  const listenerRef = useRef<{ remove: () => void } | null>(null);

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const playTrigger = usePlayerStore((s) => s.playTrigger);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setPlaybackProgress = usePlayerStore((s) => s.setPlaybackProgress);
  const setError = usePlayerStore((s) => s.setError);
  const nextTrack = usePlayerStore((s) => s.nextTrack);

  const loadedTrackIdRef = useRef<string | null>(null);
  const loadedTriggerRef = useRef<number>(0);
  const handledFinishRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const repeatModeRef = useRef(repeatMode);
  repeatModeRef.current = repeatMode;

  const disposeCurrentPlayer = useCallback(() => {
    try {
      listenerRef.current?.remove();
    } catch {
      // ignore
    }
    listenerRef.current = null;
    try {
      playerRef.current?.pause();
    } catch {
      // ignore
    }
    try {
      playerRef.current?.remove();
    } catch {
      // ignore
    }
    playerRef.current = null;
  }, []);

  // Configure native background audio & interruption handling
  useEffect(() => {
    setIsAudioActiveAsync(true).catch(() => {});
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    }).catch(() => {
      // Non-fatal on web/unsupported environments
    });

    return () => {
      disposeCurrentPlayer();
    };
  }, [disposeCurrentPlayer]);

  const attachAndPlay = useCallback(
    (streamUrl: string) => {
      disposeCurrentPlayer();

      const nextPlayer = createAudioPlayer({ uri: streamUrl }, 500);
      playerRef.current = nextPlayer;
      pendingPlayRef.current = true;
      handledFinishRef.current = false;

      try {
        nextPlayer.loop = repeatModeRef.current === 'one';
      } catch {
        // ignore
      }

      listenerRef.current = nextPlayer.addListener('playbackStatusUpdate', (status: AudioStatus) => {
        if (playerRef.current !== nextPlayer) {
          return;
        }
        const isWeb = Platform.OS === 'web';
        const rawCurrent = Number.isFinite(status.currentTime) ? status.currentTime : 0;
        const rawDuration = Number.isFinite(status.duration) ? status.duration : 0;
        const posMs = Math.max(0, Math.round(isWeb ? rawCurrent : rawCurrent * 1000));
        const durMs = Math.max(0, Math.round(isWeb ? rawDuration : rawDuration * 1000));

        setPlaybackProgress(posMs, durMs, status.isBuffering);
        setIsPlaying(status.playing);

        if (status.isLoaded && pendingPlayRef.current && !status.playing) {
          pendingPlayRef.current = false;
          try {
            nextPlayer.play();
          } catch {
            // ignore
          }
        } else if (status.playing) {
          pendingPlayRef.current = false;
        }

        if (status.didJustFinish && !handledFinishRef.current) {
          handledFinishRef.current = true;
          if (repeatModeRef.current === 'one') {
            nextPlayer.seekTo(0).then(() => nextPlayer.play()).catch(() => {});
            handledFinishRef.current = false;
          } else {
            nextTrack();
          }
        } else if (!status.didJustFinish) {
          handledFinishRef.current = false;
        }
      });

      try {
        nextPlayer.play();
      } catch {
        // will retry on isLoaded listener
      }
    },
    [disposeCurrentPlayer, nextTrack, setIsPlaying, setPlaybackProgress]
  );

  // Load new track or restart when playTrigger increments
  useEffect(() => {
    if (!currentTrack) {
      loadedTrackIdRef.current = null;
      return;
    }
    if (loadedTrackIdRef.current === currentTrack.id && playerRef.current) {
      if (loadedTriggerRef.current !== playTrigger) {
        loadedTriggerRef.current = playTrigger;
        handledFinishRef.current = false;
        playerRef.current
          .seekTo(0)
          .then(() => playerRef.current?.play())
          .catch(() => {});
      }
      return;
    }

    loadedTrackIdRef.current = currentTrack.id;
    loadedTriggerRef.current = playTrigger;
    setError(null);

    let cancelled = false;
    resolveDirectStreamUrl(currentTrack.id)
      .then((streamUrl) => {
        if (cancelled) return;
        attachAndPlay(streamUrl);
        if (useAuthStore.getState().accessToken) {
          recordSongPlay(currentTrack.id).catch(() => {});
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        pendingPlayRef.current = false;
        setError(err instanceof Error ? err.message : 'Unable to stream audio');
        setIsPlaying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentTrack, playTrigger, attachAndPlay, setError, setIsPlaying]);

  // Keep loop flag synced with repeatMode
  useEffect(() => {
    try {
      if (playerRef.current) {
        playerRef.current.loop = repeatMode === 'one';
      }
    } catch {
      // ignore if player not ready
    }
  }, [repeatMode]);

  const togglePlayPause = useCallback(() => {
    const player = playerRef.current;
    if (!currentTrack || !player) return;
    if (player.playing) {
      pendingPlayRef.current = false;
      player.pause();
      setIsPlaying(false);
    } else {
      pendingPlayRef.current = true;
      player.play();
      setIsPlaying(true);
    }
  }, [currentTrack, setIsPlaying]);

  const seekToSeconds = useCallback(
    (seconds: number) => {
      const player = playerRef.current;
      if (!currentTrack || !player) return;
      const clamped = Math.max(0, seconds);
      const arg = Platform.OS === 'web' ? clamped * 1000 : clamped;
      player.seekTo(arg).catch(() => {});
    },
    [currentTrack]
  );

  const retryPlayback = useCallback(() => {
    if (!currentTrack) return;
    setError(null);
    loadedTrackIdRef.current = null;
    resolveDirectStreamUrl(currentTrack.id)
      .then((streamUrl) => {
        attachAndPlay(streamUrl);
        loadedTrackIdRef.current = currentTrack.id;
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Retry failed');
      });
  }, [currentTrack, attachAndPlay, setError]);

  return (
    <AudioControlsContext.Provider value={{ togglePlayPause, seekToSeconds, retryPlayback }}>
      {children}
    </AudioControlsContext.Provider>
  );
}
