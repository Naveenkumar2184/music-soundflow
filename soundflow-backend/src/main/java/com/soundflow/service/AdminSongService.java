package com.soundflow.service;

import com.soundflow.dto.BulkUploadResponse;
import com.soundflow.dto.ExtractedMetadataResponse;
import com.soundflow.dto.SongDto;
import com.soundflow.dto.UpdateSongRequest;
import com.soundflow.entity.Album;
import com.soundflow.entity.Artist;
import com.soundflow.entity.Song;
import com.soundflow.exception.ApiException;
import com.soundflow.exception.DuplicateResourceException;
import com.soundflow.exception.ResourceNotFoundException;
import com.soundflow.repository.AlbumRepository;
import com.soundflow.repository.ArtistRepository;
import com.soundflow.repository.SongRepository;
import com.soundflow.service.metadata.ExtractedMp3Metadata;
import com.soundflow.service.metadata.Mp3MetadataService;
import com.soundflow.service.storage.StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
public class AdminSongService {

    private static final Logger log = LoggerFactory.getLogger(AdminSongService.class);
    private static final long MAX_ARTWORK_BYTES = 5 * 1024 * 1024; // 5 MB

    private final SongRepository songRepository;
    private final ArtistRepository artistRepository;
    private final AlbumRepository albumRepository;
    private final Mp3MetadataService metadataService;
    private final StorageService storageService;

    public AdminSongService(
            SongRepository songRepository,
            ArtistRepository artistRepository,
            AlbumRepository albumRepository,
            Mp3MetadataService metadataService,
            StorageService storageService
    ) {
        this.songRepository = songRepository;
        this.artistRepository = artistRepository;
        this.albumRepository = albumRepository;
        this.metadataService = metadataService;
        this.storageService = storageService;
    }

    @Transactional(readOnly = true)
    public ExtractedMetadataResponse extractMetadata(MultipartFile mp3File) {
        ExtractedMp3Metadata meta = metadataService.extract(mp3File);
        boolean duplicate = songRepository.existsByFileHash(meta.fileHash());
        String artworkDataUrl = null;
        if (meta.artworkBytes() != null && meta.artworkBytes().length > 0) {
            String mime = meta.artworkMimeType() != null ? meta.artworkMimeType() : "image/jpeg";
            artworkDataUrl = "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(meta.artworkBytes());
        }

        return new ExtractedMetadataResponse(
                meta.title(),
                meta.artist(),
                meta.album(),
                meta.genre(),
                meta.releaseYear(),
                meta.durationSeconds(),
                meta.bitrateKbps(),
                meta.fileSizeBytes(),
                meta.mimeType(),
                meta.fileHash(),
                duplicate,
                artworkDataUrl
        );
    }

    @Transactional
    public SongDto uploadSong(
            MultipartFile mp3File,
            MultipartFile customArtwork,
            String titleOverride,
            String artistOverride,
            String albumOverride,
            String genreOverride,
            String languageOverride,
            Integer yearOverride
    ) {
        ExtractedMp3Metadata meta = metadataService.extract(mp3File);
        if (songRepository.existsByFileHash(meta.fileHash())) {
            throw new DuplicateResourceException("This MP3 file has already been uploaded (duplicate hash)");
        }

        String title = pickText(titleOverride, meta.title(), 255, "Untitled Track");
        String artistName = pickText(artistOverride, meta.artist(), 200, "Unknown Artist");
        String albumTitle = pickOptionalText(albumOverride, meta.album(), 255);
        String genre = pickOptionalText(genreOverride, meta.genre(), 100);
        String language = pickText(languageOverride, "Tamil", 60, "Tamil");
        Integer releaseYear = yearOverride != null ? yearOverride : meta.releaseYear();

        Artist artist = findOrCreateArtist(artistName);
        Album album = (albumTitle != null) ? findOrCreateAlbum(albumTitle, artist, releaseYear) : null;

        UUID songId = UUID.randomUUID();
        String audioKey = "songs/" + songId + ".mp3";
        byte[] mp3Bytes = readBytes(mp3File, "Failed to read MP3 bytes");
        storageService.uploadBytes(audioKey, mp3Bytes, "audio/mpeg");

        String artworkKey = resolveAndUploadArtwork(songId, customArtwork, meta);

        Song song = new Song();
        song.setTitle(title);
        song.setArtist(artist);
        song.setAlbum(album);
        song.setDuration(meta.durationSeconds());
        song.setGenre(genre);
        song.setLanguage(language);
        song.setReleaseYear(releaseYear);
        song.setAudioStorageKey(audioKey);
        song.setArtworkStorageKey(artworkKey);
        song.setFileSize(meta.fileSizeBytes());
        song.setBitrate(meta.bitrateKbps());
        song.setMimeType(meta.mimeType());
        song.setFileHash(meta.fileHash());

        Song saved = songRepository.save(song);
        log.info("Uploaded song {} ({}) by {}", saved.getId(), saved.getTitle(), artist.getName());
        return SongDto.from(saved);
    }

