import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppearanceSelector } from '@/components/ui/AppearanceSelector';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useMeQuery } from '@/features/gifts/useGiftQueries';
import { useAuthStore } from '@/store/authStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

interface MenuRowProps {
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  danger?: boolean;
}

function MenuRow({ icon, title, subtitle, onPress, danger = false }: MenuRowProps) {
  const theme = useAppTheme();
  const fg = danger ? theme.error : theme.onSurface;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        {
          backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
        },
      ]}
    >
      <View
        style={[
          styles.menuIconBox,
          { backgroundColor: danger ? theme.surfaceVariant : theme.softLavender },
        ]}
      >
        <MaterialIcons
          name={icon}
          size={20}
          color={danger ? theme.error : theme.primaryAccent}
        />
      </View>
      <View style={styles.menuCopy}>
        <AppText variant="labelLg" color={fg}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={22} color={theme.onSurfaceVariant} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const theme = useAppTheme();
  const storeUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const meQuery = useMeQuery();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = meQuery.data ?? storeUser;
  const stats = user?.stats;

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
      <View style={styles.header}>
        <AppText variant="headlineMd">Profile.</AppText>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Identity Card */}
        <Pressable
          onPress={() => router.push('/settings/edit-profile')}
          style={[
            styles.profileCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Avatar name={user?.fullName} imageUrl={user?.avatarUrl} size={64} />
          <View style={styles.identityCopy}>
            <AppText variant="titleMd" numberOfLines={1}>
              {user?.fullName || 'GiftMimo Family'}
            </AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant} numberOfLines={1}>
              {user?.email}
            </AppText>
          </View>
          <MaterialIcons name="edit" size={20} color={theme.primaryAccent} />
        </Pressable>

        {/* Quiet Journal Summary */}
        {stats ? (
          <View
            style={[
              styles.statsCard,
              {
                backgroundColor: theme.warmAccent,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.statCol}>
              <AppText variant="titleLg" tabularNums>
                {stats.giftsCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Gifts
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statCol}>
              <AppText variant="titleLg" tabularNums>
                {stats.occasionsCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Occasions
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <View style={styles.statCol}>
              <AppText variant="titleLg" tabularNums>
                {stats.sendersCount}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Senders
              </AppText>
            </View>
          </View>
        ) : null}

        {/* Family & Memory Organization */}
        <View style={styles.section}>
          <AppText variant="labelMd" color={theme.onSurfaceVariant}>
            Family journal
          </AppText>
          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <MenuRow
              icon="family-restroom"
              title="Family profiles"
              subtitle="Children and household members"
              onPress={() => router.push('/family')}
            />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <MenuRow
              icon="people-outline"
              title="Gift senders"
              subtitle="Browse gifts by who gave them"
              onPress={() => router.push('/senders')}
            />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <MenuRow
              icon="currency-rupee"
              title="Money received"
              subtitle="Totals and monetary gift history"
              onPress={() => router.push('/(tabs)/money')}
            />
          </View>
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <AppText variant="labelMd" color={theme.onSurfaceVariant}>
            Appearance
          </AppText>
          <AppearanceSelector />
        </View>

        {/* Settings & Support */}
        <View style={styles.section}>
          <AppText variant="labelMd" color={theme.onSurfaceVariant}>
            Account & privacy
          </AppText>
          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <MenuRow
              icon="person-outline"
              title="Edit profile"
              onPress={() => router.push('/settings/edit-profile')}
            />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <MenuRow
              icon="manage-accounts"
              title="Account settings"
              subtitle="Email verified · Password & deletion"
              onPress={() => router.push('/settings/account')}
            />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <MenuRow
              icon="lock-outline"
              title="Privacy settings"
              subtitle="Private photo storage & data control"
              onPress={() => router.push('/settings/privacy')}
            />
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <MenuRow
              icon="help-outline"
              title="Help and support"
              onPress={() => router.push('/settings/help')}
            />
          </View>
        </View>

        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <MenuRow
            icon="logout"
            title="Log out"
            danger
            onPress={() => setLogoutOpen(true)}
          />
        </View>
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  profileCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  statsCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
  section: {
    gap: Spacing.sm,
  },
  groupCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
    minHeight: 60,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    marginLeft: 68,
  },
});
