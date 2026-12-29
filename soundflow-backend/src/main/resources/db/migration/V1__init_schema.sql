CREATE TABLE users (
    id UUID PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    profile_image VARCHAR(512),
    provider VARCHAR(50) NOT NULL DEFAULT 'GOOGLE',
    role VARCHAR(30) NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users (email);

CREATE TABLE artists (
    id UUID PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    image_url VARCHAR(512),
    bio TEXT
);

CREATE INDEX idx_artists_name ON artists (name);

CREATE TABLE albums (
    id UUID PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    artist_id UUID REFERENCES artists (id) ON DELETE SET NULL,
    cover_url VARCHAR(512),
    release_year INTEGER
);

CREATE INDEX idx_albums_artist_id ON albums (artist_id);
CREATE INDEX idx_albums_title ON albums (title);

CREATE TABLE songs (
    id UUID PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    artist_id UUID REFERENCES artists (id) ON DELETE SET NULL,
    album_id UUID REFERENCES albums (id) ON DELETE SET NULL,
    duration INTEGER NOT NULL DEFAULT 0,
    genre VARCHAR(100),
    language VARCHAR(60) NOT NULL DEFAULT 'Tamil',
    release_year INTEGER,
    audio_storage_key VARCHAR(512) NOT NULL UNIQUE,
    artwork_storage_key VARCHAR(512),
    file_size BIGINT NOT NULL,
    bitrate INTEGER,
    mime_type VARCHAR(100) NOT NULL DEFAULT 'audio/mpeg',
    file_hash VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_songs_title ON songs (title);
CREATE INDEX idx_songs_artist_id ON songs (artist_id);
CREATE INDEX idx_songs_album_id ON songs (album_id);
CREATE INDEX idx_songs_genre ON songs (genre);
CREATE INDEX idx_songs_created_at ON songs (created_at DESC);

CREATE TABLE favorites (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_favorites_user_song UNIQUE (user_id, song_id)
);

CREATE INDEX idx_favorites_user_id ON favorites (user_id);
CREATE INDEX idx_favorites_song_id ON favorites (song_id);

CREATE TABLE playlists (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    cover_url VARCHAR(512),
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_playlists_user_id ON playlists (user_id);

CREATE TABLE playlist_songs (
    id UUID PRIMARY KEY,
    playlist_id UUID NOT NULL REFERENCES playlists (id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_playlist_songs_playlist_song UNIQUE (playlist_id, song_id)
);

CREATE INDEX idx_playlist_songs_playlist_pos ON playlist_songs (playlist_id, position);

CREATE TABLE listening_history (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES songs (id) ON DELETE CASCADE,
    played_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_listening_history_user_played ON listening_history (user_id, played_at DESC);
