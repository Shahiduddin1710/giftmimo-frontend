import React, { useMemo } from 'react';
import { Platform } from 'react-native';
import { Href, Stack, router } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeContext';

type StackScreenOptions = Exclude<
  React.ComponentProps<typeof Stack>['screenOptions'],
  ((...args: never[]) => unknown) | undefined
>;

/**
 * Refined transition timing (280–350ms window) inspired by OxygenOS Settings.
 * On Android API 33+, native `default` uses `fast_out_extra_slow_in` (~300–350ms perceived settle)
 * with subtle horizontal translation, opacity crossfade, and native predictive back support.
 * On Android < 33, `ios_from_right` delivers smooth horizontal slide + background depth parallax.
 */
export const TRANSITION_DURATION_MS = 310;
export const ROOT_FADE_DURATION_MS = 280;
const NAV_TAP_LOCK_MS = 320;

let lastNavTimestamp = 0;

function acquireNavLock(): boolean {
  const now = Date.now();
  if (now - lastNavTimestamp < NAV_TAP_LOCK_MS) {
    return false;
  }
  lastNavTimestamp = now;
  return true;
}

/**
 * Immediately navigates forward on the first tap and ignores duplicate taps
 * during the active transition window to prevent stacked duplicate screens.
 */
export function safePush(href: Href): void {
  if (!acquireNavLock()) return;
  router.push(href);
}

/**
 * Immediately replaces the current route while guarding rapid duplicate triggers.
 */
export function safeReplace(href: Href): void {
  if (!acquireNavLock()) return;
  router.replace(href);
}

/**
 * Safely pops the current stack screen (falling back to Home when needed),
 * preventing double-pop from rapid consecutive back taps.
 */
export function safeBack(fallback: Href = '/(tabs)/home'): void {
  if (!acquireNavLock()) return;
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}

function getPushStackAnimation(reducedMotion: boolean): StackScreenOptions['animation'] {
  if (reducedMotion) return 'none';
  if (Platform.OS === 'android') {
    const apiLevel = Number(Platform.Version);
    return Number.isFinite(apiLevel) && apiLevel >= 33 ? 'default' : 'ios_from_right';
  }
  return 'default';
}

export interface StackTransitionPresets {
  stackScreenOptions: StackScreenOptions;
  rootFadeOptions: StackScreenOptions;
  modalOptions: StackScreenOptions;
  pushReplaceOptions: StackScreenOptions;
}

/**
 * Centralized, theme- and accessibility-aware native stack transition presets.
 */
export function useStackTransitionOptions(): StackTransitionPresets {
  const theme = useAppTheme();
  const reducedMotion = useReducedMotion();

  return useMemo(() => {
    const pushAnimation = getPushStackAnimation(reducedMotion);
    const modalAnimation: StackScreenOptions['animation'] = reducedMotion
      ? 'none'
      : Platform.OS === 'ios'
        ? 'slide_from_bottom'
        : 'fade_from_bottom';

    const baseContentStyle = { backgroundColor: theme.background };

    const stackScreenOptions: StackScreenOptions = {
      headerShown: false,
      contentStyle: baseContentStyle,
      animation: pushAnimation,
      gestureEnabled: true,
      statusBarAnimation: reducedMotion ? 'none' : 'fade',
      ...(Platform.OS === 'ios' ? { animationDuration: TRANSITION_DURATION_MS } : {}),
    };

    const rootFadeOptions: StackScreenOptions = {
      animation: reducedMotion ? 'none' : 'fade',
      contentStyle: baseContentStyle,
      ...(Platform.OS === 'ios' ? { animationDuration: ROOT_FADE_DURATION_MS } : {}),
    };

    const modalOptions: StackScreenOptions = {
      presentation: 'modal',
      animation: modalAnimation,
      contentStyle: baseContentStyle,
      gestureEnabled: true,
      ...(Platform.OS === 'ios' ? { animationDuration: TRANSITION_DURATION_MS } : {}),
    };

    const pushReplaceOptions: StackScreenOptions = {
      animation: pushAnimation,
      animationTypeForReplace: 'push',
      contentStyle: baseContentStyle,
    };

    return {
      stackScreenOptions,
      rootFadeOptions,
      modalOptions,
      pushReplaceOptions,
    };
  }, [reducedMotion, theme.background]);
}
