package com.soundflow.service.storage;

import com.soundflow.exception.ApiException;
import com.soundflow.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;

@Service
@ConditionalOnProperty(name = "soundflow.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    private static final Logger log = LoggerFactory.getLogger(LocalStorageService.class);

    private final Path rootDir;

    public LocalStorageService(@Value("${soundflow.storage.local-dir:./storage}") String localDir) {
        this.rootDir = Paths.get(localDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    void init() throws IOException {
        Files.createDirectories(rootDir);
        log.info("Initialized LocalStorageService at {}", rootDir);
    }

    @Override
    public String uploadBytes(String key, byte[] content, String contentType) {
        Path target = resolveSafe(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, content);
            return key;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store file locally");
        }
    }

    @Override
    public void deleteObject(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafe(key));
        } catch (IOException ex) {
            log.warn("Failed to delete local object {}: {}", key, ex.getMessage());
        }
    }

    @Override
    public String generateSignedUrl(String key, Duration ttl) {
        return null;
    }

    @Override
    public InputStream openStream(String key) {
        Path target = resolveSafe(key);
        if (!Files.exists(target)) {
            throw new ResourceNotFoundException("Stored media object not found");
        }
        try {
            return Files.newInputStream(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read stored media object");
        }
    }

    @Override
    public Path resolveLocalPath(String key) {
        return resolveSafe(key);
    }

    private Path resolveSafe(String key) {
        Path resolved = rootDir.resolve(key).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage key path");
        }
        return resolved;
    }
}
