package com.soundflow.service.storage;

import java.io.InputStream;
import java.nio.file.Path;
import java.time.Duration;

public interface StorageService {

    /**
     * Uploads bytes to object storage under the specified key.
     */
    String uploadBytes(String key, byte[] content, String contentType);

    /**
     * Deletes an object from storage if it exists.
     */
    void deleteObject(String key);

    /**
     * Returns a short-lived signed URL for direct client access, or null if local storage is used.
     */
    String generateSignedUrl(String key, Duration ttl);

    /**
     * Opens an InputStream for local/fallback streaming.
     */
    InputStream openStream(String key);

    /**
     * Resolves local file path when backed by local disk; returns null for remote object storage.
     */
    default Path resolveLocalPath(String key) {
        return null;
    }
}
