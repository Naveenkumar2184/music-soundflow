package com.soundflow.service;

import com.soundflow.dto.SongDto;
import com.soundflow.entity.Favorite;
import com.soundflow.entity.ListeningHistory;
import com.soundflow.entity.Song;
import com.soundflow.entity.User;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.FavoriteRepository;
import com.soundflow.repository.ListeningHistoryRepository;
import com.soundflow.repository.SongRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class LibraryService {

    private final FavoriteRepository favoriteRepository;
    private final ListeningHistoryRepository historyRepository;
    private final SongRepository songRepository;
    private final CurrentUserService currentUserService;

    public LibraryService(
            FavoriteRepository favoriteRepository,
            ListeningHistoryRepository historyRepository,
            SongRepository songRepository,
            CurrentUserService currentUserService
    ) {
        this.favoriteRepository = favoriteRepository;
        this.historyRepository = historyRepository;
        this.songRepository = songRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void likeSong(UUID songId) {
        User user = currentUserService.getCurrentUser();
        Song song = songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + songId));

        if (!favoriteRepository.existsByUserIdAndSongId(user.getId(), songId)) {
            Favorite fav = new Favorite();
            fav.setUser(user);
            fav.setSong(song);
            favoriteRepository.save(fav);
        }
    }

    @Transactional
    public void unlikeSong(UUID songId) {
        User user = currentUserService.getCurrentUser();
        favoriteRepository.deleteByUserIdAndSongId(user.getId(), songId);
    }

    @Transactional(readOnly = true)
    public Page<SongDto> getLikedSongs(Pageable pageable) {
        User user = currentUserService.getCurrentUser();
        return favoriteRepository.findByUserIdOrderByCreatedAtDesc(user.getId(), pageable)
                .map(fav -> SongDto.from(fav.getSong()));
    }

    @Transactional
    public void recordPlay(UUID songId) {
        User user = currentUserService.getCurrentUser();
        Song song = songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + songId));

        ListeningHistory history = new ListeningHistory();
        history.setUser(user);
        history.setSong(song);
        historyRepository.save(history);
    }

    @Transactional(readOnly = true)
    public Page<SongDto> getRecentlyPlayed(Pageable pageable) {
        User user = currentUserService.getCurrentUser();
        return historyRepository.findByUserIdOrderByPlayedAtDesc(user.getId(), pageable)
                .map(h -> SongDto.from(h.getSong()));
    }
}
