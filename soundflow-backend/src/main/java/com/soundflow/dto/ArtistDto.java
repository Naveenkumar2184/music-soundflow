package com.soundflow.dto;

import com.soundflow.entity.Artist;

import java.util.List;
import java.util.UUID;

public record ArtistDto(
        UUID id,
        String name,
        String imageUrl,
        String bio
) {
    public static ArtistDto from(Artist artist) {
        return new ArtistDto(artist.getId(), artist.getName(), artist.getImageUrl(), artist.getBio());
    }

    public record Detail(
            UUID id,
            String name,
            String imageUrl,
            String bio,
            List<AlbumDto> albums,
            List<SongDto> songs
    ) {}
}
