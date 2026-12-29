import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/theme/colors';

export function ScreenShell({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient
      colors={[Colors.backgroundTop, Colors.backgroundMid, Colors.background]}
      locations={[0, 0.35, 1]}
      style={styles.gradient}
    >
      <View style={styles.inner}>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
});
