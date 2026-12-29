import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Circle } from 'react-native-svg';
import { Colors } from '@/theme/colors';
import { usePlayerStore } from '@/store/usePlayerStore';
import { useLibraryStore } from '@/store/useLibraryStore';
import { useAudioControls } from '@/components/AudioPlayerProvider';
import { resolveMediaUrl } from '@/services/api';
import { formatDuration } from '@/components/SongRow';
import { ScreenShell } from '@/components/ScreenShell';

export default function PlayerScreen() {
  const router = useRouter();
  const {
    currentTrack,
    queue,
    isPlaying,
    isBuffering,
    positionMillis,
    durationMillis,
    shuffle,
    repeatMode,
    error,
    nextTrack,
    previousTrack,
    toggleShuffle,
    cycleRepeatMode,
    setQueueAndPlay,
    removeFromQueue,
  } = usePlayerStore();
  const { likedIds, toggleLike } = useLibraryStore();
  const { togglePlayPause, seekToSeconds, retryPlayback } = useAudioControls();

  const [arcWidth, setArcWidth] = useState(300);
  const [arcPageX, setArcPageX] = useState(0);
  const arcRef = useRef<View>(null);
  const [showQueue, setShowQueue] = useState(false);

  if (!currentTrack) {
    return (
      <ScreenShell>
        <SafeAreaView style={styles.container}>
          <View style={styles.topBar}>
            <Pressable onPress={() => router.back()} style={styles.circleBtn}>
              <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
            </Pressable>
          </View>
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No track selected</Text>
          </View>
        </SafeAreaView>
      </ScreenShell>
    );
  }

  const artwork = resolveMediaUrl(currentTrack.artworkUrl);
  const isLiked = Boolean(likedIds[currentTrack.id]);
  const totalSeconds = Math.max(
    1,
    Math.round((durationMillis || currentTrack.duration * 1000) / 1000)
  );
  const currentSeconds = Math.min(totalSeconds, Math.round(positionMillis / 1000));
  const progress = Math.max(0, Math.min(1, currentSeconds / totalSeconds));

  // Quadratic Bezier curved arc geometry
  const svgW = Math.max(240, arcWidth);
  const svgH = 64;
  const padX = 24;
  const startX = padX;
  const endX = svgW - padX;
  const baseY = 48;
  const ctrlX = svgW / 2;
  const ctrlY = -10;

  const t = progress;
  const thumbX = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
  const thumbY = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * ctrlY + t * t * baseY;

  // Sub-curve up to t for active lime arc
  const c1x = (1 - t) * startX + t * ctrlX;
  const c1y = (1 - t) * baseY + t * ctrlY;

  const handleArcLayout = (e: LayoutChangeEvent) => {
    setArcWidth(Math.max(1, e.nativeEvent.layout.width));
    arcRef.current?.measureInWindow((x) => {
      if (Number.isFinite(x)) setArcPageX(x);
    });
  };

  const handleArcSeekByPageX = (pageX: number, fallbackLocationX: number) => {
    const localX = arcPageX > 0 ? pageX - arcPageX : fallbackLocationX;
    const ratio = Math.max(0, Math.min(1, (localX - padX) / (svgW - padX * 2)));
    seekToSeconds(ratio * totalSeconds);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) =>
        handleArcSeekByPageX(e.nativeEvent.pageX, e.nativeEvent.locationX),
      onPanResponderMove: (e) =>
        handleArcSeekByPageX(e.nativeEvent.pageX, e.nativeEvent.locationX),
    })
  ).current;

  return (
    <ScreenShell>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.circleBtn}>
            <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
          </Pressable>
          <Text style={styles.nowPlayingLabel}>NOW PLAYING</Text>
          <Pressable onPress={() => setShowQueue((v) => !v)} style={styles.circleBtn}>
            <Ionicons
              name={showQueue ? 'musical-notes' : 'ellipsis-horizontal'}
              size={20}
              color={showQueue ? Colors.accent : Colors.textPrimary}
            />
          </Pressable>
        </View>

        {showQueue ? (
          <ScrollView contentContainerStyle={styles.queueContent}>
            <Text style={styles.queueHeader}>Up Next ({queue.length})</Text>
            {queue.map((item, idx) => {
              const active = item.id === currentTrack.id;
              return (
                <View key={item.id} style={styles.queueRow}>
                  <Pressable onPress={() => setQueueAndPlay(queue, idx)} style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.queueTitle, active && { color: Colors.accent }]}
                    >
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.queueSub}>
                      {item.artistName}
                    </Text>
                  </Pressable>
                  {!active && (
                    <Pressable onPress={() => removeFromQueue(item.id)} hitSlop={8}>
                      <Ionicons name="close" size={18} color={Colors.textSecondary} />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.playerBody}
          >
            {/* Rounded Album Artwork */}
            <View style={styles.artworkWrap}>
              {artwork ? (
                <Image source={{ uri: artwork }} style={styles.artwork} />
              ) : (
                <Ionicons name="musical-notes" size={72} color={Colors.accent} />
              )}
            </View>

            {/* Title & Artist */}
            <View style={styles.trackMeta}>
              <Text numberOfLines={1} style={styles.trackTitle}>
                {currentTrack.title}
              </Text>
              <Pressable
                disabled={!currentTrack.artistId}
                onPress={() => {
                  if (currentTrack.artistId) router.push(`/artist/${currentTrack.artistId}`);
                }}
              >
                <Text numberOfLines={1} style={styles.trackArtist}>
                  {currentTrack.artistName}
                </Text>
              </Pressable>
            </View>

            {error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={retryPlayback} style={styles.retryBtn}>
                  <Text style={styles.retryLabel}>Retry</Text>
                </Pressable>
              </View>
            )}

            {/* Curved Arc Progress Slider */}
            <View
              ref={arcRef}
              style={styles.arcWrap}
              onLayout={handleArcLayout}
              {...panResponder.panHandlers}
            >
              <Pressable
                onPress={(e) =>
                  handleArcSeekByPageX(e.nativeEvent.pageX, e.nativeEvent.locationX)
                }
              >
                <Svg width={svgW} height={svgH}>
                  <Path
                    d={`M ${startX} ${baseY} Q ${ctrlX} ${ctrlY} ${endX} ${baseY}`}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth={3.5}
                    fill="none"
                    strokeLinecap="round"
                  />
                  {progress > 0 && (
                    <Path
                      d={`M ${startX} ${baseY} Q ${c1x} ${c1y} ${thumbX} ${thumbY}`}
                      stroke={Colors.accent}
                      strokeWidth={4}
                      fill="none"
                      strokeLinecap="round"
                    />
                  )}
                  <Circle cx={thumbX} cy={thumbY} r={7} fill="#FFFFFF" />
                </Svg>
              </Pressable>

              <View style={styles.arcCenterInfo}>
                <Pressable onPress={() => void toggleLike(currentTrack)} hitSlop={10}>
                  <Ionicons
                    name={isLiked ? 'heart' : 'heart-outline'}
                    size={22}
                    color={isLiked ? Colors.accent : Colors.textSecondary}
                  />
                </Pressable>
                <Text style={styles.timeText}>
                  {formatDuration(currentSeconds)} / {formatDuration(totalSeconds)}
                </Text>
              </View>
            </View>

            {/* Transport Controls */}
            <View style={styles.controlsRow}>
              <Pressable onPress={toggleShuffle} hitSlop={10}>
                <Ionicons
                  name="shuffle"
                  size={22}
                  color={shuffle ? Colors.accent : Colors.textSecondary}
                />
              </Pressable>

              <Pressable onPress={previousTrack} hitSlop={10}>
                <Ionicons name="play-skip-back" size={28} color={Colors.textPrimary} />
              </Pressable>

              <View style={styles.playOuterRing}>
                <Pressable onPress={togglePlayPause} style={styles.playBtn}>
                  {isBuffering ? (
                    <ActivityIndicator color={Colors.accentDark} size="small" />
                  ) : (
                    <Ionicons
                      name={isPlaying ? 'pause' : 'play'}
                      size={30}
                      color={Colors.accentDark}
                    />
                  )}
                </Pressable>
              </View>

              <Pressable onPress={nextTrack} hitSlop={10}>
                <Ionicons name="play-skip-forward" size={28} color={Colors.textPrimary} />
              </Pressable>

              <Pressable onPress={cycleRepeatMode} hitSlop={10} style={styles.repeatBtn}>
                <Ionicons
                  name="repeat"
                  size={22}
                  color={repeatMode !== 'off' ? Colors.accent : Colors.textSecondary}
                />
                {repeatMode === 'one' && <Text style={styles.repeatBadge}>1</Text>}
              </Pressable>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nowPlayingLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: Colors.textSecondary,
  },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: Colors.textSecondary, fontSize: 15 },
  playerBody: { flexGrow: 1, justifyContent: 'space-between', paddingBottom: 24, paddingTop: 6, gap: 12 },
  artworkWrap: {
    width: '100%',
    aspectRatio: 1.05,
    maxHeight: 320,
    alignSelf: 'center',
    borderRadius: 28,
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artwork: { width: '100%', height: '100%' },
  trackMeta: { alignItems: 'center', gap: 4, paddingHorizontal: 12 },
  trackTitle: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  trackArtist: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderRadius: 10,
    padding: 10,
  },
  errorText: { color: Colors.danger, fontSize: 12, flex: 1 },
  retryBtn: {
    backgroundColor: Colors.danger,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  retryLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },
  arcWrap: { alignItems: 'center' },
  arcCenterInfo: { alignItems: 'center', gap: 4, marginTop: -8 },
  timeText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  playOuterRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(194, 238, 43, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  repeatBtn: { position: 'relative' },
  repeatBadge: {
    position: 'absolute',
    right: -4,
    top: -4,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
  },
  queueContent: { paddingVertical: 12, gap: 12 },
  queueHeader: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  queueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  queueTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  queueSub: { fontSize: 12, color: Colors.textSecondary },
});
