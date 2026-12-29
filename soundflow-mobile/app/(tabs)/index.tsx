import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AppIcon } from '@/components/AppIcon';
import { Colors } from '@/theme/colors';
import { fetchArtists, fetchSongs, resolveMediaUrl } from '@/services/api';
import { Artist, Song } from '@/types/music';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAuthStore } from '@/store/useAuthStore';
import { ScreenShell } from '@/components/ScreenShell';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning!';
  if (hour < 17) return 'Good Afternoon!';
  return 'Good Evening!';
}

export default function HomeScreen() {
  const router = useRouter();
  const playSong = usePlayerStore((s) => s.playSong);
  const refreshLibrary = useLibraryStore((s) => s.refreshLibrary);
  const user = useAuthStore((s) => s.user);

  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [songsRes, artistsRes] = await Promise.all([
        fetchSongs(0, 25),
        fetchArtists('', 0, 12),
      ]);
      setSongs(songsRes.content);
      setArtists(artistsRes.content);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not reach SoundFlow server');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    void refreshLibrary();
  }, [loadData, refreshLibrary]);

  const onRefresh = () => {
    setRefreshing(true);
    void loadData();
  };

  const handleSongPress = (song: Song) => {
    playSong(song, songs);
    router.push('/player');
  };

  return (
    <ScreenShell>
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />
          }
        >
          {/* Top Greeting Header */}
          <View style={styles.topHeader}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                {user?.profileImage ? (
                  <Image source={{ uri: user.profileImage }} style={styles.fillImg} />
                ) : (
                  <AppIcon name="musical-notes" size={18} color={Colors.accent} />
                )}
              </View>
              <View>
                <Text style={styles.greetingText}>{getGreeting()}</Text>
                <Text style={styles.userName}>{user?.name ?? 'SoundFlow Tamil'}</Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push('/(tabs)/search')}
              style={styles.bellBtn}
            >
              <AppIcon name="search" size={19} color={Colors.textPrimary} />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator color={Colors.accent} size="large" />
            </View>
          ) : error ? (
            <View style={styles.errorCard}>
              <Text style={styles.errorTitle}>Connection Issue</Text>
              <Text style={styles.errorBody}>{error}</Text>
              <Pressable onPress={() => void loadData()} style={styles.retryBtn}>
                <Text style={styles.retryText}>Retry</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Popular Songs Horizontal Cards */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Popular Songs</Text>
                  <Pressable onPress={() => router.push('/(tabs)/search')}>
                    <Text style={styles.seeAll}>See all ›</Text>
                  </Pressable>
                </View>

                {songs.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No Tamil tracks uploaded yet. Add MP3s via SoundFlow Studio.
                  </Text>
                ) : (
                  <FlatList
                    data={songs}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ gap: 14 }}
                    renderItem={({ item }) => {
                      const art = resolveMediaUrl(item.artworkUrl);
                      return (
                        <Pressable
                          onPress={() => handleSongPress(item)}
                          style={styles.songCard}
                        >
                          <View style={styles.songCardArt}>
                            {art ? (
                              <Image source={{ uri: art }} style={styles.fillImg} />
                            ) : (
                              <AppIcon name="musical-notes" size={32} color={Colors.textSecondary} />
                            )}
                          </View>
                          <Text numberOfLines={1} style={styles.cardTitle}>
                            {item.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.cardSub}>
                            {item.artistName}
                          </Text>
                        </Pressable>
                      );
                    }}
                  />
                )}
              </View>

              {/* Tamil Artists */}
              {artists.length > 0 && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Tamil Artists</Text>
                  <FlatList
                    data={artists}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ gap: 14 }}
                    renderItem={({ item }) => (
                      <Pressable
                        onPress={() => router.push(`/artist/${item.id}`)}
                        style={styles.artistCard}
                      >
                        <View style={styles.artistAvatar}>
                          {item.imageUrl ? (
                            <Image source={{ uri: item.imageUrl }} style={styles.fillImg} />
                          ) : (
                            <AppIcon name="person" size={26} color={Colors.textSecondary} />
                          )}
                        </View>
                        <Text numberOfLines={1} style={styles.artistName}>
                          {item.name}
                        </Text>
                      </Pressable>
                    )}
                  />
                </View>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 170, gap: 24 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingText: { fontSize: 12, color: Colors.textSecondary },
  userName: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { gap: 12 },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  seeAll: { fontSize: 12, color: Colors.textSecondary },
  centerBox: { paddingVertical: 60, alignItems: 'center' },
  errorCard: {
    backgroundColor: Colors.glass,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 18,
    gap: 8,
  },
  errorTitle: { fontSize: 15, fontWeight: '700', color: Colors.danger },
  errorBody: { fontSize: 13, color: Colors.textSecondary },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  retryText: { color: Colors.accentDark, fontWeight: '700', fontSize: 13 },
  emptyText: { fontSize: 13, color: Colors.textSecondary },
  songCard: { width: 142, gap: 6 },
  songCardArt: {
    width: 142,
    height: 142,
    borderRadius: 18,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fillImg: { width: '100%', height: '100%' },
  cardTitle: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  cardSub: { fontSize: 11, color: Colors.textSecondary },
  artistCard: { width: 84, alignItems: 'center', gap: 8 },
  artistAvatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistName: { fontSize: 12, fontWeight: '600', color: Colors.textPrimary, textAlign: 'center' },
});
