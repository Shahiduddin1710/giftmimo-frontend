import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const FAQS = [
  {
    q: 'How fast can I save a gift?',
    a: 'Tap the center + button, snap or pick a photo, optionally type who gifted it, and tap Save gift. You can always add more details later.',
  },
  {
    q: 'Do I have to fill in every field?',
    a: 'No. Only the gift photograph is required. Gift name, sender, occasion, category, family profile, and notes are all optional.',
  },
  {
    q: 'How do I find a gift from an earlier celebration?',
    a: 'Use the Search icon on Home or open the Gifts tab to search by gift name, sender (like Nani), or occasion (like Diwali), or filter by family profile.',
  },
  {
    q: 'Are my photos private?',
    a: 'Yes. Photos are stored with authenticated access control and signed URLs generated only for your account.',
  },
];

export default function HelpSupportScreen() {
  const theme = useAppTheme();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <ScreenContainer>
      <StaggerEntrance index={0}>
        <ScreenHeader title="Help & Support" bordered />
      </StaggerEntrance>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <StaggerEntrance
          index={1}
          style={[
            styles.banner,
            { backgroundColor: theme.warmAccent, borderColor: theme.border },
          ]}
        >
          <AppText variant="titleMd">GiftMimo: Every gift, a memory.</AppText>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
            Designed to help families keep track of cherished gifts across birthdays, naming ceremonies, weddings, and festivals.
          </AppText>
        </StaggerEntrance>

        <StaggerEntrance index={2} style={styles.section}>
          <AppText variant="labelMd" color={theme.onSurfaceVariant}>
            Common questions
          </AppText>

          {FAQS.map((item, idx) => {
            const expanded = openIdx === idx;
            return (
              <AnimatedPressable
                key={item.q}
                pressScale={0.98}
                haptic="selection"
                onPress={() => setOpenIdx(expanded ? null : idx)}
                style={({ pressed }) => [
                  styles.faqCard,
                  {
                    backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <View style={styles.faqHeader}>
                  <AppText variant="labelLg" style={{ flex: 1 }}>
                    {item.q}
                  </AppText>
                  <MaterialIcons
                    name={expanded ? 'expand-less' : 'expand-more'}
                    size={22}
                    color={theme.onSurfaceVariant}
                  />
                </View>
                {expanded ? (
                  <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
                    {item.a}
                  </AppText>
                ) : null}
              </AnimatedPressable>
            );
          })}
        </StaggerEntrance>

        <AppText
          variant="labelSm"
          color={theme.onSurfaceVariant}
          style={styles.versionText}
        >
          GiftMimo Android/iOS v{appVersion}
        </AppText>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  banner: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  section: {
    gap: Spacing.sm,
  },
  faqCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  versionText: {
    textAlign: 'center',
    paddingTop: Spacing.sm,
  },
});
