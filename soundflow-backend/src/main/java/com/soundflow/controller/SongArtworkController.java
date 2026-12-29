package com.soundflow.controller;

import com.soundflow.entity.Song;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.SongRepository;
import com.soundflow.service.storage.StorageService;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/songs")
public class SongArtworkController {

    private final SongRepository songRepository;
    private final StorageService storageService;

    public SongArtworkController(SongRepository songRepository, StorageService storageService) {
        this.songRepository = songRepository;
        this.storageService = storageService;
    }

    @GetMapping("/{id}/artwork")
    public ResponseEntity<?> getArtwork(@PathVariable UUID id) {
        Song song = songRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + id));
        String key = song.getArtworkStorageKey();
        if (key == null || key.isBlank()) {
            throw new ResourceNotFoundException("Artwork not found for song: " + id);
        }

        String signedUrl = storageService.generateSignedUrl(key, Duration.ofMinutes(15));
        if (signedUrl != null) {
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(signedUrl))
                    .build();
        }

        MediaType mediaType = key.endsWith(".png") ? MediaType.IMAGE_PNG
                : key.endsWith(".webp") ? MediaType.parseMediaType("image/webp")
                : MediaType.IMAGE_JPEG;

        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(new InputStreamResource(storageService.openStream(key)));
    }
}
