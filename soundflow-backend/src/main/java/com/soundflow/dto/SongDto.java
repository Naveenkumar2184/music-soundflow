package com.soundflow.dto;

import com.soundflow.entity.Song;

import java.time.Instant;
import java.util.UUID;

public record SongDto(
        UUID id,
        String title,
        UUID artistId,
        String artistName,
        UUID albumId,
        String albumTitle,
        int duration,
        String genre,
        String language,
        Integer releaseYear,
        String artworkUrl,
        long fileSize,
        Integer bitrate,
        String mimeType,
        Instant createdAt
) {
    public static SongDto from(Song song) {
        String artworkUrl = song.getArtworkStorageKey() != null
                ? "/api/songs/" + song.getId() + "/artwork"
                : null;

        return new SongDto(
                song.getId(),
                song.getTitle(),
                song.getArtist() != null ? song.getArtist().getId() : null,
                song.getArtist() != null ? song.getArtist().getName() : "Unknown Artist",
                song.getAlbum() != null ? song.getAlbum().getId() : null,
                song.getAlbum() != null ? song.getAlbum().getTitle() : null,
                song.getDuration() != null ? song.getDuration() : 0,
                song.getGenre(),
                song.getLanguage(),
                song.getReleaseYear(),
                artworkUrl,
                song.getFileSize(),
                song.getBitrate(),
                song.getMimeType(),
                song.getCreatedAt()
        );
    }
}
