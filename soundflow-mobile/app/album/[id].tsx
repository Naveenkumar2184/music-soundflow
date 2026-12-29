import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { fetchAlbumDetail, resolveMediaUrl } from '@/services/api';
import { AlbumDetail } from '@/types/music';
import { usePlayerStore } from '@/store/usePlayerStore';
import { SongRow } from '@/components/SongRow';

export default function AlbumDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentTrack, playSong, setQueueAndPlay } = usePlayerStore();

  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchAlbumDetail(id)
      .then(setAlbum)
      .finally(() => setLoading(false));
  }, [id]);

  const cover = resolveMediaUrl(album?.coverUrl ?? album?.songs[0]?.artworkUrl);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.accent} size="large" />
        </View>
      ) : !album ? (
        <View style={styles.center}>
          <Text style={styles.empty}>Album not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <View style={styles.coverBox}>
              {cover ? (
                <Image source={{ uri: cover }} style={styles.cover} />
              ) : (
                <Ionicons name="disc-outline" size={48} color={Colors.textSecondary} />
              )}
            </View>
            <Text style={styles.title}>{album.title}</Text>
            <Text style={styles.sub}>
              {album.artistName ?? 'Various Artists'}
              {album.releaseYear ? ` • ${album.releaseYear}` : ''}
            </Text>

            {album.songs.length > 0 && (
              <Pressable
                onPress={() => setQueueAndPlay(album.songs, 0)}
                style={styles.playAllBtn}
              >
                <Ionicons name="play" size={16} color="#fff" />
                <Text style={styles.playAllText}>Play Album</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tracks</Text>
            {album.songs.map((song) => (
              <SongRow
                key={song.id}
                song={song}
                isActive={currentTrack?.id === song.id}
                onPress={() => playSong(song, album.songs)}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: { paddingHorizontal: 18, paddingVertical: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { color: Colors.textSecondary },
  content: { paddingHorizontal: 18, paddingBottom: 96, gap: 24 },
  hero: { alignItems: 'center', gap: 8 },
  coverBox: {
    width: 168,
    height: 168,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: { width: '100%', height: '100%' },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center', marginTop: 6 },
  sub: { fontSize: 13, color: Colors.textSecondary },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 6,
  },
  playAllText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
});
