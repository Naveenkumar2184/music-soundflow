package com.soundflow.service.metadata;

public record ExtractedMp3Metadata(
        String title,
        String artist,
        String album,
        String genre,
        Integer releaseYear,
        int durationSeconds,
        Integer bitrateKbps,
        long fileSizeBytes,
        String mimeType,
        String fileHash,
        byte[] artworkBytes,
        String artworkMimeType
) {}
