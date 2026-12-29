import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { AudioPlayerProvider } from '@/components/AudioPlayerProvider';
import { useAuthStore } from '@/store/useAuthStore';

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <View style={styles.errorWrap}>
          <ScrollView contentContainerStyle={styles.errorBox}>
            <Text style={styles.errorTitle}>SoundFlow Error</Text>
            <Text style={styles.errorMsg}>{this.state.error.message}</Text>
          </ScrollView>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);
  useFonts(Ionicons.font);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <RootErrorBoundary>
      <AudioPlayerProvider>
        <StatusBar style="light" backgroundColor={Colors.background} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="artist/[id]" />
          <Stack.Screen name="album/[id]" />
          <Stack.Screen name="liked" />
          <Stack.Screen name="playlist/[id]" />
          <Stack.Screen name="player" options={{ presentation: 'modal' }} />
        </Stack>
      </AudioPlayerProvider>
    </RootErrorBoundary>
  );
}

const styles = StyleSheet.create({
  errorWrap: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    padding: 24,
  },
  errorBox: { gap: 10 },
  errorTitle: { color: Colors.danger, fontSize: 18, fontWeight: '700' },
  errorMsg: { color: Colors.textPrimary, fontSize: 13 },
});