    public BulkUploadResponse bulkUpload(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "At least one MP3 file is required");
        }
        List<SongDto> uploaded = new ArrayList<>();
        List<BulkUploadResponse.FailedUpload> failed = new ArrayList<>();

        for (MultipartFile file : files) {
            String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "unknown.mp3";
            try {
                uploaded.add(uploadSong(file, null, null, null, null, null, "Tamil", null));
            } catch (Exception ex) {
                failed.add(new BulkUploadResponse.FailedUpload(filename, ex.getMessage()));
            }
        }
        return new BulkUploadResponse(uploaded, failed);
    }

    @Transactional(readOnly = true)
    public Page<SongDto> listSongs(String query, Pageable pageable) {
        Page<Song> page = (query != null && !query.isBlank())
                ? songRepository.search(query.trim(), pageable)
                : songRepository.findAll(pageable);
        return page.map(SongDto::from);
    }

    @Transactional
    public SongDto updateSong(UUID id, UpdateSongRequest req, MultipartFile customArtwork) {
        Song song = songRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + id));

        if (req != null) {
            String title = Mp3MetadataService.sanitize(req.title(), 255);
            if (title != null) {
                song.setTitle(title);
            }
            String artistName = Mp3MetadataService.sanitize(req.artistName(), 200);
            if (artistName != null) {
                song.setArtist(findOrCreateArtist(artistName));
            }
            if (req.albumTitle() != null) {
                String albumTitle = Mp3MetadataService.sanitize(req.albumTitle(), 255);
                song.setAlbum(albumTitle != null
                        ? findOrCreateAlbum(albumTitle, song.getArtist(), req.releaseYear() != null ? req.releaseYear() : song.getReleaseYear())
                        : null);
            }
            if (req.genre() != null) {
                song.setGenre(Mp3MetadataService.sanitize(req.genre(), 100));
            }
            String language = Mp3MetadataService.sanitize(req.language(), 60);
            if (language != null) {
                song.setLanguage(language);
            }
            if (req.releaseYear() != null) {
                song.setReleaseYear(req.releaseYear());
            }
        }

        if (customArtwork != null && !customArtwork.isEmpty()) {
            String oldKey = song.getArtworkStorageKey();
            String newKey = uploadCustomArtwork(song.getId(), customArtwork);
            song.setArtworkStorageKey(newKey);
            if (oldKey != null && !oldKey.equals(newKey)) {
                storageService.deleteObject(oldKey);
            }
        }

        return SongDto.from(songRepository.save(song));
    }

    @Transactional
    public void deleteSong(UUID id) {
        Song song = songRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Song not found: " + id));

        String audioKey = song.getAudioStorageKey();
        String artworkKey = song.getArtworkStorageKey();

        songRepository.delete(song);
        storageService.deleteObject(audioKey);
        storageService.deleteObject(artworkKey);
        log.info("Deleted song {} and cleaned up storage objects", id);
    }

    private Artist findOrCreateArtist(String name) {
        return artistRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> {
                    Artist a = new Artist();
                    a.setName(name);
                    return artistRepository.save(a);
                });
    }

    private Album findOrCreateAlbum(String title, Artist artist, Integer releaseYear) {
        return albumRepository.findByTitleIgnoreCaseAndArtistId(title, artist.getId())
                .orElseGet(() -> {
                    Album al = new Album();
                    al.setTitle(title);
                    al.setArtist(artist);
                    al.setReleaseYear(releaseYear);
                    return albumRepository.save(al);
                });
    }

    private String resolveAndUploadArtwork(UUID songId, MultipartFile customArtwork, ExtractedMp3Metadata meta) {
        if (customArtwork != null && !customArtwork.isEmpty()) {
            return uploadCustomArtwork(songId, customArtwork);
        }
        if (meta.artworkBytes() != null && meta.artworkBytes().length > 0) {
            String mime = meta.artworkMimeType() != null ? meta.artworkMimeType() : "image/jpeg";
            String ext = mime.contains("png") ? ".png" : ".jpg";
            String key = "artwork/" + songId + ext;
            storageService.uploadBytes(key, meta.artworkBytes(), mime);
            return key;
        }
        return null;
    }

    private String uploadCustomArtwork(UUID songId, MultipartFile artwork) {
        if (artwork.getSize() > MAX_ARTWORK_BYTES) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "Artwork image exceeds 5 MB limit");
        }
        String contentType = artwork.getContentType();
        if (contentType == null || (!contentType.equals("image/jpeg") && !contentType.equals("image/png") && !contentType.equals("image/webp"))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Artwork must be JPEG, PNG, or WebP");
        }
        String ext = contentType.equals("image/png") ? ".png" : contentType.equals("image/webp") ? ".webp" : ".jpg";
        String key = "artwork/" + songId + "-" + System.currentTimeMillis() + ext;
        byte[] bytes = readBytes(artwork, "Failed to read artwork file");
        storageService.uploadBytes(key, bytes, contentType);
        return key;
    }

    private static byte[] readBytes(MultipartFile file, String errorMessage) {
        try {
            return file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, errorMessage);
        }
    }

    private static String pickText(String override, String fallback, int maxLen, String defaultVal) {
        String cleanOverride = Mp3MetadataService.sanitize(override, maxLen);
        if (cleanOverride != null) return cleanOverride;
        String cleanFallback = Mp3MetadataService.sanitize(fallback, maxLen);
        return cleanFallback != null ? cleanFallback : defaultVal;
    }

    private static String pickOptionalText(String override, String fallback, int maxLen) {
        String cleanOverride = Mp3MetadataService.sanitize(override, maxLen);
        if (cleanOverride != null) return cleanOverride;
        return Mp3MetadataService.sanitize(fallback, maxLen);
    }
}
