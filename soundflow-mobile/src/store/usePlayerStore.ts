import { create } from 'zustand';
import { Song } from '@/types/music';

interface PlayerState {
  currentTrack: Song | null;
  queue: Song[];
  currentIndex: number;
  playTrigger: number;
  isPlaying: boolean;
  isBuffering: boolean;
  positionMillis: number;
  durationMillis: number;
  shuffle: boolean;
  repeatMode: 'off' | 'all' | 'one';
  error: string | null;

  playSong: (song: Song, queue?: Song[]) => void;
  setQueueAndPlay: (queue: Song[], startIndex?: number) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setPlaybackProgress: (positionMillis: number, durationMillis: number, isBuffering?: boolean) => void;
  setError: (error: string | null) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  removeFromQueue: (songId: string) => void;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  currentTrack: null,
  queue: [],
  currentIndex: -1,
  playTrigger: 0,
  isPlaying: false,
  isBuffering: false,
  positionMillis: 0,
  durationMillis: 0,
  shuffle: false,
  repeatMode: 'off',
  error: null,

  playSong: (song, queue) => {
    const list = queue && queue.length > 0 ? queue : [song];
    const index = Math.max(0, list.findIndex((s) => s.id === song.id));
    set((s) => ({
      currentTrack: song,
      queue: list,
      currentIndex: index,
      playTrigger: s.playTrigger + 1,
      isPlaying: true,
      positionMillis: 0,
      durationMillis: song.duration * 1000,
      error: null,
    }));
  },

  setQueueAndPlay: (queue, startIndex = 0) => {
    if (queue.length === 0) return;
    const safeIndex = Math.max(0, Math.min(startIndex, queue.length - 1));
    const song = queue[safeIndex];
    set((s) => ({
      currentTrack: song,
      queue,
      currentIndex: safeIndex,
      playTrigger: s.playTrigger + 1,
      isPlaying: true,
      positionMillis: 0,
      durationMillis: song.duration * 1000,
      error: null,
    }));
  },

  setIsPlaying: (isPlaying) =>
    set((s) => (s.isPlaying === isPlaying ? s : { isPlaying })),

  setPlaybackProgress: (positionMillis, durationMillis, isBuffering = false) =>
    set((s) => {
      const sameSec = Math.floor(positionMillis / 1000) === Math.floor(s.positionMillis / 1000);
      if (sameSec && durationMillis === s.durationMillis && isBuffering === s.isBuffering) {
        return s;
      }
      return { positionMillis, durationMillis, isBuffering };
    }),

  setError: (error) => set({ error }),

  nextTrack: () => {
    const { queue, currentIndex, shuffle, repeatMode } = get();
    if (queue.length === 0) return;
    let nextIndex = currentIndex + 1;
    if (shuffle && queue.length > 1) {
      do {
        nextIndex = Math.floor(Math.random() * queue.length);
      } while (nextIndex === currentIndex);
    } else if (nextIndex >= queue.length) {
      if (repeatMode === 'all') {
        nextIndex = 0;
      } else {
        set({ isPlaying: false });
        return;
      }
    }
    const next = queue[nextIndex];
    set((s) => ({
      currentTrack: next,
      currentIndex: nextIndex,
      playTrigger: s.playTrigger + 1,
      isPlaying: true,
      positionMillis: 0,
      durationMillis: next.duration * 1000,
      error: null,
    }));
  },

  previousTrack: () => {
    const { queue, currentIndex, positionMillis } = get();
    if (queue.length === 0) return;
    if (positionMillis > 3000) {
      set((s) => ({ positionMillis: 0, playTrigger: s.playTrigger + 1 }));
      return;
    }
    const prevIndex = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    const prev = queue[prevIndex];
    set((s) => ({
      currentTrack: prev,
      currentIndex: prevIndex,
      playTrigger: s.playTrigger + 1,
      isPlaying: true,
      positionMillis: 0,
      durationMillis: prev.duration * 1000,
      error: null,
    }));
  },

  removeFromQueue: (songId) =>
    set((s) => {
      const nextQueue = s.queue.filter((item) => item.id !== songId);
      const nextIdx = s.currentTrack
        ? nextQueue.findIndex((item) => item.id === s.currentTrack?.id)
        : -1;
      return { queue: nextQueue, currentIndex: nextIdx };
    }),

  toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

  cycleRepeatMode: () =>
    set((s) => ({
      repeatMode: s.repeatMode === 'off' ? 'all' : s.repeatMode === 'all' ? 'one' : 'off',
    })),
}));
