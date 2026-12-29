package com.soundflow.controller;

import com.soundflow.dto.AlbumDto;
import com.soundflow.service.CatalogueService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/albums")
@Tag(name = "Albums", description = "Album discovery endpoints")
public class AlbumController {

    private final CatalogueService catalogueService;

    public AlbumController(CatalogueService catalogueService) {
        this.catalogueService = catalogueService;
    }

    @GetMapping
    @Operation(summary = "List albums with pagination and optional search")
    public ResponseEntity<Page<AlbumDto>> listAlbums(
            @RequestParam(value = "q", required = false) String query,
            @PageableDefault(size = 20, sort = "title", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(catalogueService.listAlbums(query, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get album details with tracklist")
    public ResponseEntity<AlbumDto.Detail> getAlbum(@PathVariable UUID id) {
        return ResponseEntity.ok(catalogueService.getAlbum(id));
    }
}
