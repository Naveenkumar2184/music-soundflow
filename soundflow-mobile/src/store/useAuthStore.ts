import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';
import { API_BASE_URL, registerAuthTokenProvider } from '@/services/api';

const STORAGE_KEY = 'soundflow_auth_session';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  role: string;
}

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  loginWithGoogleIdToken: (idToken: string) => Promise<void>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

async function saveSession(session: StoredSession | null) {
  const raw = session ? JSON.stringify(session) : null;
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (raw) window.localStorage.setItem(STORAGE_KEY, raw);
      else window.localStorage.removeItem(STORAGE_KEY);
    }
    return;
  }
  if (raw) await SecureStore.setItemAsync(STORAGE_KEY, raw);
  else await SecureStore.deleteItemAsync(STORAGE_KEY);
}

async function loadSession(): Promise<StoredSession | null> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      raw = typeof window !== 'undefined' ? window.localStorage?.getItem(STORAGE_KEY) ?? null : null;
    } else {
      raw = await SecureStore.getItemAsync(STORAGE_KEY);
    }
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => {
  registerAuthTokenProvider(() => get().accessToken);

  return {
    accessToken: null,
    refreshToken: null,
    user: null,
    hydrated: false,

    hydrate: async () => {
      const session = await loadSession();
      if (session) {
        set({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user,
          hydrated: true,
        });
      } else {
        set({ hydrated: true });
      }
    },

    loginWithGoogleIdToken: async (idToken: string) => {
      const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      if (!res.ok) {
        throw new Error('Google sign-in failed');
      }
      const data = (await res.json()) as StoredSession;
      await saveSession(data);
      set({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: data.user,
      });
    },

    refreshSession: async () => {
      const currentRefresh = get().refreshToken;
      if (!currentRefresh) return false;
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: currentRefresh }),
        });
        if (!res.ok) {
          await get().logout();
          return false;
        }
        const data = (await res.json()) as StoredSession;
        await saveSession(data);
        set({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          user: data.user,
        });
        return true;
      } catch {
        return false;
      }
    },

    logout: async () => {
      const currentRefresh = get().refreshToken;
      if (currentRefresh) {
        fetch(`${API_BASE_URL}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: currentRefresh }),
        }).catch(() => {});
      }
      await saveSession(null);
      set({ accessToken: null, refreshToken: null, user: null });
    },
  };
});
