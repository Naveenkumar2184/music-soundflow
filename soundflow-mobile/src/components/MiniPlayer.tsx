import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useAudioControls } from '@/components/AudioPlayerProvider';
import { resolveMediaUrl } from '@/services/api';

export function MiniPlayer() {
  const router = useRouter();
  const { currentTrack, isPlaying, isBuffering, positionMillis, durationMillis, nextTrack } =
    usePlayerStore();
  const { togglePlayPause } = useAudioControls();

  if (!currentTrack) return null;

  const artwork = resolveMediaUrl(currentTrack.artworkUrl);
  const progressPct =
    durationMillis > 0 ? Math.min(100, (positionMillis / durationMillis) * 100) : 0;

  return (
    <View style={styles.wrapper}>
      <Pressable onPress={() => router.push('/player')} style={styles.container}>
        <View style={styles.artBox}>
          {artwork ? (
            <Image source={{ uri: artwork }} style={styles.art} />
          ) : (
            <Ionicons name="musical-notes" size={18} color={Colors.accent} />
          )}
        </View>

        <View style={styles.meta}>
          <Text numberOfLines={1} style={styles.title}>
            {currentTrack.title}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {currentTrack.artistName}
          </Text>
        </View>

        <Pressable onPress={togglePlayPause} hitSlop={10} style={styles.playBtn}>
          {isBuffering ? (
            <ActivityIndicator size="small" color={Colors.accentDark} />
          ) : (
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={18}
              color={Colors.accentDark}
            />
          )}
        </Pressable>

        <Pressable onPress={nextTrack} hitSlop={10} style={styles.ctrlBtn}>
          <Ionicons name="play-skip-forward" size={19} color={Colors.textPrimary} />
        </Pressable>
      </Pressable>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(22, 29, 16, 0.96)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 10,
  },
  artBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.elevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  art: { width: '100%', height: '100%' },
  meta: { flex: 1, gap: 1 },
  title: { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  artist: { fontSize: 11, color: Colors.textSecondary },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtn: { padding: 6 },
  progressTrack: {
    height: 2.5,
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
});
