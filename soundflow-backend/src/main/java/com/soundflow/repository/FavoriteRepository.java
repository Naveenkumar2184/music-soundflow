package com.soundflow.repository;

import com.soundflow.entity.Favorite;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface FavoriteRepository extends JpaRepository<Favorite, UUID> {
    boolean existsByUserIdAndSongId(UUID userId, UUID songId);
    Optional<Favorite> findByUserIdAndSongId(UUID userId, UUID songId);
    void deleteByUserIdAndSongId(UUID userId, UUID songId);
    Page<Favorite> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);
}
