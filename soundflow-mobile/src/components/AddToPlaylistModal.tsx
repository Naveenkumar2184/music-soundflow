import { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { Song } from '@/types/music';
import { useLibraryStore } from '@/store/useLibraryStore';

interface AddToPlaylistModalProps {
  song: Song | null;
  onClose: () => void;
}

export function AddToPlaylistModal({ song, onClose }: AddToPlaylistModalProps) {
  const { playlists, addToPlaylist, createNewPlaylist } = useLibraryStore();
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);

  if (!song) return null;

  const handleSelectPlaylist = async (playlistId: string) => {
    setBusy(true);
    try {
      await addToPlaylist(playlistId, song.id);
      onClose();
    } catch (err: unknown) {
      Alert.alert('Playlist', err instanceof Error ? err.message : 'Could not add song');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAndAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const created = await createNewPlaylist(trimmed);
      await addToPlaylist(created.id, song.id);
      setNewName('');
      onClose();
    } catch (err: unknown) {
      Alert.alert('Playlist', err instanceof Error ? err.message : 'Could not create playlist');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={Boolean(song)} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.heading}>Add to Playlist</Text>
          <Text numberOfLines={1} style={styles.sub}>
            {song.title} • {song.artistName}
          </Text>

          <View style={styles.createRow}>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="New playlist name..."
              placeholderTextColor={Colors.textSecondary}
              style={styles.input}
            />
            <Pressable
              disabled={busy || !newName.trim()}
              onPress={handleCreateAndAdd}
              style={[styles.createBtn, (!newName.trim() || busy) && { opacity: 0.5 }]}
            >
              <Text style={styles.createText}>Create</Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 240 }}>
            {playlists.length === 0 ? (
              <Text style={styles.empty}>No playlists yet. Create one above.</Text>
            ) : (
              playlists.map((pl) => (
                <Pressable
                  key={pl.id}
                  disabled={busy}
                  onPress={() => handleSelectPlaylist(pl.id)}
                  style={styles.plRow}
                >
                  <Ionicons name="musical-notes-outline" size={20} color={Colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.plName}>{pl.name}</Text>
                    <Text style={styles.plCount}>{pl.songCount} songs</Text>
                  </View>
                  <Ionicons name="add" size={20} color={Colors.textSecondary} />
                </Pressable>
              ))
            )}
          </ScrollView>

          <Pressable onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Close</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    gap: 12,
  },
  heading: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  sub: { fontSize: 12, color: Colors.textSecondary },
  createRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    color: Colors.textPrimary,
  },
  createBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  createText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  empty: { fontSize: 13, color: Colors.textSecondary, paddingVertical: 12 },
  plRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  plName: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  plCount: { fontSize: 12, color: Colors.textSecondary },
  cancelBtn: {
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.elevated,
    alignItems: 'center',
  },
  cancelText: { color: Colors.textSecondary, fontWeight: '600', fontSize: 14 },
});
