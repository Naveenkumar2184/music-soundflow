export interface Song {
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

export interface Artist {
  id: string;
  name: string;
  imageUrl: string | null;
  bio: string | null;
}

export interface ArtistDetail extends Artist {
  albums: Album[];
  songs: Song[];
}

export interface Album {
  id: string;
  title: string;
  artistId: string | null;
  artistName: string | null;
  coverUrl: string | null;
  releaseYear: number | null;
}

export interface AlbumDetail extends Album {
  songs: Song[];
}

export interface Playlist {
  id: string;
  name: string;
  description: string | null;
  coverUrl: string | null;
  isPublic: boolean;
  songCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlaylistDetail extends Playlist {
  songs: Song[];
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
