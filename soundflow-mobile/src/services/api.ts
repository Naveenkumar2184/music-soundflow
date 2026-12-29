import { Platform } from 'react-native';
import {
  Album,
  AlbumDetail,
  Artist,
  ArtistDetail,
  PageResponse,
  Playlist,
  PlaylistDetail,
  Song,
} from '@/types/music';

function getDefaultApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_BASE_URL) {
    return process.env.EXPO_PUBLIC_API_BASE_URL;
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
}

export const API_BASE_URL = getDefaultApiBaseUrl().replace(/\/$/, '');

let authTokenProvider: (() => string | null) | null = null;

export function registerAuthTokenProvider(provider: () => string | null) {
  authTokenProvider = provider;
}

export function resolveMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path}`;
}

export function getSongStreamUrl(songId: string): string {
  return `${API_BASE_URL}/api/songs/${songId}/stream`;
}

export async function resolveDirectStreamUrl(songId: string): Promise<string> {
  try {
    const res = await apiFetch<{ url: string }>(`/api/songs/${songId}/stream?format=json`);
    if (res?.url) {
      return res.url.startsWith('http') ? res.url : `${API_BASE_URL}${res.url}`;
    }
  } catch {
    // Fallback to stream endpoint directly
  }
  return getSongStreamUrl(songId);
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = authTokenProvider?.();
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (init?.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { message?: string };
      if (data.message) message = data.message;
    } catch {
      // ignore non-JSON errors
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export function fetchSongs(page = 0, size = 20): Promise<PageResponse<Song>> {
  return apiFetch<PageResponse<Song>>(`/api/songs?page=${page}&size=${size}`);
}

export function searchSongs(query: string, page = 0, size = 20): Promise<PageResponse<Song>> {
  const params = new URLSearchParams({ q: query, page: String(page), size: String(size) });
  return apiFetch<PageResponse<Song>>(`/api/songs/search?${params.toString()}`);
}

export function fetchArtists(query = '', page = 0, size = 20): Promise<PageResponse<Artist>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set('q', query.trim());
  return apiFetch<PageResponse<Artist>>(`/api/artists?${params.toString()}`);
}

export function fetchArtistDetail(id: string): Promise<ArtistDetail> {
  return apiFetch<ArtistDetail>(`/api/artists/${id}`);
}

export function fetchAlbums(query = '', page = 0, size = 20): Promise<PageResponse<Album>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set('q', query.trim());
  return apiFetch<PageResponse<Album>>(`/api/albums?${params.toString()}`);
}

export function fetchAlbumDetail(id: string): Promise<AlbumDetail> {
  return apiFetch<AlbumDetail>(`/api/albums/${id}`);
}

export function likeSong(songId: string): Promise<void> {
  return apiFetch<void>(`/api/songs/${songId}/like`, { method: 'POST' });
}

export function unlikeSong(songId: string): Promise<void> {
  return apiFetch<void>(`/api/songs/${songId}/like`, { method: 'DELETE' });
}

export function fetchLikedSongs(page = 0, size = 100): Promise<PageResponse<Song>> {
  return apiFetch<PageResponse<Song>>(`/api/users/me/liked-songs?page=${page}&size=${size}`);
}

export function recordSongPlay(songId: string): Promise<void> {
  return apiFetch<void>(`/api/songs/${songId}/play`, { method: 'POST' });
}

export function fetchRecentlyPlayed(page = 0, size = 20): Promise<PageResponse<Song>> {
  return apiFetch<PageResponse<Song>>(`/api/users/me/recently-played?page=${page}&size=${size}`);
}

export function fetchPlaylists(page = 0, size = 50): Promise<PageResponse<Playlist>> {
  return apiFetch<PageResponse<Playlist>>(`/api/playlists?page=${page}&size=${size}`);
}

export function createPlaylist(name: string, description?: string): Promise<Playlist> {
  return apiFetch<Playlist>('/api/playlists', {
    method: 'POST',
    body: JSON.stringify({ name, description: description || null, isPublic: false }),
  });
}

export function fetchPlaylistDetail(id: string): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${id}`);
}

export function updatePlaylist(
  id: string,
  payload: { name?: string; description?: string }
): Promise<Playlist> {
  return apiFetch<Playlist>(`/api/playlists/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deletePlaylist(id: string): Promise<void> {
  return apiFetch<void>(`/api/playlists/${id}`, { method: 'DELETE' });
}

export function addSongToPlaylist(playlistId: string, songId: string): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${playlistId}/songs`, {
    method: 'POST',
    body: JSON.stringify({ songId }),
  });
}

export function removeSongFromPlaylist(playlistId: string, songId: string): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${playlistId}/songs/${songId}`, {
    method: 'DELETE',
  });
}

export function reorderPlaylistSongs(playlistId: string, songIds: string[]): Promise<PlaylistDetail> {
  return apiFetch<PlaylistDetail>(`/api/playlists/${playlistId}/songs/reorder`, {
    method: 'PATCH',
    body: JSON.stringify({ songIds }),
  });
}
