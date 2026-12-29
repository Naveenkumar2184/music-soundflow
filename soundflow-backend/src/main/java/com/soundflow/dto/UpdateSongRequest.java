package com.soundflow.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record UpdateSongRequest(
        @Size(min = 1, max = 255) String title,
        @Size(min = 1, max = 200) String artistName,
        @Size(max = 255) String albumTitle,
        @Size(max = 100) String genre,
        @Size(max = 60) String language,
        @Min(1900) @Max(2100) Integer releaseYear
) {}
