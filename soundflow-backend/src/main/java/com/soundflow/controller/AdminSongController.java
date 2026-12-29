package com.soundflow.controller;

import com.soundflow.dto.BulkUploadResponse;
import com.soundflow.dto.ExtractedMetadataResponse;
import com.soundflow.dto.SongDto;
import com.soundflow.dto.UpdateSongRequest;
import com.soundflow.service.AdminSongService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/songs")
@Tag(name = "Admin Songs", description = "Admin endpoints for MP3 metadata extraction, upload, and catalogue management")
public class AdminSongController {

    private final AdminSongService adminSongService;

    public AdminSongController(AdminSongService adminSongService) {
        this.adminSongService = adminSongService;
    }

    @PostMapping(value = "/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Extract ID3 metadata and embedded artwork from an MP3 file")
    public ResponseEntity<ExtractedMetadataResponse> extract(@RequestPart("file") MultipartFile file) {
        return ResponseEntity.ok(adminSongService.extractMetadata(file));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload an MP3 song with optional metadata overrides and custom artwork")
    public ResponseEntity<SongDto> upload(
            @RequestPart("file") MultipartFile file,
            @RequestPart(value = "artwork", required = false) MultipartFile artwork,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "artist", required = false) String artist,
            @RequestParam(value = "album", required = false) String album,
            @RequestParam(value = "genre", required = false) String genre,
            @RequestParam(value = "language", required = false) String language,
            @RequestParam(value = "releaseYear", required = false) Integer releaseYear
    ) {
        SongDto created = adminSongService.uploadSong(file, artwork, title, artist, album, genre, language, releaseYear);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping(value = "/bulk-upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Bulk upload multiple MP3 files with automatic ID3 extraction")
    public ResponseEntity<BulkUploadResponse> bulkUpload(@RequestPart("files") List<MultipartFile> files) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminSongService.bulkUpload(files));
    }

    @GetMapping
    @Operation(summary = "List uploaded songs with pagination and search")
    public ResponseEntity<Page<SongDto>> list(
            @RequestParam(value = "q", required = false) String query,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(adminSongService.listSongs(query, pageable));
    }

    @PatchMapping(value = "/{id}", consumes = MediaType.APPLICATION_JSON_VALUE)
    @Operation(summary = "Update song metadata")
    public ResponseEntity<SongDto> updateJson(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateSongRequest request
    ) {
        return ResponseEntity.ok(adminSongService.updateSong(id, request, null));
    }

    @PatchMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Update song metadata and/or replace cover artwork")
    public ResponseEntity<SongDto> updateMultipart(
            @PathVariable UUID id,
            @RequestPart(value = "artwork", required = false) MultipartFile artwork,
            @RequestParam(value = "title", required = false) String title,
            @RequestParam(value = "artistName", required = false) String artistName,
            @RequestParam(value = "albumTitle", required = false) String albumTitle,
            @RequestParam(value = "genre", required = false) String genre,
            @RequestParam(value = "language", required = false) String language,
            @RequestParam(value = "releaseYear", required = false) Integer releaseYear
    ) {
        UpdateSongRequest req = new UpdateSongRequest(title, artistName, albumTitle, genre, language, releaseYear);
        return ResponseEntity.ok(adminSongService.updateSong(id, req, artwork));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a song and clean up stored audio and artwork")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        adminSongService.deleteSong(id);
        return ResponseEntity.noContent().build();
    }
}
