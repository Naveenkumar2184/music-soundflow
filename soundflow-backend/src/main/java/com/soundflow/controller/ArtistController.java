package com.soundflow.controller;

import com.soundflow.dto.ArtistDto;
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
@RequestMapping("/api/artists")
@Tag(name = "Artists", description = "Artist discovery endpoints")
public class ArtistController {

    private final CatalogueService catalogueService;

    public ArtistController(CatalogueService catalogueService) {
        this.catalogueService = catalogueService;
    }

    @GetMapping
    @Operation(summary = "List artists with pagination and optional search")
    public ResponseEntity<Page<ArtistDto>> listArtists(
            @RequestParam(value = "q", required = false) String query,
            @PageableDefault(size = 20, sort = "name", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return ResponseEntity.ok(catalogueService.listArtists(query, pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get artist details with albums and songs")
    public ResponseEntity<ArtistDto.Detail> getArtist(@PathVariable UUID id) {
        return ResponseEntity.ok(catalogueService.getArtist(id));
    }
}
