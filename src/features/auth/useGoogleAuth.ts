import { useEffect, useRef, useState } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';
import { ENV } from '@/config/env';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';

function hasNativeGoogleSignin(): boolean {
  return Platform.OS !== 'web' && Boolean(TurboModuleRegistry.get('RNGoogleSignin'));
}

export function useGoogleAuth() {
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useToastStore((s) => s.showToast);
  const [loading, setLoading] = useState(false);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (!ENV.GOOGLE_WEB_CLIENT_ID || !hasNativeGoogleSignin()) return;

    void import('@react-native-google-signin/google-signin').then(({ GoogleSignin }) => {
      GoogleSignin.configure({
        webClientId: ENV.GOOGLE_WEB_CLIENT_ID,
        offlineAccess: false,
      });
    });
  }, []);

  const startGoogleSignIn = async () => {
    if (inFlightRef.current) return;

    if (!ENV.GOOGLE_WEB_CLIENT_ID) {
      showToast(
        'Google Sign-In requires EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to be configured.',
        'info'
      );
      return;
    }

    if (!hasNativeGoogleSignin()) {
      showToast(
        'Native Google Sign-In requires an Android development or release build.',
        'info'
      );
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    try {
      const {
        GoogleSignin,
        isCancelledResponse,
        isSuccessResponse,
      } = await import('@react-native-google-signin/google-signin');

      GoogleSignin.configure({
        webClientId: ENV.GOOGLE_WEB_CLIENT_ID,
        offlineAccess: false,
      });

      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      await GoogleSignin.signOut().catch(() => {});

      const response = await GoogleSignin.signIn();
      if (isCancelledResponse(response)) {
        return;
      }

      const idToken = isSuccessResponse(response) ? response.data.idToken : null;
      if (!idToken) {
        showToast('Google sign-in failed. Please try again.', 'error');
        return;
      }

      const authRes = await authApi.googleSignIn(idToken);
      await setSession(authRes.data.user, authRes.data.tokens);
    } catch (err) {
      const mod = await import('@react-native-google-signin/google-signin').catch(() => null);
      if (mod && mod.isErrorWithCode(err)) {
        if (
          err.code === mod.statusCodes.SIGN_IN_CANCELLED ||
          err.code === mod.statusCodes.IN_PROGRESS
        ) {
          return;
        }
        if (err.code === mod.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          showToast('Google Play Services not available on this device.', 'error');
          return;
        }
      }

      if (err instanceof ApiClientError) {
        showToast(err.message, 'error');
        return;
      }

      showToast('Google sign-in failed. Please try again.', 'error');
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  return {
    loading,
    startGoogleSignIn,
    isConfigured: Boolean(ENV.GOOGLE_WEB_CLIENT_ID),
  };
}
