import { useCallback, useEffect } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import { AppIcon } from '@/components/AppIcon';
import { Colors } from '@/theme/colors';
import { useLibraryStore } from '@/store/useLibraryStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { SongRow } from '@/components/SongRow';
import { ScreenShell } from '@/components/ScreenShell';

export default function LibraryScreen() {
  const router = useRouter();
  const likedSongs = useLibraryStore((s) => s.likedSongs);
  const recentlyPlayed = useLibraryStore((s) => s.recentlyPlayed);
  const loading = useLibraryStore((s) => s.loading);
  const refreshLibrary = useLibraryStore((s) => s.refreshLibrary);
  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id);
  const playSong = usePlayerStore((s) => s.playSong);

  const load = useCallback(() => {
    void refreshLibrary();
  }, [refreshLibrary]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenShell>
      <SafeAreaView style={[styles.container, { backgroundColor: 'transparent' }]} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.accent} />
          }
        >
          <View style={styles.headerRow}>
            <Text style={styles.title}>Your Library</Text>
          </View>

          <Pressable onPress={() => router.push('/liked' as Href)} style={styles.card}>
            <View style={[styles.iconBox, { backgroundColor: Colors.accentSoft }]}>
              <AppIcon name="heart" size={22} color={Colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Liked Songs</Text>
              <Text style={styles.cardSub}>{likedSongs.length} songs</Text>
            </View>
            <AppIcon name="chevron-forward" size={18} color={Colors.textSecondary} />
          </Pressable>

          {recentlyPlayed.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recently Played</Text>
              {recentlyPlayed.slice(0, 10).map((song, idx) => (
                <SongRow
                  key={`${song.id}-${idx}`}
                  song={song}
                  isActive={currentTrackId === song.id}
                  onPress={() => {
                    playSong(song, recentlyPlayed);
                    router.push('/player');
                  }}
                />
              ))}
            </View>
          )}

          <Text style={styles.credit}>SoundFlow • Developed by Naveenkumar</Text>
        </ScrollView>
      </SafeAreaView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 165, gap: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 24, fontWeight: '700', color: Colors.textPrimary },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.glass,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 14,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: Colors.textPrimary },
  cardSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  credit: {
    marginTop: 24,
    textAlign: 'center',
    fontSize: 12,
    color: Colors.textSecondary,
    opacity: 0.75,
  },
});
