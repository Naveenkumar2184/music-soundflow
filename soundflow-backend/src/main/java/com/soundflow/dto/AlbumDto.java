package com.soundflow.dto;

import com.soundflow.entity.Album;

import java.util.List;
import java.util.UUID;

public record AlbumDto(
        UUID id,
        String title,
        UUID artistId,
        String artistName,
        String coverUrl,
        Integer releaseYear
) {
    public static AlbumDto from(Album album) {
        return new AlbumDto(
                album.getId(),
                album.getTitle(),
                album.getArtist() != null ? album.getArtist().getId() : null,
                album.getArtist() != null ? album.getArtist().getName() : null,
                album.getCoverUrl(),
                album.getReleaseYear()
        );
    }

    public record Detail(
            UUID id,
            String title,
            UUID artistId,
            String artistName,
            String coverUrl,
            Integer releaseYear,
            List<SongDto> songs
    ) {}
}
