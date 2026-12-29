import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useAuthStore } from '@/store/useAuthStore';
import { getSongStreamUrl, recordSongPlay } from '@/services/api';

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
  const player = useAudioPlayer(null, 250);
  const status = useAudioPlayerStatus(player);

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

  // Configure native background audio & interruption handling
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    }).catch(() => {
      // Non-fatal on web/unsupported environments
    });
  }, []);

  // Load new track or restart when playTrigger increments
  useEffect(() => {
    if (!currentTrack) {
      loadedTrackIdRef.current = null;
      return;
    }
    if (loadedTrackIdRef.current === currentTrack.id) {
      if (loadedTriggerRef.current !== playTrigger) {
        loadedTriggerRef.current = playTrigger;
        handledFinishRef.current = false;
        player.seekTo(0).then(() => player.play()).catch(() => {});
      }
      return;
    }

    loadedTrackIdRef.current = currentTrack.id;
    loadedTriggerRef.current = playTrigger;
    handledFinishRef.current = false;
    setError(null);

    try {
      player.replace({ uri: getSongStreamUrl(currentTrack.id) });
      try {
        player.loop = repeatMode === 'one';
      } catch {
        // ignore on platforms where loop setter requires loaded state
      }
      player.play();
      if (useAuthStore.getState().accessToken) {
        recordSongPlay(currentTrack.id).catch(() => {});
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to stream audio');
      setIsPlaying(false);
    }
  }, [currentTrack, playTrigger, player, repeatMode, setError, setIsPlaying]);

  // Keep loop flag synced with repeatMode
  useEffect(() => {
    try {
      player.loop = repeatMode === 'one';
    } catch {
      // ignore if player not ready
    }
  }, [player, repeatMode]);

  // Sync status updates into Zustand
  // Note: expo-audio@0.3.5 web returns currentTime/duration in milliseconds, whereas native returns seconds.
  useEffect(() => {
    const isWeb = Platform.OS === 'web';
    const rawCurrent = Number.isFinite(status.currentTime) ? status.currentTime : 0;
    const rawDuration = Number.isFinite(status.duration) ? status.duration : 0;
    const posMs = Math.max(0, Math.round(isWeb ? rawCurrent : rawCurrent * 1000));
    const durMs = Math.max(0, Math.round(isWeb ? rawDuration : rawDuration * 1000));
    setPlaybackProgress(posMs, durMs, status.isBuffering);
    setIsPlaying(status.playing);

    if (status.didJustFinish && !handledFinishRef.current) {
      handledFinishRef.current = true;
      if (repeatMode === 'one') {
        player.seekTo(0).then(() => player.play()).catch(() => {});
        handledFinishRef.current = false;
      } else {
        nextTrack();
      }
    } else if (!status.didJustFinish) {
      handledFinishRef.current = false;
    }
  }, [
    status.currentTime,
    status.duration,
    status.isBuffering,
    status.playing,
    status.didJustFinish,
    repeatMode,
    player,
    nextTrack,
    setIsPlaying,
    setPlaybackProgress,
  ]);

  const togglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    if (player.playing) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  }, [currentTrack, player, setIsPlaying]);

  const seekToSeconds = useCallback(
    (seconds: number) => {
      if (!currentTrack) return;
      const clamped = Math.max(0, seconds);
      const arg = Platform.OS === 'web' ? clamped * 1000 : clamped;
      player.seekTo(arg).catch(() => {});
    },
    [currentTrack, player]
  );

  const retryPlayback = useCallback(() => {
    if (!currentTrack) return;
    setError(null);
    loadedTrackIdRef.current = null;
    try {
      player.replace({ uri: getSongStreamUrl(currentTrack.id) });
      player.play();
      loadedTrackIdRef.current = currentTrack.id;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Retry failed');
    }
  }, [currentTrack, player, setError]);

  return (
    <AudioControlsContext.Provider value={{ togglePlayPause, seekToSeconds, retryPlayback }}>
      {children}
    </AudioControlsContext.Provider>
  );
}
