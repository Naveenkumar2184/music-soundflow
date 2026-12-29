package com.soundflow.repository;

import com.soundflow.entity.Song;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SongRepository extends JpaRepository<Song, UUID> {
    Optional<Song> findByFileHash(String fileHash);
    boolean existsByFileHash(String fileHash);
    List<Song> findByArtistId(UUID artistId);
    List<Song> findByAlbumId(UUID albumId);

    @Query("""
            SELECT s FROM Song s
            LEFT JOIN s.artist a
            LEFT JOIN s.album al
            WHERE LOWER(s.title) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(COALESCE(a.name, '')) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(COALESCE(al.title, '')) LIKE LOWER(CONCAT('%', :query, '%'))
               OR LOWER(COALESCE(s.genre, '')) LIKE LOWER(CONCAT('%', :query, '%'))
            """)
    Page<Song> search(@Param("query") String query, Pageable pageable);
}
