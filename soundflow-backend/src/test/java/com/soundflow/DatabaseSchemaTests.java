package com.soundflow;

import com.soundflow.entity.*;
import com.soundflow.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.support.TransactionTemplate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class DatabaseSchemaTests {

    @Autowired private UserRepository userRepository;
    @Autowired private ArtistRepository artistRepository;
    @Autowired private AlbumRepository albumRepository;
    @Autowired private SongRepository songRepository;
    @Autowired private FavoriteRepository favoriteRepository;
    @Autowired private PlaylistRepository playlistRepository;
    @Autowired private PlaylistSongRepository playlistSongRepository;
    @Autowired private ListeningHistoryRepository listeningHistoryRepository;
    @Autowired private TransactionTemplate transactionTemplate;

    @Test
    void persistsFullGraphAndEnforcesUniqueConstraints() {
        User user = new User();
        user.setName("Arjun");
        user.setEmail("arjun-" + System.nanoTime() + "@soundflow.app");
        user = userRepository.save(user);

        Artist artist = new Artist();
        artist.setName("A. R. Rahman");
        artist = artistRepository.save(artist);

        Album album = new Album();
        album.setTitle("Roja");
        album.setArtist(artist);
        album.setReleaseYear(1992);
        album = albumRepository.save(album);

        Song song = new Song();
        song.setTitle("Chinna Chinna Aasai");
        song.setArtist(artist);
        song.setAlbum(album);
        song.setDuration(295);
        song.setGenre("Tamil Melody");
        song.setLanguage("Tamil");
        song.setReleaseYear(1992);
        song.setAudioStorageKey("songs/roja/chinna-chinna-aasai-" + System.nanoTime() + ".mp3");
        song.setFileSize(5_242_880L);
        song.setBitrate(320);
        song.setFileHash("sha256-" + System.nanoTime());
        song = songRepository.save(song);

        Favorite fav = new Favorite();
        fav.setUser(user);
        fav.setSong(song);
        favoriteRepository.save(fav);

        User finalUser = user;
        Song finalSong = song;
        assertThatThrownBy(() -> transactionTemplate.executeWithoutResult(status -> {
            Favorite duplicateFav = new Favorite();
            duplicateFav.setUser(finalUser);
            duplicateFav.setSong(finalSong);
            favoriteRepository.saveAndFlush(duplicateFav);
        })).isInstanceOf(DataIntegrityViolationException.class);

        Playlist playlist = new Playlist();
        playlist.setUser(user);
        playlist.setName("90s Tamil Classics");
        playlist = playlistRepository.save(playlist);
        assertThat(playlist.isPublic()).isFalse();

        PlaylistSong ps = new PlaylistSong();
        ps.setPlaylist(playlist);
        ps.setSong(song);
        ps.setPosition(1);
        playlistSongRepository.save(ps);

        Playlist finalPlaylist = playlist;
        assertThatThrownBy(() -> transactionTemplate.executeWithoutResult(status -> {
            PlaylistSong duplicatePs = new PlaylistSong();
            duplicatePs.setPlaylist(finalPlaylist);
            duplicatePs.setSong(finalSong);
            duplicatePs.setPosition(2);
            playlistSongRepository.saveAndFlush(duplicatePs);
        })).isInstanceOf(DataIntegrityViolationException.class);

        ListeningHistory history = new ListeningHistory();
        history.setUser(user);
        history.setSong(song);
        listeningHistoryRepository.save(history);

        assertThat(songRepository.existsByFileHash(song.getFileHash())).isTrue();
    }
}
