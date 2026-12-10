import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Radius, Spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof MaterialIcons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
  accessibilityLabel?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  fullWidth = true,
  accessibilityLabel,
}: AppButtonProps) {
  const theme = useAppTheme();
  const isDisabled = disabled || loading;

  const getColors = (pressed: boolean) => {
    switch (variant) {
      case 'primary':
        return {
          bg: pressed ? theme.primaryDark : theme.primary,
          fg: theme.onPrimary,
          border: 'transparent',
        };
      case 'secondary':
        return {
          bg: pressed ? theme.surfaceVariant : theme.surface,
          fg: theme.onSurface,
          border: theme.border,
        };
      case 'danger':
        return {
          bg: pressed ? theme.errorDark : theme.error,
          fg: theme.onError,
          border: 'transparent',
        };
      case 'ghost':
        return {
          bg: pressed ? theme.surfaceVariant : 'transparent',
          fg: theme.primaryAccent,
          border: 'transparent',
        };
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => {
        const colors = getColors(pressed && !isDisabled);
        return [
          styles.base,
          {
            backgroundColor: colors.bg,
            borderColor: colors.border,
            borderWidth: variant === 'secondary' ? 1 : 0,
            opacity: isDisabled ? 0.65 : 1,
            alignSelf: fullWidth ? 'stretch' : 'auto',
          },
          style,
        ];
      }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'secondary' || variant === 'ghost' ? theme.primary : theme.onPrimary}
        />
      ) : (
        <>
          {icon ? (
            <MaterialIcons
              name={icon}
              size={20}
              color={getColors(false).fg}
            />
          ) : null}
          <AppText variant="labelLg" style={{ color: getColors(false).fg }}>
            {label}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 22,
  color,
  style,
}: IconButtonProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      <MaterialIcons name={icon} size={size} color={color ?? theme.onSurface} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: ComponentDimensions.buttonHeight,
    borderRadius: Radius.default,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: ComponentDimensions.headerIconSize,
    height: ComponentDimensions.headerIconSize,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
