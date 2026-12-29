package com.soundflow.service;

import com.soundflow.dto.PlaylistDto;
import com.soundflow.dto.PlaylistRequests;
import com.soundflow.dto.SongDto;
import com.soundflow.entity.Playlist;
import com.soundflow.entity.PlaylistSong;
import com.soundflow.entity.Song;
import com.soundflow.entity.User;
import com.soundflow.exception.ApiException;
import com.soundflow.exception.DuplicateResourceException;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.PlaylistRepository;
import com.soundflow.repository.PlaylistSongRepository;
import com.soundflow.repository.SongRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PlaylistService {

    private final PlaylistRepository playlistRepository;
    private final PlaylistSongRepository playlistSongRepository;
    private final SongRepository songRepository;
    private final CurrentUserService currentUserService;

    public PlaylistService(
            PlaylistRepository playlistRepository,
            PlaylistSongRepository playlistSongRepository,
            SongRepository songRepository,
            CurrentUserService currentUserService
    ) {
        this.playlistRepository = playlistRepository;
        this.playlistSongRepository = playlistSongRepository;
        this.songRepository = songRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public PlaylistDto createPlaylist(PlaylistRequests.Create req) {
        User user = currentUserService.getCurrentUser();
        Playlist playlist = new Playlist();
        playlist.setUser(user);
        playlist.setName(req.name().trim());
        playlist.setDescription(req.description() != null ? req.description().trim() : null);
        playlist.setPublic(Boolean.TRUE.equals(req.isPublic()));
        Playlist saved = playlistRepository.save(playlist);
        return PlaylistDto.from(saved, 0);
    }

    @Transactional(readOnly = true)
    public Page<PlaylistDto> listMyPlaylists(Pageable pageable) {
        User user = currentUserService.getCurrentUser();
        return playlistRepository.findByUserIdOrderByUpdatedAtDesc(user.getId(), pageable)
                .map(p -> PlaylistDto.from(p, playlistSongRepository.countByPlaylistId(p.getId())));
    }

    @Transactional(readOnly = true)
    public PlaylistDto.Detail getPlaylist(UUID playlistId) {
        Playlist playlist = requireOwnedOrPublic(playlistId);
        List<SongDto> songs = playlistSongRepository.findByPlaylistIdOrderByPositionAsc(playlistId)
                .stream()
                .map(ps -> SongDto.from(ps.getSong()))
                .toList();

        return new PlaylistDto.Detail(
                playlist.getId(),
                playlist.getName(),
                playlist.getDescription(),
                playlist.getCoverUrl(),
                playlist.isPublic(),
                playlist.getCreatedAt(),
                playlist.getUpdatedAt(),
                songs
        );
    }

    @Transactional
    public PlaylistDto updatePlaylist(UUID playlistId, PlaylistRequests.Update req) {
        Playlist playlist = requireOwned(playlistId);
        if (req.name() != null && !req.name().isBlank()) {
            playlist.setName(req.name().trim());
        }
        if (req.description() != null) {
            playlist.setDescription(req.description().trim());
        }
        if (req.isPublic() != null) {
            playlist.setPublic(req.isPublic());
        }
        Playlist saved = playlistRepository.save(playlist);
        return PlaylistDto.from(saved, playlistSongRepository.countByPlaylistId(playlistId));
    }

    @Transactional
    public void deletePlaylist(UUID playlistId) {
        Playlist playlist = requireOwned(playlistId);
        playlistRepository.delete(playlist);
    }

    @Transactional
    public PlaylistDto.Detail addSong(UUID playlistId, UUID songId) {
        Playlist playlist = requireOwned(playlistId);
        if (playlistSongRepository.existsByPlaylistIdAndSongId(playlistId, songId)) {
            throw new DuplicateResourceException("Song is already in this playlist");
        }
        Song song = songRepository.findById(songId)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + songId));

        int nextPos = playlistSongRepository.countByPlaylistId(playlistId) + 1;
        PlaylistSong ps = new PlaylistSong();
        ps.setPlaylist(playlist);
        ps.setSong(song);
        ps.setPosition(nextPos);
        playlistSongRepository.save(ps);

        return getPlaylist(playlistId);
    }

    @Transactional
    public PlaylistDto.Detail removeSong(UUID playlistId, UUID songId) {
        requireOwned(playlistId);
        playlistSongRepository.deleteByPlaylistIdAndSongId(playlistId, songId);

        List<PlaylistSong> remaining = playlistSongRepository.findByPlaylistIdOrderByPositionAsc(playlistId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i + 1);
        }
        playlistSongRepository.saveAll(remaining);

        return getPlaylist(playlistId);
    }

    @Transactional
    public PlaylistDto.Detail reorderSongs(UUID playlistId, List<UUID> orderedSongIds) {
        requireOwned(playlistId);
        List<PlaylistSong> existing = playlistSongRepository.findByPlaylistIdOrderByPositionAsc(playlistId);
        Map<UUID, PlaylistSong> bySongId = existing.stream()
                .collect(Collectors.toMap(ps -> ps.getSong().getId(), Function.identity()));

        if (orderedSongIds.size() != existing.size() || !bySongId.keySet().containsAll(orderedSongIds)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ordered songIds must match existing playlist tracks");
        }

        for (int i = 0; i < orderedSongIds.size(); i++) {
            bySongId.get(orderedSongIds.get(i)).setPosition(i + 1);
        }
        playlistSongRepository.saveAll(existing);

        return getPlaylist(playlistId);
    }

    private Playlist requireOwned(UUID playlistId) {
        User user = currentUserService.getCurrentUser();
        return playlistRepository.findByIdAndUserId(playlistId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Playlist not found: " + playlistId));
    }

    private Playlist requireOwnedOrPublic(UUID playlistId) {
        User user = currentUserService.getCurrentUser();
        Playlist playlist = playlistRepository.findById(playlistId)
                .orElseThrow(() -> new ResourceNotFoundException("Playlist not found: " + playlistId));
        if (!playlist.isPublic() && !playlist.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Playlist not found: " + playlistId);
        }
        return playlist;
    }
}
