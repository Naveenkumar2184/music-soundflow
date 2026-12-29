package com.soundflow.dto;

import java.util.List;

public record BulkUploadResponse(
        List<SongDto> uploaded,
        List<FailedUpload> failed
) {
    public record FailedUpload(String filename, String reason) {}
}
