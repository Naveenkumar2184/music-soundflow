import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/colors';
import { MiniPlayer } from '@/components/MiniPlayer';

function TabIcon({
  name,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  focused: boolean;
}) {
  return (
    <View style={[styles.iconPill, focused && styles.iconPillActive]}>
      <Ionicons
        name={name}
        size={21}
        color={focused ? Colors.accentDark : Colors.textSecondary}
      />
    </View>
  );
}

export default function TabsLayout() {
  return (
    <View style={styles.root}>
      <View style={styles.shell}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarShowLabel: false,
            tabBarStyle: styles.tabBar,
            tabBarItemStyle: styles.tabBarItem,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarIcon: ({ focused }) => (
                <TabIcon name={focused ? 'home' : 'home-outline'} focused={focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="search"
            options={{
              title: 'Search',
              tabBarIcon: ({ focused }) => (
                <TabIcon name={focused ? 'search' : 'search-outline'} focused={focused} />
              ),
            }}
          />
          <Tabs.Screen
            name="library"
            options={{
              title: 'Your Library',
              tabBarIcon: ({ focused }) => (
                <TabIcon name={focused ? 'heart' : 'heart-outline'} focused={focused} />
              ),
            }}
          />
        </Tabs>

        <View style={styles.miniPlayerWrap}>
          <MiniPlayer />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
  },
  tabBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 18,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(20, 26, 14, 0.96)',
    borderTopWidth: 1,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingBottom: 0,
    paddingTop: 0,
    elevation: 12,
  },
  tabBarItem: {
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPill: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillActive: {
    backgroundColor: Colors.accent,
  },
  miniPlayerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 86,
    zIndex: 100,
    elevation: 20,
  },
});
