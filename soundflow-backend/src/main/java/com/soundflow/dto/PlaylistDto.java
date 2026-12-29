package com.soundflow.dto;

import com.soundflow.entity.Playlist;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PlaylistDto(
        UUID id,
        String name,
        String description,
        String coverUrl,
        boolean isPublic,
        int songCount,
        Instant createdAt,
        Instant updatedAt
) {
    public static PlaylistDto from(Playlist playlist, int songCount) {
        return new PlaylistDto(
                playlist.getId(),
                playlist.getName(),
                playlist.getDescription(),
                playlist.getCoverUrl(),
                playlist.isPublic(),
                songCount,
                playlist.getCreatedAt(),
                playlist.getUpdatedAt()
        );
    }

    public record Detail(
            UUID id,
            String name,
            String description,
            String coverUrl,
            boolean isPublic,
            Instant createdAt,
            Instant updatedAt,
            List<SongDto> songs
    ) {}
}
