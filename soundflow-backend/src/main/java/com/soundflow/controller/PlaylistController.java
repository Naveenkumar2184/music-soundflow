package com.soundflow.controller;

import com.soundflow.dto.PlaylistDto;
import com.soundflow.dto.PlaylistRequests;
import com.soundflow.service.PlaylistService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/playlists")
@Tag(name = "Playlists", description = "Personal playlist CRUD and track ordering")
public class PlaylistController {

    private final PlaylistService playlistService;

    public PlaylistController(PlaylistService playlistService) {
        this.playlistService = playlistService;
    }

    @PostMapping
    @Operation(summary = "Create a new playlist (private by default)")
    public ResponseEntity<PlaylistDto> create(@Valid @RequestBody PlaylistRequests.Create request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(playlistService.createPlaylist(request));
    }

    @GetMapping
    @Operation(summary = "List current user's playlists")
    public ResponseEntity<Page<PlaylistDto>> list(@PageableDefault(size = 30) Pageable pageable) {
        return ResponseEntity.ok(playlistService.listMyPlaylists(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get playlist details with ordered tracks")
    public ResponseEntity<PlaylistDto.Detail> get(@PathVariable UUID id) {
        return ResponseEntity.ok(playlistService.getPlaylist(id));
    }

    @PatchMapping("/{id}")
    @Operation(summary = "Rename or update playlist description/visibility")
    public ResponseEntity<PlaylistDto> update(
            @PathVariable UUID id,
            @Valid @RequestBody PlaylistRequests.Update request
    ) {
        return ResponseEntity.ok(playlistService.updatePlaylist(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a playlist")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        playlistService.deletePlaylist(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/songs")
    @Operation(summary = "Add a song to a playlist")
    public ResponseEntity<PlaylistDto.Detail> addSong(
            @PathVariable UUID id,
            @Valid @RequestBody PlaylistRequests.AddSong request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(playlistService.addSong(id, request.songId()));
    }

    @DeleteMapping("/{id}/songs/{songId}")
    @Operation(summary = "Remove a song from a playlist")
    public ResponseEntity<PlaylistDto.Detail> removeSong(
            @PathVariable UUID id,
            @PathVariable UUID songId
    ) {
        return ResponseEntity.ok(playlistService.removeSong(id, songId));
    }

    @PatchMapping("/{id}/songs/reorder")
    @Operation(summary = "Reorder songs in a playlist")
    public ResponseEntity<PlaylistDto.Detail> reorderSongs(
            @PathVariable UUID id,
            @Valid @RequestBody PlaylistRequests.ReorderSongs request
    ) {
        return ResponseEntity.ok(playlistService.reorderSongs(id, request.songIds()));
    }
}
