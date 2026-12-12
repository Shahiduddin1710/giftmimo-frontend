import React from 'react';
import { StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MaterialIcons } from '@expo/vector-icons';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppText } from '@/components/ui/AppText';
import { ThemePreference, useAppTheme, useThemePreference } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

interface AppearanceOption {
  value: ThemePreference;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  getSubtitle: (systemMode: 'light' | 'dark') => string;
}

const APPEARANCE_OPTIONS: AppearanceOption[] = [
  {
    value: 'light',
    label: 'Light Mode',
    icon: 'light-mode',
    getSubtitle: () => 'Always use light theme',
  },
  {
    value: 'dark',
    label: 'Dark Mode',
    icon: 'dark-mode',
    getSubtitle: () => 'Always use dark theme',
  },
  {
    value: 'system',
    label: 'System Default',
    icon: 'smartphone',
    getSubtitle: (systemMode) =>
      `Match device theme (${systemMode === 'dark' ? 'Dark' : 'Light'})`,
  },
];

/**
 * Reusable Appearance preference card allowing instant switching between
 * Light Mode, Dark Mode, and System Default with persisted AsyncStorage state.
 */
export function AppearanceSelector() {
  const theme = useAppTheme();
  const { preference, systemMode, setPreference } = useThemePreference();

  const handleSelect = (nextPreference: ThemePreference) => {
    if (nextPreference !== preference) {
      void Haptics.selectionAsync().catch(() => {});
    }
    setPreference(nextPreference);
  };

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Appearance"
      style={[
        styles.groupCard,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      {APPEARANCE_OPTIONS.map((option, index) => {
        const isSelected = preference === option.value;
        const subtitle = option.getSubtitle(systemMode);

        return (
          <React.Fragment key={option.value}>
            {index > 0 ? (
              <View style={[styles.divider, { backgroundColor: theme.border }]} />
            ) : null}
            <AnimatedPressable
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={`${option.label}, ${subtitle}`}
              pressScale={0.985}
              pressOpacity={0.94}
              onPress={() => handleSelect(option.value)}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: pressed
                    ? theme.surfaceVariant
                    : isSelected
                      ? theme.softLavender
                      : theme.surface,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isSelected ? theme.primary : theme.softLavender,
                  },
                ]}
              >
                <MaterialIcons
                  name={option.icon}
                  size={20}
                  color={isSelected ? theme.onPrimary : theme.primaryAccent}
                />
              </View>

              <View style={styles.copy}>
                <AppText
                  variant="labelLg"
                  color={isSelected ? theme.primaryAccent : theme.onSurface}
                >
                  {option.label}
                </AppText>
                <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                  {subtitle}
                </AppText>
              </View>

              {isSelected ? (
                <MaterialIcons name="check" size={22} color={theme.primaryAccent} />
              ) : null}
            </AnimatedPressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  groupCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
    minHeight: 60,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    marginLeft: 68,
  },
});
