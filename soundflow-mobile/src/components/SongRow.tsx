import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { Song } from '@/types/music';
import { resolveMediaUrl } from '@/services/api';

interface SongRowProps {
  song: Song;
  isActive?: boolean;
  onPress: () => void;
  onMorePress?: () => void;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function SongRow({ song, isActive = false, onPress, onMorePress }: SongRowProps) {
  const artwork = resolveMediaUrl(song.artworkUrl);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.artworkBox}>
        {artwork ? (
          <Image source={{ uri: artwork }} style={styles.artwork} />
        ) : (
          <Ionicons name="musical-notes" size={20} color={Colors.textSecondary} />
        )}
      </View>

      <View style={styles.meta}>
        <Text
          numberOfLines={1}
          style={[styles.title, isActive && { color: Colors.accent }]}
        >
          {song.title}
        </Text>
        <Text numberOfLines={1} style={styles.subtitle}>
          {song.artistName}
          {song.albumTitle ? ` • ${song.albumTitle}` : ''}
        </Text>
      </View>

      <Text style={styles.duration}>{formatDuration(song.duration)}</Text>

      {onMorePress && (
        <Pressable onPress={onMorePress} hitSlop={10} style={styles.moreBtn}>
          <Ionicons name="ellipsis-vertical" size={18} color={Colors.textSecondary} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 12,
  },
  pressed: {
    opacity: 0.72,
  },
  artworkBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artwork: {
    width: '100%',
    height: '100%',
  },
  meta: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  duration: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  moreBtn: {
    padding: 4,
  },
});
