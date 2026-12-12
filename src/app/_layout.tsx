import React, { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationBar } from 'expo-navigation-bar';
import * as SystemUI from 'expo-system-ui';
import { Stack, router, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { AppThemeProvider, useAppTheme, useThemePreference } from '@/theme/ThemeContext';
import { useStackTransitionOptions } from '@/theme/navigation';
import { BrandColors } from '@/theme/tokens';
import { queryClient } from '@/services/queryClient';
import { useAuthStore } from '@/store/authStore';
import { ToastBanner } from '@/components/ui/ToastBanner';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AuthNavigationGate() {
  const theme = useAppTheme();
  const { isHydrated: isThemeHydrated } = useThemePreference();
  const {
    stackScreenOptions,
    rootFadeOptions,
    modalOptions,
    pushReplaceOptions,
  } = useStackTransitionOptions();
  const segments = useSegments();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const restoreSession = useAuthStore((s) => s.restoreSession);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    if (status === 'restoring' || !isThemeHydrated) return;

    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(auth)';
    const authLeaf = (segments as string[])[1];
    const isPublicRoute = (firstSegment as string) === 'legal';

    if (firstSegment && (firstSegment as string) !== 'index') {
      SplashScreen.hideAsync().catch(() => {});
    }

    if (isPublicRoute) {
      return;
    }

    if (status === 'unauthenticated') {
      if (!inAuthGroup || authLeaf === 'email-verification' || authLeaf === 'initial-setup') {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    if (status === 'pending_verification') {
      if (!inAuthGroup || authLeaf !== 'email-verification') {
        router.replace('/(auth)/email-verification');
      }
      return;
    }

    if (status === 'authenticated' && user) {
      if (!user.emailVerified) {
        if (!inAuthGroup || authLeaf !== 'email-verification') {
          router.replace('/(auth)/email-verification');
        }
        return;
      }

      if (!user.onboardingCompleted) {
        if (!inAuthGroup || authLeaf !== 'initial-setup') {
          router.replace('/(auth)/initial-setup');
        }
        return;
      }

      if (inAuthGroup || !firstSegment) {
        router.replace('/(tabs)/home');
      }
    }
  }, [status, user, segments, isThemeHydrated]);

  const onSplashRoute = !segments[0] || (segments[0] as string) === 'index';
  const rootBackground = onSplashRoute ? BrandColors.splashBackground : theme.background;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(rootBackground).catch(() => {});

    if (Platform.OS === 'android') {
      try {
        const navBarStyle = onSplashRoute
          ? 'light'
          : theme.mode === 'dark'
            ? 'light'
            : 'dark';
        NavigationBar.setStyle(navBarStyle);
      } catch {
        // Ignore on devices/emulators that restrict navigation bar styling
      }
    }
  }, [onSplashRoute, rootBackground, theme.mode]);

  return (
    <View style={{ flex: 1, backgroundColor: rootBackground }}>
      <StatusBar style={onSplashRoute ? 'light' : theme.mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen
          name="index"
          options={{
            animation: 'none',
            contentStyle: { backgroundColor: BrandColors.splashBackground },
          }}
        />
        <Stack.Screen name="(auth)" options={rootFadeOptions} />
        <Stack.Screen name="(tabs)" options={rootFadeOptions} />
        <Stack.Screen name="gifts/index" />
        <Stack.Screen name="gift/capture" options={modalOptions} />
        <Stack.Screen name="gift/add" options={pushReplaceOptions} />
        <Stack.Screen name="gift/[id]" />
        <Stack.Screen name="gift/edit/[id]" />
        <Stack.Screen name="money/index" />
        <Stack.Screen name="money/add" />
        <Stack.Screen name="money/[id]" />
        <Stack.Screen name="money/edit/[id]" />
        <Stack.Screen name="search" />
        <Stack.Screen name="occasions/index" />
        <Stack.Screen name="occasions/[id]" />
        <Stack.Screen name="occasions/manage" options={modalOptions} />
        <Stack.Screen name="family/index" />
        <Stack.Screen name="senders/index" />
        <Stack.Screen name="senders/[id]" />
        <Stack.Screen name="settings/edit-profile" />
        <Stack.Screen name="settings/appearance" />
        <Stack.Screen name="settings/account" />
        <Stack.Screen name="settings/help" />
        <Stack.Screen name="legal" />
      </Stack>
      <ToastBanner />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AppThemeProvider>
            <AuthNavigationGate />
          </AppThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
