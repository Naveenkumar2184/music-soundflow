package com.soundflow.repository;

import com.soundflow.entity.ListeningHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ListeningHistoryRepository extends JpaRepository<ListeningHistory, UUID> {
    Page<ListeningHistory> findByUserIdOrderByPlayedAtDesc(UUID userId, Pageable pageable);
}
