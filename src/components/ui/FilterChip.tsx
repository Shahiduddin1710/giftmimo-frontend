import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Radius, Spacing } from '@/theme/tokens';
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
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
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
    </Pressable>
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
