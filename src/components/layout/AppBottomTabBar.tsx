import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Shadows, Spacing } from '@/theme/tokens';
import { AppText } from '../ui/AppText';
import { TAB_FAB_SIZE, TAB_ROW_HEIGHT } from './RadialFabOverlay';

type TabsRenderProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

type AppBottomTabBarProps = TabsRenderProps & {
  isMenuOpen: boolean;
  fabProgress: SharedValue<number>;
  onToggleMenu: () => void;
};

type VisibleTabName = 'home' | 'add-trigger' | 'profile';

const TAB_META: Record<
  VisibleTabName,
  { label: string; icon: keyof typeof MaterialIcons.glyphMap }
> = {
  home: { label: 'Home', icon: 'home' },
  'add-trigger': { label: 'Add', icon: 'add' },
  profile: { label: 'Profile', icon: 'person' },
};

const VISIBLE_TABS = new Set<string>(['home', 'add-trigger', 'profile']);

export function AppBottomTabBar({
  state,
  emitter,
  navigateToTab,
  isMenuOpen,
  fabProgress,
  onToggleMenu,
}: AppBottomTabBarProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const bottomPadding = Math.max(insets.bottom, Spacing.xs);
  const visibleRoutes = state.routes.filter((route) => VISIBLE_TABS.has(route.name));

  const fabIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${fabProgress.value * 45}deg` }],
  }));

  return (
    <View
      style={[
        styles.container,
        Shadows.floatingNav,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          paddingBottom: bottomPadding,
        },
      ]}
    >
      <View style={styles.row}>
        {visibleRoutes.map((route) => {
          const routeIndex = state.routes.findIndex((r) => r.key === route.key);
          const isFocused = state.index === routeIndex;
          const name = route.name as VisibleTabName;
          const meta = TAB_META[name];

          if (name === 'add-trigger') {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityLabel={isMenuOpen ? 'Close quick add menu' : 'Open quick add menu'}
                accessibilityState={{ expanded: isMenuOpen }}
                onPress={onToggleMenu}
                style={({ pressed }) => [
                  styles.tabButton,
                  { opacity: pressed ? 0.88 : 1 },
                ]}
              >
                <Animated.View
                  style={[
                    styles.addPill,
                    Shadows.floatingButton,
                    { backgroundColor: theme.primary },
                    fabIconStyle,
                  ]}
                >
                  <MaterialIcons name="add" size={26} color={theme.onPrimary} />
                </Animated.View>
              </Pressable>
            );
          }

          const color = isFocused ? theme.primaryAccent : theme.onSurfaceVariant;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={meta.label}
              onPress={onPress}
              style={({ pressed }) => [
                styles.tabButton,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <MaterialIcons name={meta.icon} size={24} color={color} />
              <AppText variant="labelSm" style={{ color }} numberOfLines={1}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: TAB_ROW_HEIGHT,
  },
  tabButton: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addPill: {
    width: TAB_FAB_SIZE,
    height: TAB_FAB_SIZE,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
