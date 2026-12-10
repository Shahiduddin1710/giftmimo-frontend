import { Platform, TurboModuleRegistry } from 'react-native';
import { create } from 'zustand';
import { AuthTokens, PendingVerification, User } from '@/types/api';
import { authApi, usersApi } from '@/services/giftmimoApi';
import { onSessionRevoked } from '@/services/apiClient';
import { secureTokenStorage } from '@/services/secureStorage';
import { queryClient } from '@/services/queryClient';

export type AuthStatus =
  | 'restoring'
  | 'authenticated'
  | 'pending_verification'
  | 'unauthenticated';

interface StartPendingInput {
  email: string;
  verificationToken: string;
  retryAfterSeconds?: number;
}

interface AuthState {
  status: AuthStatus;
  user: User | null;
  pendingVerification: PendingVerification | null;
  restoreSession: () => Promise<void>;
  startPendingVerification: (pending: StartPendingInput) => Promise<void>;
  clearPendingVerification: () => Promise<void>;
  setSession: (user: User, tokens: AuthTokens) => Promise<void>;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
  clearLocalSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'restoring',
  user: null,
  pendingVerification: null,

  restoreSession: async () => {
    try {
      const [accessToken, refreshToken, pending] = await Promise.all([
        secureTokenStorage.getAccessToken(),
        secureTokenStorage.getRefreshToken(),
        secureTokenStorage.getPendingVerification(),
      ]);

      if (accessToken || refreshToken) {
        try {
          const res = await usersApi.getMe();
          if (res.data.user.emailVerified) {
            await secureTokenStorage.clearPendingVerification();
            set({
              status: 'authenticated',
              user: res.data.user,
              pendingVerification: null,
            });
            return;
          }
        } catch {
          await secureTokenStorage.clearTokens();
        }
      }

      if (pending) {
        set({
          status: 'pending_verification',
          user: null,
          pendingVerification: pending,
        });
        return;
      }

      set({ status: 'unauthenticated', user: null, pendingVerification: null });
    } catch {
      await secureTokenStorage.clearTokens();
      set({ status: 'unauthenticated', user: null, pendingVerification: null });
    }
  },

  startPendingVerification: async ({ email, verificationToken, retryAfterSeconds = 0 }) => {
    const pending: PendingVerification = {
      email,
      verificationToken,
      resendAvailableAt: Date.now() + retryAfterSeconds * 1000,
    };
    await secureTokenStorage.clearTokens();
    await secureTokenStorage.savePendingVerification(pending);
    set({
      status: 'pending_verification',
      user: null,
      pendingVerification: pending,
    });
  },

  clearPendingVerification: async () => {
    await secureTokenStorage.clearPendingVerification();
    set({ status: 'unauthenticated', user: null, pendingVerification: null });
  },

  setSession: async (user, tokens) => {
    await Promise.all([
      secureTokenStorage.saveTokens(tokens.accessToken, tokens.refreshToken),
      secureTokenStorage.clearPendingVerification(),
    ]);
    set({
      status: 'authenticated',
      user,
      pendingVerification: null,
    });
  },

  setUser: (user) => {
    set({ user });
  },

  logout: async () => {
    try {
      const refreshToken = await secureTokenStorage.getRefreshToken();
      await authApi.logout(refreshToken).catch(() => {});
      if (Platform.OS !== 'web' && TurboModuleRegistry.get('RNGoogleSignin')) {
        const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
        await GoogleSignin.signOut().catch(() => {});
      }
    } finally {
      await Promise.all([
        secureTokenStorage.clearTokens(),
        secureTokenStorage.clearPendingVerification(),
      ]);
      queryClient.clear();
      set({ status: 'unauthenticated', user: null, pendingVerification: null });
    }
  },

  clearLocalSession: async () => {
    await Promise.all([
      secureTokenStorage.clearTokens(),
      secureTokenStorage.clearPendingVerification(),
    ]);
    queryClient.clear();
    set({ status: 'unauthenticated', user: null, pendingVerification: null });
  },
}));

onSessionRevoked(() => {
  void useAuthStore.getState().clearLocalSession();
});
