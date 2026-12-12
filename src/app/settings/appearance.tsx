import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppearanceSelector } from '@/components/ui/AppearanceSelector';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

export default function AppearanceSettingsScreen() {
  const theme = useAppTheme();

  return (
    <ScreenContainer>
      <StaggerEntrance index={0}>
        <ScreenHeader title="Appearance" bordered />
      </StaggerEntrance>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <StaggerEntrance index={1} style={styles.section}>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
            Choose how GiftMimo looks. System Default automatically follows your device theme.
          </AppText>
          <AppearanceSelector />
        </StaggerEntrance>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.pageMargin,
    paddingBottom: Spacing.xxl,
  },
  section: {
    gap: Spacing.md,
  },
});
