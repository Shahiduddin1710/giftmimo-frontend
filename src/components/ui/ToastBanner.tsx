import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeContext';
import { useToastStore } from '@/store/toastStore';
import { Radius, Shadows, Spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export function ToastBanner() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { visible, message, tone, hideToast } = useToastStore();

  if (!visible || !message) return null;

  const bg =
    tone === 'error'
      ? theme.error
      : tone === 'success'
        ? theme.success
        : theme.onBackground;

  const fg =
    tone === 'error'
      ? theme.onError
      : tone === 'success'
        ? theme.onSuccess
        : theme.background;

  const iconName =
    tone === 'error'
      ? 'error-outline'
      : tone === 'success'
        ? 'check-circle-outline'
        : 'info-outline';

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { bottom: Math.max(insets.bottom, Spacing.lg) + 72 },
      ]}
    >
      <Pressable
        onPress={hideToast}
        style={[styles.pill, Shadows.modal, { backgroundColor: bg }]}
      >
        <MaterialIcons name={iconName} size={18} color={fg} />
        <AppText variant="labelMd" color={fg} style={styles.text}>
          {message}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: Spacing.pageMargin,
    right: Spacing.pageMargin,
    zIndex: 100,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.default,
    maxWidth: 420,
  },
  text: {
    flexShrink: 1,
  },
});
