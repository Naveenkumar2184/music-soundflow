import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { fetchArtistDetail } from '@/services/api';
import { ArtistDetail } from '@/types/music';
import { usePlayerStore } from '@/store/usePlayerStore';
import { SongRow } from '@/components/SongRow';

export default function ArtistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentTrack, playSong, setQueueAndPlay } = usePlayerStore();

  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    fetchArtistDetail(id)
      .then(setArtist)
      .finally(() => setLoading(false));
  }, [id]);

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
      ) : !artist ? (
        <View style={styles.center}>
          <Text style={styles.empty}>Artist not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={40} color={Colors.textSecondary} />
            </View>
            <Text style={styles.name}>{artist.name}</Text>
            {artist.bio && <Text style={styles.bio}>{artist.bio}</Text>}

            {artist.songs.length > 0 && (
              <Pressable
                onPress={() => setQueueAndPlay(artist.songs, 0)}
                style={styles.playAllBtn}
              >
                <Ionicons name="play" size={16} color="#fff" />
                <Text style={styles.playAllText}>Play All ({artist.songs.length})</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tracks</Text>
            {artist.songs.map((song) => (
              <SongRow
                key={song.id}
                song={song}
                isActive={currentTrack?.id === song.id}
                onPress={() => playSong(song, artist.songs)}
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
  hero: { alignItems: 'center', gap: 10 },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  bio: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 4,
  },
  playAllText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
});
