package com.soundflow.service;

import com.soundflow.dto.AlbumDto;
import com.soundflow.dto.ArtistDto;
import com.soundflow.dto.SongDto;
import com.soundflow.entity.Album;
import com.soundflow.entity.Artist;
import com.soundflow.entity.Song;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.AlbumRepository;
import com.soundflow.repository.ArtistRepository;
import com.soundflow.repository.SongRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class CatalogueService {

    private final SongRepository songRepository;
    private final ArtistRepository artistRepository;
    private final AlbumRepository albumRepository;

    public CatalogueService(
            SongRepository songRepository,
            ArtistRepository artistRepository,
            AlbumRepository albumRepository
    ) {
        this.songRepository = songRepository;
        this.artistRepository = artistRepository;
        this.albumRepository = albumRepository;
    }

    public Page<SongDto> listSongs(Pageable pageable) {
        return songRepository.findAll(pageable).map(SongDto::from);
    }

    public SongDto getSong(UUID id) {
        Song song = songRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + id));
        return SongDto.from(song);
    }

    public Page<SongDto> searchSongs(String query, Pageable pageable) {
        if (query == null || query.isBlank()) {
            return songRepository.findAll(pageable).map(SongDto::from);
        }
        return songRepository.search(query.trim(), pageable).map(SongDto::from);
    }

    public Page<ArtistDto> listArtists(String query, Pageable pageable) {
        Page<Artist> page = (query != null && !query.isBlank())
                ? artistRepository.findByNameContainingIgnoreCase(query.trim(), pageable)
                : artistRepository.findAll(pageable);
        return page.map(ArtistDto::from);
    }

    public ArtistDto.Detail getArtist(UUID id) {
        Artist artist = artistRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Artist not found: " + id));
        List<AlbumDto> albums = albumRepository.findByArtistId(id).stream().map(AlbumDto::from).toList();
        List<SongDto> songs = songRepository.findByArtistId(id).stream().map(SongDto::from).toList();
        return new ArtistDto.Detail(
                artist.getId(),
                artist.getName(),
                artist.getImageUrl(),
                artist.getBio(),
                albums,
                songs
        );
    }

    public Page<AlbumDto> listAlbums(String query, Pageable pageable) {
        Page<Album> page = (query != null && !query.isBlank())
                ? albumRepository.findByTitleContainingIgnoreCase(query.trim(), pageable)
                : albumRepository.findAll(pageable);
        return page.map(AlbumDto::from);
    }

    public AlbumDto.Detail getAlbum(UUID id) {
        Album album = albumRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Album not found: " + id));
        List<SongDto> songs = songRepository.findByAlbumId(id).stream().map(SongDto::from).toList();
        return new AlbumDto.Detail(
                album.getId(),
                album.getTitle(),
                album.getArtist() != null ? album.getArtist().getId() : null,
                album.getArtist() != null ? album.getArtist().getName() : null,
                album.getCoverUrl(),
                album.getReleaseYear(),
                songs
        );
    }
}
