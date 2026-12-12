import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  LegalDocumentRows,
  SettingsGroupCard,
  SettingsMenuRow,
} from '@/components/ui/SettingsMenuRow';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { useMeQuery } from '@/features/gifts/useGiftQueries';
import { useAuthStore } from '@/store/authStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme, useThemePreference } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

interface SectionGroupProps {
  title: string;
  children: React.ReactNode;
}

function SectionGroup({
  title,
  index = 2,
  children,
}: SectionGroupProps & { index?: number }) {
  const theme = useAppTheme();

  return (
    <StaggerEntrance index={index} style={styles.section}>
      <AppText
        variant="labelMd"
        color={theme.onSurfaceVariant}
        style={styles.sectionLabel}
      >
        {title}
      </AppText>
      <SettingsGroupCard>{children}</SettingsGroupCard>
    </StaggerEntrance>
  );
}

export default function ProfileScreen() {
  const theme = useAppTheme();
  const { preference, systemMode } = useThemePreference();
  const storeUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const meQuery = useMeQuery();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = meQuery.data ?? storeUser;
  const stats = user?.stats;
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const appearanceLabel = useMemo(() => {
    if (preference === 'light') return 'Light Mode';
    if (preference === 'dark') return 'Dark Mode';
    return `System Default (${systemMode === 'dark' ? 'Dark' : 'Light'})`;
  }, [preference, systemMode]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <StaggerEntrance index={0} style={styles.header}>
        <AppText variant="headlineMd">Profile</AppText>
      </StaggerEntrance>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Identity Card */}
        <StaggerEntrance index={1}>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            pressScale={0.975}
            pressOpacity={0.94}
            haptic="selection"
            onPress={() => safePush('/settings/edit-profile')}
            style={({ pressed }) => [
              styles.profileCard,
              {
                backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                borderColor: pressed ? theme.primary : theme.border,
              },
            ]}
          >
            <Avatar name={user?.fullName} imageUrl={user?.avatarUrl} size={56} />
            <View style={styles.identityCopy}>
              <AppText variant="titleMd" numberOfLines={1}>
                {user?.fullName || 'GiftMimo Family'}
              </AppText>
              {user?.email ? (
                <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
                  {user.email}
                </AppText>
              ) : null}
            </View>
            <View style={styles.profileTrailing}>
              <View style={[styles.editBadge, { backgroundColor: theme.softLavender }]}>
                <MaterialIcons name="edit" size={16} color={theme.primaryAccent} />
              </View>
              <MaterialIcons name="chevron-right" size={20} color={theme.onSurfaceVariant} />
            </View>
          </AnimatedPressable>
        </StaggerEntrance>

        {/* Journal Statistics Summary */}
        {stats ? (
          <StaggerEntrance
            index={2}
            style={[
              styles.statsCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.statCol}>
              <AppText variant="titleLg" color={theme.primaryAccent} tabularNums>
                {stats.giftsCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Gifts
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statCol}>
              <AppText variant="titleLg" color={theme.primaryAccent} tabularNums>
                {stats.occasionsCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Occasions
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statCol}>
              <AppText variant="titleLg" color={theme.primaryAccent} tabularNums>
                {stats.sendersCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Senders
              </AppText>
            </View>
          </StaggerEntrance>
        ) : null}

        {/* Family */}
        <SectionGroup title="Family" index={3}>
          <SettingsMenuRow
            icon="family-restroom"
            title="Family profiles"
            subtitle="Children and household members"
            onPress={() => safePush('/family')}
          />
        </SectionGroup>

        {/* Preferences */}
        <SectionGroup title="Preferences" index={3}>
          <SettingsMenuRow
            icon="palette"
            title="Appearance"
            subtitle={appearanceLabel}
            onPress={() => safePush('/settings/appearance')}
          />
        </SectionGroup>

        {/* Account */}
        <SectionGroup title="Account" index={4}>
          <SettingsMenuRow
            icon="manage-accounts"
            title="Account settings"
            subtitle="Email verified · Password & deletion"
            onPress={() => safePush('/settings/account')}
          />
        </SectionGroup>

        {/* Support */}
        <SectionGroup title="Support" index={4}>
          <SettingsMenuRow
            icon="help-outline"
            title="Help and support"
            subtitle="FAQs and app guidance"
            onPress={() => safePush('/settings/help')}
          />
        </SectionGroup>

        {/* Legal */}
        <SectionGroup title="Legal" index={4}>
          <LegalDocumentRows />
        </SectionGroup>

        {/* Session */}
        <SectionGroup title="Session" index={4}>
          <SettingsMenuRow
            icon="logout"
            title="Log out"
            danger
            onPress={() => setLogoutOpen(true)}
          />
        </SectionGroup>

        {/* App Version */}
        <AppText
          variant="labelSm"
          color={theme.onSurfaceVariant}
          style={styles.versionText}
        >
          GiftMimo v{appVersion}
        </AppText>
      </ScrollView>

      <ConfirmDialog
        visible={logoutOpen}
        title="Log out of GiftMimo?"
        message="You can log back in anytime with your email or Google account."
        confirmLabel="Log out"
        destructive
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xl,
    gap: Spacing.lg,
  },
  profileCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  identityCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  editBadge: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  section: {
    gap: Spacing.xs,
  },
  sectionLabel: {
    paddingHorizontal: Spacing.xs,
  },
  versionText: {
    textAlign: 'center',
    paddingTop: Spacing.xs,
  },
});
