import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

function PolicyItem({
  icon,
  title,
  body,
}: {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  body: string;
}) {
  const theme = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.iconBox, { backgroundColor: theme.softLavender }]}>
          <MaterialIcons name={icon} size={20} color={theme.primaryAccent} />
        </View>
        <AppText variant="titleMd" style={{ flex: 1 }}>
          {title}
        </AppText>
      </View>
      <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
        {body}
      </AppText>
    </View>
  );
}

export default function PrivacySettingsScreen() {
  const status = useAuthStore((s) => s.status);

  return (
    <ScreenContainer>
      <ScreenHeader title="Privacy & Terms" bordered />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <PolicyItem
          icon="lock-outline"
          title="Private family collection"
          body="Your gift photographs, sender names, and notes are visible only to your signed-in account. GiftMimo never publishes gifts to social feeds or public directories."
        />
        <PolicyItem
          icon="verified-user"
          title="Authenticated image access"
          body="Gift photos are stored privately with authenticated delivery and cryptographic URL signing. EXIF metadata is stripped during processing."
        />
        <PolicyItem
          icon="child-care"
          title="Minimal family profile data"
          body="Family profiles only store a first name or label (such as Aarav or Family) so you can filter gifts easily. No dates of birth or sensitive child records are collected."
        />
        <PolicyItem
          icon="delete-outline"
          title="Full deletion control"
          body="Deleting a gift removes its photo from storage. Deleting your account permanently erases all records and stored photographs."
        />

        {status === 'authenticated' ? (
          <AppButton
            label="Manage account & deletion"
            variant="secondary"
            onPress={() => router.push('/settings/account')}
          />
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
