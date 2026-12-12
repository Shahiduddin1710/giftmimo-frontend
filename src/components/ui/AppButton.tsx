import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Radius, Spacing } from '@/theme/tokens';
import { AnimatedPressable } from './AnimatedPressable';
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
  contentStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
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
  contentStyle,
  labelStyle,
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
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      pressScale={0.96}
      pressOpacity={0.92}
      haptic={variant === 'primary' || variant === 'danger' ? 'light' : 'selection'}
      containerStyle={[
        { alignSelf: fullWidth ? 'stretch' : 'auto' },
        style,
      ]}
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
          },
          contentStyle,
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
          <AppText
            variant="labelLg"
            style={[styles.label, { color: getColors(false).fg }, labelStyle]}
          >
            {label}
          </AppText>
        </>
      )}
    </AnimatedPressable>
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
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      pressScale={0.92}
      pressOpacity={0.88}
      haptic="selection"
      containerStyle={style}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <MaterialIcons name={icon} size={size} color={color ?? theme.onSurface} />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexGrow: 1,
    minHeight: ComponentDimensions.buttonHeight,
    borderRadius: Radius.default,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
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
