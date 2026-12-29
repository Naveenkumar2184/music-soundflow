package com.soundflow.repository;

import com.soundflow.entity.PlaylistSong;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlaylistSongRepository extends JpaRepository<PlaylistSong, UUID> {
    List<PlaylistSong> findByPlaylistIdOrderByPositionAsc(UUID playlistId);
    Optional<PlaylistSong> findByPlaylistIdAndSongId(UUID playlistId, UUID songId);
    boolean existsByPlaylistIdAndSongId(UUID playlistId, UUID songId);
    void deleteByPlaylistIdAndSongId(UUID playlistId, UUID songId);
    int countByPlaylistId(UUID playlistId);
}
