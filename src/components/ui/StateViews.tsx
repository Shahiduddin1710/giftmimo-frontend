import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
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
}

export function ErrorState({
  title = 'Unable to load right now',
  message,
  onRetry,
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
          label="Try again"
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
          <View
            style={[
              styles.skeletonPhoto,
              { backgroundColor: theme.surfaceVariant },
            ]}
          />
          <View style={styles.skeletonBody}>
            <View
              style={[
                styles.skeletonLineLg,
                { backgroundColor: theme.surfaceVariant },
              ]}
            />
            <View
              style={[
                styles.skeletonLineSm,
                { backgroundColor: theme.surfaceVariant },
              ]}
            />
          </View>
        </View>
      ))}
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
});
