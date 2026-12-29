package com.soundflow.controller;

import com.soundflow.dto.SongDto;
import com.soundflow.service.LibraryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@Tag(name = "Library & Favorites", description = "Like/unlike songs, liked songs list, and listening history")
public class LibraryController {

    private final LibraryService libraryService;

    public LibraryController(LibraryService libraryService) {
        this.libraryService = libraryService;
    }

    @PostMapping("/api/songs/{id}/like")
    @Operation(summary = "Like a song")
    public ResponseEntity<Void> likeSong(@PathVariable UUID id) {
        libraryService.likeSong(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/songs/{id}/like")
    @Operation(summary = "Unlike a song")
    public ResponseEntity<Void> unlikeSong(@PathVariable UUID id) {
        libraryService.unlikeSong(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/users/me/liked-songs")
    @Operation(summary = "Get current user's liked songs")
    public ResponseEntity<Page<SongDto>> getLikedSongs(@PageableDefault(size = 50) Pageable pageable) {
        return ResponseEntity.ok(libraryService.getLikedSongs(pageable));
    }

    @PostMapping("/api/songs/{id}/play")
    @Operation(summary = "Record a song play in listening history")
    public ResponseEntity<Void> recordPlay(@PathVariable UUID id) {
        libraryService.recordPlay(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/users/me/recently-played")
    @Operation(summary = "Get current user's recently played songs")
    public ResponseEntity<Page<SongDto>> getRecentlyPlayed(@PageableDefault(size = 30) Pageable pageable) {
        return ResponseEntity.ok(libraryService.getRecentlyPlayed(pageable));
    }
}
