import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/theme/colors';
import { AudioPlayerProvider } from '@/components/AudioPlayerProvider';
import { useAuthStore } from '@/store/useAuthStore';

export default function RootLayout() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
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
  );
}
