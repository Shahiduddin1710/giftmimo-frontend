import React, { useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

interface SlideItem {
  id: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  description: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'capture',
    icon: 'photo-camera',
    title: 'Capture gifts in seconds',
    description:
      'Open GiftMimo, snap a quick photo during the celebration, and save it right away without slowing down the moment.',
  },
  {
    id: 'remember',
    icon: 'favorite-border',
    title: 'Never forget who gifted it',
    description:
      'Jot down Nani, Uncle, or a friend’s name, link it to an occasion or child’s profile, and find any gift in seconds.',
  },
  {
    id: 'private',
    icon: 'lock-outline',
    title: 'Private to your family',
    description:
      'No social feeds, no ads, and no shopping clutter, just a warm, secure memory journal kept only for your household.',
  },
];

export default function OnboardingScreen() {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const listRef = useRef<FlatList<SlideItem>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1));
    setActiveIndex(idx);
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      const next = activeIndex + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setActiveIndex(next);
    } else {
      router.replace('/(auth)/signup');
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        rightSlot={
          <AppButton
            label="Skip"
            variant="ghost"
            fullWidth={false}
            onPress={() => router.replace('/(auth)/welcome')}
          />
        }
      />

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View
              style={[
                styles.visualCard,
                {
                  backgroundColor: theme.warmAccent,
                  borderColor: theme.border,
                },
              ]}
            >
              <View style={[styles.iconBadge, { backgroundColor: theme.softLavender }]}>
                <MaterialIcons name={item.icon} size={40} color={theme.primaryAccent} />
              </View>
            </View>

            <View style={styles.copy}>
              <AppText variant="headlineLg" style={styles.centered}>
                {item.title}
              </AppText>
              <AppText
                variant="bodyLg"
                color={theme.onSurfaceVariant}
                style={styles.centered}
              >
                {item.description}
              </AppText>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[
                styles.dot,
                {
                  width: idx === activeIndex ? 24 : 8,
                  backgroundColor: idx === activeIndex ? theme.primary : theme.border,
                },
              ]}
            />
          ))}
        </View>

        <AppButton
          label={activeIndex === SLIDES.length - 1 ? 'Get started' : 'Next'}
          onPress={handleNext}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  slide: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  visualCard: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadge: {
    width: 88,
    height: 88,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: Spacing.sm,
  },
  centered: {
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  dot: {
    height: 8,
    borderRadius: Radius.full,
  },
});
