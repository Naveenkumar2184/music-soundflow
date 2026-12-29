import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { useAuthStore } from '@/store/useAuthStore';
import { useLibraryStore } from '@/store/useLibraryStore';

WebBrowser.maybeCompleteAuthSession();

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';

export function GoogleSignInCard() {
  const { user, loginWithGoogleIdToken, logout } = useAuthStore();
  const { refreshLibrary } = useLibraryStore();
  const [signingIn, setSigningIn] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: WEB_CLIENT_ID || 'not-configured',
    androidClientId: ANDROID_CLIENT_ID || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        setSigningIn(true);
        loginWithGoogleIdToken(idToken)
          .then(() => refreshLibrary())
          .catch((err: unknown) => {
            Alert.alert('Sign-In Failed', err instanceof Error ? err.message : 'Unable to sign in');
          })
          .finally(() => setSigningIn(false));
      }
    }
  }, [response, loginWithGoogleIdToken, refreshLibrary]);

  const handlePress = () => {
    if (!WEB_CLIENT_ID && !ANDROID_CLIENT_ID) {
      Alert.alert(
        'Google OAuth Setup',
        'Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in soundflow-mobile/.env and GOOGLE_CLIENT_ID in soundflow-backend.'
      );
      return;
    }
    void promptAsync();
  };

  if (user) {
    return (
      <View style={styles.card}>
        <View style={[styles.iconBox, { backgroundColor: Colors.elevated }]}>
          <Ionicons name="person" size={20} color={Colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{user.name}</Text>
          <Text style={styles.cardSub}>{user.email}</Text>
        </View>
        <Pressable onPress={() => void logout()} hitSlop={8}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={signingIn || (!request && Boolean(WEB_CLIENT_ID))}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.78 }]}
    >
      <View style={[styles.iconBox, { backgroundColor: Colors.accentSoft }]}>
        {signingIn ? (
          <ActivityIndicator size="small" color={Colors.accent} />
        ) : (
          <Ionicons name="logo-google" size={20} color={Colors.accent} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>Sign in with Google</Text>
        <Text style={styles.cardSub}>
          Sync liked songs, playlists, and listening history
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  signOutText: { color: Colors.danger, fontSize: 12, fontWeight: '700' },
});
