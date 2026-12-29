import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AppIcon } from '@/components/AppIcon';
import { Colors } from '@/theme/colors';
import { fetchAlbums, fetchArtists, searchSongs } from '@/services/api';
import { Album, Artist, Song } from '@/types/music';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { SongRow } from '@/components/SongRow';
import { SongActionModal } from '@/components/SongActionModal';
import { AddToPlaylistModal } from '@/components/AddToPlaylistModal';
import { ScreenShell } from '@/components/ScreenShell';

export default function SearchScreen() {
  const router = useRouter();
  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id);
  const playSong = usePlayerStore((s) => s.playSong);
  const likedIds = useLibraryStore((s) => s.likedIds);
  const toggleLike = useLibraryStore((s) => s.toggleLike);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const [playlistTargetSong, setPlaylistTargetSong] = useState<Song | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSongs([]);
      setArtists([]);
      setAlbums([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [songsRes, artistsRes, albumsRes] = await Promise.all([
          searchSongs(trimmed, 0, 20),
          fetchArtists(trimmed, 0, 8),
          fetchAlbums(trimmed, 0, 8),
        ]);
        setSongs(songsRes.content);
        setArtists(artistsRes.content);
        setAlbums(albumsRes.content);
      } catch {
        // ignore transient search errors
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <ScreenShell>
    <SafeAreaView style={[styles.container, { backgroundColor: 'transparent' }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
        <View style={styles.searchBox}>
          <AppIcon name="search" size={18} color={Colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Songs, Tamil artists, albums..."
            placeholderTextColor={Colors.textSecondary}
            style={styles.input}
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <AppIcon name="close-circle" size={18} color={Colors.textSecondary} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading && (
          <View style={styles.centerBox}>
            <ActivityIndicator color={Colors.accent} />
          </View>
        )}

        {!query.trim() && !loading && (
          <View style={styles.emptyCard}>
            <AppIcon name="musical-notes-outline" size={32} color={Colors.accent} />
            <Text style={styles.emptyTitle}>Discover Tamil Music</Text>
            <Text style={styles.emptySub}>
              Search by song title, composer, singer, or movie album.
            </Text>
          </View>
        )}

        {artists.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Artists</Text>
            {artists.map((artist) => (
              <Pressable
                key={artist.id}
                onPress={() => router.push(`/artist/${artist.id}`)}
                style={styles.chipRow}
              >
                <View style={styles.iconCircle}>
                  <AppIcon name="person" size={16} color={Colors.accent} />
                </View>
                <Text style={styles.chipText}>{artist.name}</Text>
                <AppIcon name="chevron-forward" size={16} color={Colors.textSecondary} />
              </Pressable>
            ))}
          </View>
        )}

        {albums.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Albums</Text>
            {albums.map((album) => (
              <Pressable
                key={album.id}
                onPress={() => router.push(`/album/${album.id}`)}
                style={styles.chipRow}
              >
                <View style={styles.iconCircle}>
                  <AppIcon name="disc" size={16} color={Colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.chipText}>{album.title}</Text>
                  {album.artistName && (
                    <Text style={styles.chipSub}>{album.artistName}</Text>
                  )}
                </View>
                <AppIcon name="chevron-forward" size={16} color={Colors.textSecondary} />
              </Pressable>
            ))}
          </View>
        )}

        {songs.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Songs</Text>
            {songs.map((song) => (
              <SongRow
                key={song.id}
                song={song}
                isActive={currentTrackId === song.id}
                onPress={() => playSong(song, songs)}
                onMorePress={() => setSelectedSong(song)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <SongActionModal
        song={selectedSong}
        isLiked={selectedSong ? Boolean(likedIds[selectedSong.id]) : false}
        onClose={() => setSelectedSong(null)}
        onPlay={(song) => playSong(song, songs)}
        onToggleLike={(song) => void toggleLike(song)}
        onAddToPlaylist={(song) => setPlaylistTargetSong(song)}
      />

      <AddToPlaylistModal
        song={playlistTargetSong}
        onClose={() => setPlaylistTargetSong(null)}
      />
    </SafeAreaView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 10, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: Colors.textPrimary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  input: { flex: 1, color: Colors.textPrimary, fontSize: 14 },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 165, gap: 20 },
  centerBox: { paddingVertical: 24, alignItems: 'center' },
  emptyCard: {
    marginTop: 24,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  section: { gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  chipSub: { fontSize: 12, color: Colors.textSecondary },
});
