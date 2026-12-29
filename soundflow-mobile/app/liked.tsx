import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { useLibraryStore } from '@/store/useLibraryStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { SongRow } from '@/components/SongRow';

export default function LikedSongsScreen() {
  const router = useRouter();
  const { likedSongs, refreshLibrary, toggleLike } = useLibraryStore();
  const { currentTrack, playSong, setQueueAndPlay, toggleShuffle, shuffle } = usePlayerStore();

  useEffect(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  const handleShufflePlay = () => {
    if (likedSongs.length === 0) return;
    if (!shuffle) toggleShuffle();
    const randomIndex = Math.floor(Math.random() * likedSongs.length);
    setQueueAndPlay(likedSongs, randomIndex);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Liked Songs</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.heartBadge}>
            <Ionicons name="heart" size={40} color={Colors.accent} />
          </View>
          <Text style={styles.title}>Liked Songs</Text>
          <Text style={styles.count}>{likedSongs.length} Tamil tracks</Text>

          {likedSongs.length > 0 && (
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => setQueueAndPlay(likedSongs, 0)}
                style={styles.playBtn}
              >
                <Ionicons name="play" size={16} color="#fff" />
                <Text style={styles.playText}>Play All</Text>
              </Pressable>
              <Pressable onPress={handleShufflePlay} style={styles.shuffleBtn}>
                <Ionicons name="shuffle" size={16} color={Colors.textPrimary} />
                <Text style={styles.shuffleText}>Shuffle</Text>
              </Pressable>
            </View>
          )}
        </View>

        {likedSongs.length === 0 ? (
          <Text style={styles.empty}>
            No liked songs yet. Tap the menu on any song to save it here.
          </Text>
        ) : (
          likedSongs.map((song) => (
            <View key={song.id} style={styles.rowWrap}>
              <View style={{ flex: 1 }}>
                <SongRow
                  song={song}
                  isActive={currentTrack?.id === song.id}
                  onPress={() => playSong(song, likedSongs)}
                />
              </View>
              <Pressable onPress={() => void toggleLike(song)} hitSlop={10} style={{ padding: 6 }}>
                <Ionicons name="heart" size={20} color={Colors.accent} />
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  content: { paddingHorizontal: 18, paddingBottom: 96, gap: 16 },
  hero: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  heartBadge: {
    width: 90,
    height: 90,
    borderRadius: 22,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  count: { fontSize: 13, color: Colors.textSecondary },
  actionsRow: { flexDirection: 'row', gap: 12, marginTop: 6 },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  playText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  shuffleText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 14 },
  empty: { textAlign: 'center', color: Colors.textSecondary, fontSize: 13, marginTop: 20 },
  rowWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
