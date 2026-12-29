package com.soundflow.dto;

public record ExtractedMetadataResponse(
        String title,
        String artist,
        String album,
        String genre,
        Integer releaseYear,
        int duration,
        Integer bitrate,
        long fileSize,
        String mimeType,
        String fileHash,
        boolean duplicate,
        String artworkDataUrl
) {}
