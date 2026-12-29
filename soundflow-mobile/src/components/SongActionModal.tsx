import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '@/theme/colors';
import { Song } from '@/types/music';
import { resolveMediaUrl } from '@/services/api';

interface SongActionModalProps {
  song: Song | null;
  isLiked?: boolean;
  onClose: () => void;
  onPlay: (song: Song) => void;
  onToggleLike?: (song: Song) => void;
  onAddToPlaylist?: (song: Song) => void;
}

export function SongActionModal({
  song,
  isLiked = false,
  onClose,
  onPlay,
  onToggleLike,
  onAddToPlaylist,
}: SongActionModalProps) {
  const router = useRouter();
  if (!song) return null;

  const artwork = resolveMediaUrl(song.artworkUrl);

  return (
    <Modal visible={Boolean(song)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={styles.artBox}>
              {artwork ? (
                <Image source={{ uri: artwork }} style={styles.art} />
              ) : (
                <Ionicons name="musical-notes" size={22} color={Colors.textSecondary} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.title}>
                {song.title}
              </Text>
              <Text numberOfLines={1} style={styles.subtitle}>
                {song.artistName}
              </Text>
            </View>
          </View>

          <ActionItem
            icon="play-circle-outline"
            label="Play Now"
            onPress={() => {
              onPlay(song);
              onClose();
            }}
          />

          {onToggleLike && (
            <ActionItem
              icon={isLiked ? 'heart' : 'heart-outline'}
              iconColor={isLiked ? Colors.accent : Colors.textPrimary}
              label={isLiked ? 'Remove from Liked Songs' : 'Like Song'}
              onPress={() => {
                onToggleLike(song);
                onClose();
              }}
            />
          )}

          {onAddToPlaylist && (
            <ActionItem
              icon="add-circle-outline"
              label="Add to Playlist"
              onPress={() => {
                onClose();
                onAddToPlaylist(song);
              }}
            />
          )}

          {song.artistId && (
            <ActionItem
              icon="person-outline"
              label="View Artist"
              onPress={() => {
                onClose();
                router.push(`/artist/${song.artistId}`);
              }}
            />
          )}

          {song.albumId && (
            <ActionItem
              icon="disc-outline"
              label="View Album"
              onPress={() => {
                onClose();
                router.push(`/album/${song.albumId}`);
              }}
            />
          )}

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ActionItem({
  icon,
  label,
  iconColor = Colors.textPrimary,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  iconColor?: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}>
      <Ionicons name={icon} size={22} color={iconColor} />
      <Text style={styles.itemLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  artBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: Colors.elevated,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  art: { width: '100%', height: '100%' },
  title: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 13,
  },
  itemLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  cancelBtn: {
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
});
