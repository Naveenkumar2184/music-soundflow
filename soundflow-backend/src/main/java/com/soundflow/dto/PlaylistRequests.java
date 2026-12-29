package com.soundflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public final class PlaylistRequests {

    private PlaylistRequests() {}

    public record Create(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 2000) String description,
            Boolean isPublic
    ) {}

    public record Update(
            @Size(min = 1, max = 200) String name,
            @Size(max = 2000) String description,
            Boolean isPublic
    ) {}

    public record AddSong(
            @NotNull UUID songId
    ) {}

    public record ReorderSongs(
            @NotEmpty List<UUID> songIds
    ) {}
}
