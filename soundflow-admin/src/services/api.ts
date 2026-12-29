const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8080';

const ADMIN_TOKEN_KEY = 'soundflow_admin_token';

export function getAdminToken(): string | null {
  return window.localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
  else window.localStorage.removeItem(ADMIN_TOKEN_KEY);
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getAdminToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export interface HealthResponse {
  status: string;
  service: string;
  timestamp: string;
}

export interface ExtractedMetadata {
  title: string;
  artist: string;
  album: string | null;
  genre: string | null;
  releaseYear: number | null;
  duration: number;
  bitrate: number | null;
  fileSize: number;
  mimeType: string;
  fileHash: string;
  duplicate: boolean;
  artworkDataUrl: string | null;
}

export interface SongItem {
  id: string;
  title: string;
  artistId: string | null;
  artistName: string;
  albumId: string | null;
  albumTitle: string | null;
  duration: number;
  genre: string | null;
  language: string;
  releaseYear: number | null;
  artworkUrl: string | null;
  fileSize: number;
  bitrate: number | null;
  mimeType: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export function resolveMediaUrl(path: string | null): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path}`;
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { message?: string };
    return data.message || `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/api/health`);
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<HealthResponse>;
}

export async function loginAdminPasscode(passcode: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/auth/admin-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  if (!response.ok) throw new Error(await parseError(response));
  const data = (await response.json()) as { accessToken: string };
  setAdminToken(data.accessToken);
  return data.accessToken;
}

export async function extractMp3Metadata(file: File): Promise<ExtractedMetadata> {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(`${API_BASE_URL}/api/admin/songs/extract`, {
    method: 'POST',
    headers: authHeaders(),
    body: form,
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<ExtractedMetadata>;
}

export interface UploadSongPayload {
  file: File;
  artwork?: File | null;
  title: string;
  artist: string;
  album: string;
  genre: string;
  language: string;
  releaseYear: string;
}

export async function uploadSong(payload: UploadSongPayload): Promise<SongItem> {
  const form = new FormData();
  form.append('file', payload.file);
  if (payload.artwork) form.append('artwork', payload.artwork);
  if (payload.title.trim()) form.append('title', payload.title.trim());
  if (payload.artist.trim()) form.append('artist', payload.artist.trim());
  if (payload.album.trim()) form.append('album', payload.album.trim());
  if (payload.genre.trim()) form.append('genre', payload.genre.trim());
  if (payload.language.trim()) form.append('language', payload.language.trim());
  if (payload.releaseYear.trim()) form.append('releaseYear', payload.releaseYear.trim());

  const response = await fetch(`${API_BASE_URL}/api/admin/songs/upload`, {
    method: 'POST',
    headers: authHeaders(),
    body: form,
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<SongItem>;
}

export async function fetchAdminSongs(query = '', page = 0, size = 20): Promise<PageResponse<SongItem>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (query.trim()) params.set('q', query.trim());
  const response = await fetch(`${API_BASE_URL}/api/admin/songs?${params.toString()}`, {
    headers: authHeaders(),
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<PageResponse<SongItem>>;
}

export async function updateAdminSong(
  id: string,
  payload: {
    title: string;
    artistName: string;
    albumTitle: string;
    genre: string;
    language: string;
    releaseYear: number | null;
    artwork?: File | null;
  }
): Promise<SongItem> {
  if (payload.artwork) {
    const form = new FormData();
    form.append('artwork', payload.artwork);
    if (payload.title.trim()) form.append('title', payload.title.trim());
    if (payload.artistName.trim()) form.append('artistName', payload.artistName.trim());
    form.append('albumTitle', payload.albumTitle.trim());
    form.append('genre', payload.genre.trim());
    if (payload.language.trim()) form.append('language', payload.language.trim());
    if (payload.releaseYear !== null) form.append('releaseYear', String(payload.releaseYear));

    const response = await fetch(`${API_BASE_URL}/api/admin/songs/${id}`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: form,
    });
    if (!response.ok) throw new Error(await parseError(response));
    return response.json() as Promise<SongItem>;
  }

  const response = await fetch(`${API_BASE_URL}/api/admin/songs/${id}`, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      title: payload.title,
      artistName: payload.artistName,
      albumTitle: payload.albumTitle,
      genre: payload.genre,
      language: payload.language,
      releaseYear: payload.releaseYear,
    }),
  });
  if (!response.ok) throw new Error(await parseError(response));
  return response.json() as Promise<SongItem>;
}

export async function deleteAdminSong(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/admin/songs/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!response.ok) throw new Error(await parseError(response));
}
