import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveDevApiUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host) {
      return `http://${host}:5000/api/v1`;
    }
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api/v1';
  }
  return 'http://localhost:5000/api/v1';
}

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export const ENV = {
  API_BASE_URL: configuredApiUrl || (__DEV__ ? resolveDevApiUrl() : ''),
  GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() || '',
  GOOGLE_ANDROID_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || '',
  get isGoogleConfigured(): boolean {
    return Boolean(this.GOOGLE_WEB_CLIENT_ID || this.GOOGLE_ANDROID_CLIENT_ID);
  },
} as const;
