import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import {
  fetchPlaylistDetail,
  removeSongFromPlaylist,
  reorderPlaylistSongs,
  updatePlaylist,
} from '@/services/api';
import { PlaylistDetail } from '@/types/music';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { SongRow } from '@/components/SongRow';

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { currentTrack, playSong, setQueueAndPlay, toggleShuffle, shuffle } = usePlayerStore();
  const { removePlaylist, refreshLibrary } = useLibraryStore();

  const [playlist, setPlaylist] = useState<PlaylistDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await fetchPlaylistDetail(id);
      setPlaylist(data);
      setNameInput(data.name);
      setDescInput(data.description ?? '');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveMeta = async () => {
    if (!playlist || !nameInput.trim()) return;
    await updatePlaylist(playlist.id, {
      name: nameInput.trim(),
      description: descInput.trim(),
    });
    setEditing(false);
    await load();
    void refreshLibrary();
  };

  const handleDelete = () => {
    if (!playlist) return;
    Alert.alert('Delete Playlist', `Delete "${playlist.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await removePlaylist(playlist.id);
          router.back();
        },
      },
    ]);
  };

  const handleRemoveSong = async (songId: string) => {
    if (!playlist) return;
    const updated = await removeSongFromPlaylist(playlist.id, songId);
    setPlaylist(updated);
    void refreshLibrary();
  };

  const handleMove = async (index: number, delta: -1 | 1) => {
    if (!playlist) return;
    const target = index + delta;
    if (target < 0 || target >= playlist.songs.length) return;
    const next = [...playlist.songs];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const updated = await reorderPlaylistSongs(
      playlist.id,
      next.map((s) => s.id)
    );
    setPlaylist(updated);
  };

  const handleShuffle = () => {
    if (!playlist || playlist.songs.length === 0) return;
    if (!shuffle) toggleShuffle();
    setQueueAndPlay(playlist.songs, Math.floor(Math.random() * playlist.songs.length));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </Pressable>
        {playlist && (
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Pressable onPress={() => setEditing((v) => !v)} hitSlop={10}>
              <Ionicons name="pencil-outline" size={22} color={Colors.textPrimary} />
            </Pressable>
            <Pressable onPress={handleDelete} hitSlop={10}>
              <Ionicons name="trash-outline" size={22} color={Colors.danger} />
            </Pressable>
          </View>
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Colors.accent} size="large" />
        </View>
      ) : !playlist ? (
        <View style={styles.center}>
          <Text style={styles.empty}>Playlist not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {editing ? (
            <View style={styles.editCard}>
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="Playlist name"
                placeholderTextColor={Colors.textSecondary}
                style={styles.input}
              />
              <TextInput
                value={descInput}
                onChangeText={setDescInput}
                placeholder="Description"
                placeholderTextColor={Colors.textSecondary}
                style={styles.input}
              />
              <Pressable onPress={handleSaveMeta} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.hero}>
              <Text style={styles.title}>{playlist.name}</Text>
              {playlist.description ? (
                <Text style={styles.desc}>{playlist.description}</Text>
              ) : null}
              <Text style={styles.count}>
                {playlist.songs.length} tracks • {playlist.isPublic ? 'Public' : 'Private'}
              </Text>

              {playlist.songs.length > 0 && (
                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => setQueueAndPlay(playlist.songs, 0)}
                    style={styles.playBtn}
                  >
                    <Ionicons name="play" size={16} color="#fff" />
                    <Text style={styles.playText}>Play All</Text>
                  </Pressable>
                  <Pressable onPress={handleShuffle} style={styles.shuffleBtn}>
                    <Ionicons name="shuffle" size={16} color={Colors.textPrimary} />
                    <Text style={styles.shuffleText}>Shuffle</Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}

          {playlist.songs.length === 0 ? (
            <Text style={styles.empty}>
              This playlist is empty. Add songs using the menu on any track.
            </Text>
          ) : (
            playlist.songs.map((song, idx) => (
              <View key={song.id} style={styles.songWrap}>
                <View style={{ flex: 1 }}>
                  <SongRow
                    song={song}
                    isActive={currentTrack?.id === song.id}
                    onPress={() => playSong(song, playlist.songs)}
                  />
                </View>
                <Pressable onPress={() => void handleMove(idx, -1)} disabled={idx === 0} hitSlop={6}>
                  <Ionicons
                    name="chevron-up"
                    size={18}
                    color={idx === 0 ? Colors.border : Colors.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={() => void handleMove(idx, 1)}
                  disabled={idx === playlist.songs.length - 1}
                  hitSlop={6}
                >
                  <Ionicons
                    name="chevron-down"
                    size={18}
                    color={idx === playlist.songs.length - 1 ? Colors.border : Colors.textSecondary}
                  />
                </Pressable>
                <Pressable onPress={() => void handleRemoveSong(song.id)} hitSlop={8}>
                  <Ionicons name="close-circle-outline" size={18} color={Colors.danger} />
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      )}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { color: Colors.textSecondary, textAlign: 'center', fontSize: 13, marginTop: 16 },
  content: { paddingHorizontal: 18, paddingBottom: 96, gap: 16 },
  hero: { alignItems: 'center', gap: 6, paddingVertical: 8 },
  title: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  desc: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  count: { fontSize: 12, color: Colors.textSecondary },
  actionsRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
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
  editCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  input: {
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    color: Colors.textPrimary,
  },
  saveBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveText: { color: '#fff', fontWeight: '700' },
  songWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
