import React from 'react';
import { StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Radius, Spacing } from '@/theme/tokens';
import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

interface FilterChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
  iconColor?: string;
}

export function FilterChip({
  label,
  selected = false,
  onPress,
  icon,
  iconColor,
}: FilterChipProps) {
  const theme = useAppTheme();

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      pressScale={0.96}
      pressOpacity={0.92}
      haptic="selection"
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected
            ? theme.softLavender
            : pressed
              ? theme.surfaceVariant
              : theme.surface,
          borderColor: selected ? theme.primary : theme.border,
        },
      ]}
    >
      {icon ? (
        <MaterialIcons
          name={icon}
          size={18}
          color={iconColor ?? (selected ? theme.primaryAccent : theme.onSurfaceVariant)}
        />
      ) : null}
      <AppText
        variant="labelMd"
        color={selected ? theme.primaryAccent : theme.onSurface}
      >
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: ComponentDimensions.chipHeight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
});
