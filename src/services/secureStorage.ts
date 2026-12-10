import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { PendingVerification } from '@/types/api';

const ACCESS_TOKEN_KEY = 'giftmimo_access_token';
const REFRESH_TOKEN_KEY = 'giftmimo_refresh_token';
const PENDING_VERIFICATION_KEY = 'giftmimo_pending_verification';

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const secureTokenStorage = {
  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, accessToken),
      setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  async getAccessToken(): Promise<string | null> {
    return getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken(): Promise<string | null> {
    return getItem(REFRESH_TOKEN_KEY);
  },
  async clearTokens(): Promise<void> {
    await Promise.all([
      deleteItem(ACCESS_TOKEN_KEY),
      deleteItem(REFRESH_TOKEN_KEY),
    ]);
  },
  async savePendingVerification(pending: PendingVerification): Promise<void> {
    await setItem(PENDING_VERIFICATION_KEY, JSON.stringify(pending));
  },
  async getPendingVerification(): Promise<PendingVerification | null> {
    const raw = await getItem(PENDING_VERIFICATION_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as PendingVerification;
      if (parsed && typeof parsed.email === 'string' && typeof parsed.verificationToken === 'string') {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },
  async clearPendingVerification(): Promise<void> {
    await deleteItem(PENDING_VERIFICATION_KEY);
  },
};
