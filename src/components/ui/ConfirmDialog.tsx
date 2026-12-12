import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Shadows, Spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { AppButton } from './AppButton';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const theme = useAppTheme();
  const reducedMotion = useReducedMotion();
  const { width, fontScale } = useWindowDimensions();
  const stackActions = fontScale >= 1.35 || (width < 340 && fontScale > 1.15);
  const scale = useSharedValue(reducedMotion ? 1 : 0.94);

  useEffect(() => {
    if (!visible) {
      scale.value = reducedMotion ? 1 : 0.94;
      return;
    }
    if (reducedMotion) {
      scale.value = 1;
      return;
    }
    scale.value = 0.94;
    scale.value = withTiming(1, {
      duration: 200,
      easing: Easing.out(Easing.cubic),
    });
  }, [reducedMotion, scale, visible]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={loading ? undefined : onCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: theme.backdrop }]}
          onPress={loading ? undefined : onCancel}
        />
        <Animated.View
          style={[
            styles.card,
            Shadows.modal,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
            cardAnimatedStyle,
          ]}
        >
          <AppText variant="titleLg">{title}</AppText>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
            {message}
          </AppText>
          <View style={stackActions ? styles.actionsStacked : styles.actionsRow}>
            <AppButton
              label={cancelLabel}
              variant="secondary"
              disabled={loading}
              onPress={onCancel}
              style={stackActions ? styles.btnStacked : styles.btnRow}
              contentStyle={styles.btnContent}
              fullWidth={stackActions}
            />
            <AppButton
              label={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              loading={loading}
              onPress={onConfirm}
              style={stackActions ? styles.btnStacked : styles.btnRow}
              contentStyle={styles.btnContent}
              fullWidth={stackActions}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  actionsStacked: {
    flexDirection: 'column-reverse',
    alignItems: 'stretch',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  btnRow: {
    flex: 1,
    minWidth: 0,
  },
  btnStacked: {
    alignSelf: 'stretch',
  },
  btnContent: {
    paddingHorizontal: Spacing.sm,
  },
});
