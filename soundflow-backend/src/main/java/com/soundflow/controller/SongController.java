package com.soundflow.controller;

import com.soundflow.dto.SongDto;
import com.soundflow.entity.Song;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.SongRepository;
import com.soundflow.service.CatalogueService;
import com.soundflow.service.storage.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/songs")
@Tag(name = "Songs", description = "Song catalogue, search, and HTTP Range audio streaming")
public class SongController {

    private static final long CHUNK_SIZE = 1024L * 1024L; // 1 MB default range chunk

    private final CatalogueService catalogueService;
    private final SongRepository songRepository;
    private final StorageService storageService;

    public SongController(
            CatalogueService catalogueService,
            SongRepository songRepository,
            StorageService storageService
    ) {
        this.catalogueService = catalogueService;
        this.songRepository = songRepository;
        this.storageService = storageService;
    }

    @GetMapping
    @Operation(summary = "List songs with pagination")
    public ResponseEntity<Page<SongDto>> listSongs(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(catalogueService.listSongs(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get song details by ID")
    public ResponseEntity<SongDto> getSong(@PathVariable UUID id) {
        return ResponseEntity.ok(catalogueService.getSong(id));
    }

    @GetMapping("/search")
    @Operation(summary = "Search songs by title, artist, album, or genre")
    public ResponseEntity<Page<SongDto>> searchSongs(
            @RequestParam(value = "q", required = false) String query,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(catalogueService.searchSongs(query, pageable));
    }

    @GetMapping("/{id}/stream")
    @Operation(summary = "Stream MP3 audio with HTTP Range (206) support or signed R2 redirect")
    public ResponseEntity<?> streamSong(
            @PathVariable UUID id,
            @RequestParam(value = "format", required = false) String format,
            @RequestHeader(value = HttpHeaders.RANGE, required = false) String rangeHeader
    ) throws IOException {
        Song song = songRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + id));

        String storageKey = song.getAudioStorageKey();
        String signedUrl = storageService.generateSignedUrl(storageKey, Duration.ofMinutes(15));
        if (signedUrl != null) {
            if ("json".equalsIgnoreCase(format)) {
                return ResponseEntity.ok(Map.of("url", signedUrl));
            }
            return ResponseEntity.status(HttpStatus.FOUND)
                    .location(URI.create(signedUrl))
                    .build();
        }
        if ("json".equalsIgnoreCase(format)) {
            return ResponseEntity.ok(Map.of("url", "/api/songs/" + id + "/stream"));
        }

        Path localPath = storageService.resolveLocalPath(storageKey);
        MediaType mediaType = MediaType.parseMediaType(
                song.getMimeType() != null ? song.getMimeType() : "audio/mpeg"
        );

        if (localPath == null || !Files.exists(localPath)) {
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(new InputStreamResource(storageService.openStream(storageKey)));
        }

        Resource resource = new FileSystemResource(localPath);
        long contentLength = resource.contentLength();

        if (rangeHeader == null || rangeHeader.isBlank()) {
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(contentLength)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(resource);
        }

        List<HttpRange> ranges;
        try {
            ranges = HttpRange.parseRanges(rangeHeader);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    .header(HttpHeaders.CONTENT_RANGE, "bytes */" + contentLength)
                    .build();
        }

        if (ranges.isEmpty()) {
            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .contentLength(contentLength)
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .body(resource);
        }

        HttpRange range = ranges.get(0);
        long start = range.getRangeStart(contentLength);
        long requestedEnd = range.getRangeEnd(contentLength);
        if (start >= contentLength || start > requestedEnd) {
            return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    .header(HttpHeaders.CONTENT_RANGE, "bytes */" + contentLength)
                    .build();
        }

        long rangeLength = Math.min(CHUNK_SIZE, requestedEnd - start + 1);
        long end = start + rangeLength - 1;

        RandomAccessFile raf = new RandomAccessFile(localPath.toFile(), "r");
        raf.seek(start);
        InputStream boundedStream = new InputStream() {
            private long remaining = rangeLength;

            @Override
            public int read() throws IOException {
                if (remaining <= 0) return -1;
                int b = raf.read();
                if (b != -1) remaining--;
                return b;
            }

            @Override
            public int read(byte[] b, int off, int len) throws IOException {
                if (remaining <= 0) return -1;
                int toRead = (int) Math.min(len, remaining);
                int read = raf.read(b, off, toRead);
                if (read > 0) remaining -= read;
                return read;
            }

            @Override
            public void close() throws IOException {
                raf.close();
            }
        };

        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                .contentType(mediaType)
                .contentLength(rangeLength)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + contentLength)
                .body(new InputStreamResource(boundedStream));
    }
}
