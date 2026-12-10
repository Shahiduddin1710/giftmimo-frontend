import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Easing, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { AppBottomTabBar } from '@/components/layout/AppBottomTabBar';
import { RadialActionKey, RadialFabOverlay } from '@/components/layout/RadialFabOverlay';
import { useAppTheme } from '@/theme/ThemeContext';

export default function TabsLayout() {
  const theme = useAppTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const fabProgress = useSharedValue(0);

  useEffect(() => {
    if (isMenuOpen) {
      fabProgress.value = withSpring(1, { damping: 20, stiffness: 260, mass: 0.8 });
    } else {
      fabProgress.value = withTiming(0, {
        duration: 165,
        easing: Easing.in(Easing.cubic),
      });
    }
  }, [isMenuOpen, fabProgress]);

  const toggleMenu = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setIsMenuOpen((prev) => !prev);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen((prev) => {
      if (prev) {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      return false;
    });
  }, []);

  const handleSelectAction = useCallback((action: RadialActionKey) => {
    setIsMenuOpen(false);
    if (action === 'gift') {
      router.push('/gift/capture');
    } else if (action === 'money') {
      router.push('/money/add');
    } else if (action === 'occasion') {
      router.push('/occasions/manage');
    }
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Tabs
        backBehavior="history"
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <AppBottomTabBar
            {...props}
            isMenuOpen={isMenuOpen}
            fabProgress={fabProgress}
            onToggleMenu={toggleMenu}
          />
        )}
      >
        <Tabs.Screen name="home" options={{ title: 'Home' }} />
        <Tabs.Screen name="add-trigger" options={{ title: 'Add' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        <Tabs.Screen name="gifts" options={{ href: null, title: 'Gifts' }} />
        <Tabs.Screen name="money" options={{ href: null, title: 'Money' }} />
        <Tabs.Screen name="occasions" options={{ href: null, title: 'Occasions' }} />
      </Tabs>

      <RadialFabOverlay
        isOpen={isMenuOpen}
        fabProgress={fabProgress}
        onClose={closeMenu}
        onSelectAction={handleSelectAction}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
