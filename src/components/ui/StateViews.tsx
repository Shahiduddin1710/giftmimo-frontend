import React, { useEffect } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { AppButton } from './AppButton';

interface EmptyStateProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.softLavender }]}>
        <MaterialIcons name={icon} size={30} color={theme.primaryAccent} />
      </View>
      <View style={styles.textBlock}>
        <AppText variant="titleMd" style={{ textAlign: 'center' }}>
          {title}
        </AppText>
        <AppText
          variant="bodyMd"
          color={theme.onSurfaceVariant}
          style={{ textAlign: 'center' }}
        >
          {message}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <AppButton
          label={actionLabel}
          onPress={onAction}
          fullWidth={false}
          style={styles.cta}
        />
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = 'Unable to load right now',
  message,
  onRetry,
  retryLabel = 'Try again',
}: ErrorStateProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: theme.surfaceVariant }]}>
        <MaterialIcons name="cloud-off" size={28} color={theme.error} />
      </View>
      <View style={styles.textBlock}>
        <AppText variant="titleMd" style={{ textAlign: 'center' }}>
          {title}
        </AppText>
        <AppText
          variant="bodyMd"
          color={theme.onSurfaceVariant}
          style={{ textAlign: 'center' }}
        >
          {message}
        </AppText>
      </View>
      {onRetry ? (
        <AppButton
          label={retryLabel}
          variant="secondary"
          icon="refresh"
          onPress={onRetry}
          fullWidth={false}
          style={styles.cta}
        />
      ) : null}
    </View>
  );
}

/**
 * UI-thread subtle skeleton shimmer block honoring Reduce Motion accessibility settings.
 */
export function SkeletonBlock({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useAppTheme();
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.85;
      return;
    }
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 700, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 700, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[{ backgroundColor: theme.surfaceVariant }, style, animatedStyle]}
    />
  );
}

export function GiftGridSkeleton({ count = 4 }: { count?: number }) {
  const theme = useAppTheme();
  const items = Array.from({ length: count });

  return (
    <View style={styles.grid}>
      {items.map((_, index) => (
        <View
          key={index}
          style={[
            styles.skeletonCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <SkeletonBlock style={styles.skeletonPhoto} />
          <View style={styles.skeletonBody}>
            <SkeletonBlock style={styles.skeletonLineLg} />
            <SkeletonBlock style={styles.skeletonLineSm} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function CardListSkeleton({ count = 4 }: { count?: number }) {
  const theme = useAppTheme();
  const items = Array.from({ length: count });

  return (
    <View style={styles.listStack}>
      {items.map((_, index) => (
        <View
          key={index}
          style={[
            styles.listSkeletonCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <SkeletonBlock style={styles.listAvatar} />
          <View style={styles.listLines}>
            <SkeletonBlock style={styles.skeletonLineLg} />
            <SkeletonBlock style={styles.skeletonLineSm} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function GiftDetailSkeleton() {
  const theme = useAppTheme();
  return (
    <View style={styles.detailWrap}>
      <SkeletonBlock style={styles.detailHeroSquare} />
      <View style={styles.detailLines}>
        <SkeletonBlock style={[styles.skeletonLineLg, { height: 26, width: '65%' }]} />
        <SkeletonBlock style={[styles.skeletonLineSm, { height: 18, width: '42%' }]} />
        <View
          style={[
            styles.detailCardBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <SkeletonBlock style={[styles.skeletonLineLg, { width: '55%' }]} />
          <SkeletonBlock style={[styles.skeletonLineSm, { width: '70%' }]} />
        </View>
      </View>
    </View>
  );
}

export function MoneyDetailSkeleton() {
  const theme = useAppTheme();
  return (
    <View style={styles.detailLines}>
      <SkeletonBlock style={styles.moneyHeroSkeleton} />
      <View
        style={[
          styles.detailCardBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <SkeletonBlock style={[styles.skeletonLineLg, { width: '60%' }]} />
        <SkeletonBlock style={[styles.skeletonLineSm, { width: '45%' }]} />
        <SkeletonBlock style={[styles.skeletonLineLg, { width: '75%' }]} />
      </View>
    </View>
  );
}

export function OccasionDetailSkeleton() {
  return (
    <View style={styles.detailLines}>
      <SkeletonBlock style={styles.moneyHeroSkeleton} />
      <GiftGridSkeleton count={4} />
    </View>
  );
}

export function FormSkeleton() {
  return (
    <View style={styles.detailLines}>
      <SkeletonBlock style={{ height: 52, borderRadius: Radius.default }} />
      <SkeletonBlock style={{ height: 52, borderRadius: Radius.default }} />
      <SkeletonBlock style={{ height: 52, borderRadius: Radius.default }} />
      <SkeletonBlock style={{ height: 96, borderRadius: Radius.default }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: Spacing.xs,
    maxWidth: 280,
  },
  cta: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  skeletonCard: {
    width: '48%',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  skeletonPhoto: {
    width: '100%',
    aspectRatio: 1,
  },
  skeletonBody: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  skeletonLineLg: {
    height: 14,
    borderRadius: 4,
    width: '75%',
  },
  skeletonLineSm: {
    height: 12,
    borderRadius: 4,
    width: '50%',
  },
  listStack: {
    gap: Spacing.md,
  },
  listSkeletonCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  listAvatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.default,
  },
  listLines: {
    flex: 1,
    gap: Spacing.sm,
  },
  detailWrap: {
    gap: Spacing.lg,
    paddingHorizontal: Spacing.pageMargin,
  },
  detailHeroSquare: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radius.md,
  },
  detailLines: {
    gap: Spacing.lg,
    padding: Spacing.pageMargin,
  },
  detailCardBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  moneyHeroSkeleton: {
    height: 124,
    borderRadius: Radius.md,
  },
});
