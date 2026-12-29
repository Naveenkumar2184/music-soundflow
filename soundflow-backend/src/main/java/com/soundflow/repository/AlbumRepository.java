package com.soundflow.repository;

import com.soundflow.entity.Album;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AlbumRepository extends JpaRepository<Album, UUID> {
    Optional<Album> findByTitleIgnoreCaseAndArtistId(String title, UUID artistId);
    List<Album> findByArtistId(UUID artistId);
    Page<Album> findByTitleContainingIgnoreCase(String title, Pageable pageable);
}
