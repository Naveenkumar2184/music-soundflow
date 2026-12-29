import { create } from 'zustand';
import { Playlist, Song } from '@/types/music';
import {
  addSongToPlaylist,
  createPlaylist,
  deletePlaylist,
  fetchLikedSongs,
  fetchPlaylists,
  fetchRecentlyPlayed,
  likeSong,
  unlikeSong,
} from '@/services/api';
import { useAuthStore } from '@/store/useAuthStore';

interface LibraryState {
  likedSongs: Song[];
  likedIds: Record<string, boolean>;
  playlists: Playlist[];
  recentlyPlayed: Song[];
  loading: boolean;

  refreshLibrary: () => Promise<void>;
  toggleLike: (song: Song) => Promise<void>;
  createNewPlaylist: (name: string, description?: string) => Promise<Playlist>;
  addToPlaylist: (playlistId: string, songId: string) => Promise<void>;
  removePlaylist: (playlistId: string) => Promise<void>;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  likedSongs: [],
  likedIds: {},
  playlists: [],
  recentlyPlayed: [],
  loading: false,

  refreshLibrary: async () => {
    if (!useAuthStore.getState().accessToken) {
      return;
    }
    set({ loading: true });
    try {
      const [likedRes, playlistsRes, recentRes] = await Promise.all([
        fetchLikedSongs(0, 100),
        fetchPlaylists(0, 50),
        fetchRecentlyPlayed(0, 20),
      ]);
      const likedIds: Record<string, boolean> = {};
      for (const s of likedRes.content) {
        likedIds[s.id] = true;
      }
      set({
        likedSongs: likedRes.content,
        likedIds,
        playlists: playlistsRes.content,
        recentlyPlayed: recentRes.content,
      });
    } catch {
      // keep existing state if offline/unauthenticated
    } finally {
      set({ loading: false });
    }
  },

  toggleLike: async (song) => {
    const currentlyLiked = Boolean(get().likedIds[song.id]);
    if (currentlyLiked) {
      set((s) => {
        const nextIds = { ...s.likedIds };
        delete nextIds[song.id];
        return {
          likedIds: nextIds,
          likedSongs: s.likedSongs.filter((item) => item.id !== song.id),
        };
      });
    } else {
      set((s) => ({
        likedIds: { ...s.likedIds, [song.id]: true },
        likedSongs: [song, ...s.likedSongs.filter((item) => item.id !== song.id)],
      }));
    }

    if (!useAuthStore.getState().accessToken) {
      return;
    }

    try {
      if (currentlyLiked) {
        await unlikeSong(song.id);
      } else {
        await likeSong(song.id);
      }
    } catch {
      // Keep optimistic local state if offline or token expired
    }
  },

  createNewPlaylist: async (name, description) => {
    const created = await createPlaylist(name, description);
    set((s) => ({ playlists: [created, ...s.playlists] }));
    return created;
  },

  addToPlaylist: async (playlistId, songId) => {
    await addSongToPlaylist(playlistId, songId);
    const playlistsRes = await fetchPlaylists(0, 50);
    set({ playlists: playlistsRes.content });
  },

  removePlaylist: async (playlistId) => {
    await deletePlaylist(playlistId);
    set((s) => ({ playlists: s.playlists.filter((p) => p.id !== playlistId) }));
  },
}));
