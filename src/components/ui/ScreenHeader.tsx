import React from 'react';
import { StyleSheet, View } from 'react-native';
import { safeBack } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Spacing } from '@/theme/tokens';
import { IconButton } from './AppButton';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  bordered?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  rightSlot,
  bordered = false,
}: ScreenHeaderProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
          borderBottomWidth: bordered ? 1 : 0,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.left}>
        {showBack ? (
          <IconButton
            icon="arrow-back"
            accessibilityLabel="Go back"
            onPress={onBack ?? (() => safeBack())}
          />
        ) : null}
        {title ? (
          <View style={styles.titleWrap}>
            <AppText variant="titleLg" numberOfLines={1}>
              {title}
            </AppText>
            {subtitle ? (
              <AppText variant="labelSm" color={theme.onSurfaceVariant} numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>

      {rightSlot ? <View style={styles.right}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: ComponentDimensions.headerIconSize + Spacing.sm + Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  titleWrap: {
    flex: 1,
    gap: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
