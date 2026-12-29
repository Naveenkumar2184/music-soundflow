package com.soundflow.repository;

import com.soundflow.entity.Playlist;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface PlaylistRepository extends JpaRepository<Playlist, UUID> {
    Page<Playlist> findByUserIdOrderByUpdatedAtDesc(UUID userId, Pageable pageable);
    Optional<Playlist> findByIdAndUserId(UUID id, UUID userId);
    Page<Playlist> findByIsPublicTrueOrderByUpdatedAtDesc(Pageable pageable);
}
