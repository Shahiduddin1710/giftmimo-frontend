import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { FilterChip } from '@/components/ui/FilterChip';
import { GiftCard } from '@/components/ui/GiftCard';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import {
  useFamilyProfilesQuery,
  useOccasionsQuery,
  useRecentGiftsQuery,
} from '@/features/gifts/useGiftQueries';
import { useMoneySummaryQuery } from '@/features/money/useMoneyQueries';
import { ApiClientError } from '@/services/apiClient';
import { useAuthStore } from '@/store/authStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate, getTimeGreeting } from '@/utils/date';

export default function HomeScreen() {
  const theme = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>(undefined);

  const profilesQuery = useFamilyProfilesQuery();
  const giftsQuery = useRecentGiftsQuery(selectedProfileId);
  const occasionsQuery = useOccasionsQuery();
  const moneyFilter = useMemo(
    () => (selectedProfileId ? { familyProfileId: selectedProfileId } : {}),
    [selectedProfileId]
  );
  const moneySummaryQuery = useMoneySummaryQuery(moneyFilter);

  const greeting = useMemo(() => getTimeGreeting(user?.fullName), [user?.fullName]);

  const isRefreshing =
    giftsQuery.isRefetching ||
    occasionsQuery.isRefetching ||
    profilesQuery.isRefetching ||
    moneySummaryQuery.isRefetching;

  const handleRefresh = () => {
    void Promise.all([
      profilesQuery.refetch(),
      giftsQuery.refetch(),
      occasionsQuery.refetch(),
      moneySummaryQuery.refetch(),
    ]);
  };

  const recentGifts = giftsQuery.data?.data ?? [];
  const recentOccasions = (occasionsQuery.data ?? []).slice(0, 6);
  const profiles = profilesQuery.data ?? [];

  const openSection = (pathname: '/gifts' | '/money' | '/occasions') => {
    safePush(
      selectedProfileId
        ? { pathname, params: { familyProfileId: selectedProfileId } }
        : pathname
    );
  };

  const openCaptureGift = () => {
    safePush(
      selectedProfileId
        ? { pathname: '/gift/capture', params: { familyProfileId: selectedProfileId } }
        : '/gift/capture'
    );
  };

  return (
    <ScreenContainer edges={['top']}>
      {/* Top Header */}
      <StaggerEntrance index={0} style={[styles.header, { backgroundColor: theme.background }]}>
        <View style={styles.greetingBlock}>
          <AppText variant="headlineMd" numberOfLines={1}>
            {greeting}
          </AppText>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant} numberOfLines={1}>
            Let’s keep your memories close.
          </AppText>
        </View>
        <View style={styles.headerActions}>
          <IconButton
            icon="search"
            accessibilityLabel="Search gifts"
            onPress={() => safePush('/search')}
          />
          <Avatar
            name={user?.fullName}
            imageUrl={user?.avatarUrl}
            size={48}
            onPress={() => router.push('/(tabs)/profile')}
          />
        </View>
      </StaggerEntrance>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
      >
        {/* Family Profile Chips */}
        {profiles.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <FilterChip
              label="All gifts"
              selected={!selectedProfileId}
              onPress={() => setSelectedProfileId(undefined)}
            />
            {profiles.map((profile) => (
              <FilterChip
                key={profile.id}
                label={profile.name}
                selected={selectedProfileId === profile.id}
                onPress={() => setSelectedProfileId(profile.id)}
              />
            ))}
          </ScrollView>
        ) : null}

        {/* Quick Browse Links */}
        <StaggerEntrance index={1} style={styles.browseRow}>
          <AnimatedPressable
            containerStyle={styles.browsePillWrap}
            pressScale={0.96}
            haptic="selection"
            onPress={() => openSection('/gifts')}
            style={({ pressed }) => [
              styles.browsePill,
              {
                backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons name="card-giftcard" size={18} color={theme.primaryAccent} />
            <AppText variant="labelMd">Gifts</AppText>
          </AnimatedPressable>
          <AnimatedPressable
            containerStyle={styles.browsePillWrap}
            pressScale={0.96}
            haptic="selection"
            onPress={() => openSection('/money')}
            style={({ pressed }) => [
              styles.browsePill,
              {
                backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons name="currency-rupee" size={18} color={theme.primaryAccent} />
            <AppText variant="labelMd">Money</AppText>
          </AnimatedPressable>
          <AnimatedPressable
            containerStyle={styles.browsePillWrap}
            pressScale={0.96}
            haptic="selection"
            onPress={() => openSection('/occasions')}
            style={({ pressed }) => [
              styles.browsePill,
              {
                backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons name="celebration" size={18} color={theme.primaryAccent} />
            <AppText variant="labelMd">Occasions</AppText>
          </AnimatedPressable>
        </StaggerEntrance>

        {/* Prominent Quick Add Gift Card */}
        <StaggerEntrance
          index={2}
          style={[
            styles.quickAddCard,
            {
              backgroundColor: theme.warmAccent,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.quickAddCopy}>
            <AppText variant="titleMd" color={theme.onWarmAccent}>
              Save a new gift
            </AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Snap a photo and remember who gifted it.
            </AppText>
          </View>
          <AppButton
            label="Add gift"
            icon="photo-camera"
            fullWidth={false}
            style={styles.quickAddBtn}
            onPress={openCaptureGift}
          />
        </StaggerEntrance>

        {/* Money Received Summary Card */}
        <StaggerEntrance index={3}>
          <AnimatedPressable
            pressScale={0.975}
            haptic="selection"
            onPress={() => openSection('/money')}
            style={({ pressed }) => [
              styles.moneySummaryCard,
              {
                backgroundColor: theme.surface,
                borderColor: pressed ? theme.primary : theme.border,
              },
            ]}
          >
            <View style={[styles.moneyIconBox, { backgroundColor: theme.softLavender }]}>
              <MaterialIcons name="currency-rupee" size={22} color={theme.primaryAccent} />
            </View>
            <View style={styles.moneyCopy}>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                {selectedProfileId ? 'Money received (filtered)' : 'Total money received'}
              </AppText>
              <AppText variant="titleLg" color={theme.primaryAccent} tabularNums>
                {moneySummaryQuery.isLoading
                  ? '₹0'
                  : formatPaiseToInr(
                      selectedProfileId
                        ? (moneySummaryQuery.data?.filteredTotalPaise ?? 0)
                        : (moneySummaryQuery.data?.totalPaise ?? 0)
                    )}
              </AppText>
            </View>
            <AnimatedPressable
              pressScale={0.95}
              haptic="selection"
              onPress={(e) => {
                e.stopPropagation();
                safePush(
                  selectedProfileId
                    ? { pathname: '/money/add', params: { familyProfileId: selectedProfileId } }
                    : '/money/add'
                );
              }}
              style={[styles.moneyAddPill, { backgroundColor: theme.softLavender }]}
            >
              <MaterialIcons name="add" size={18} color={theme.primaryAccent} />
              <AppText variant="labelMd" color={theme.primaryAccent}>
                Add
              </AppText>
            </AnimatedPressable>
          </AnimatedPressable>
        </StaggerEntrance>

        {/* Recent Gifts Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="titleLg">Recent gifts</AppText>
            <Pressable
              onPress={() => openSection('/gifts')}
              style={styles.viewAllBtn}
            >
              <AppText variant="labelMd" color={theme.primaryAccent}>
                View all
              </AppText>
            </Pressable>
          </View>

          {giftsQuery.isLoading ? (
            <GiftGridSkeleton count={4} />
          ) : giftsQuery.isError ? (
            <ErrorState
              message={
                giftsQuery.error instanceof ApiClientError
                  ? giftsQuery.error.message
                  : 'Could not load your recent gifts.'
              }
              onRetry={() => giftsQuery.refetch()}
            />
          ) : recentGifts.length === 0 ? (
            <EmptyState
              icon="card-giftcard"
              title={selectedProfileId ? 'No gifts for this profile yet' : 'Your gift journal is ready'}
              message="Capture your first gift photo and note who gave it. It takes just a few seconds."
              actionLabel="Add first gift"
              onAction={openCaptureGift}
            />
          ) : (
            <View style={styles.grid}>
              {recentGifts.map((gift) => (
                <View key={gift.id} style={styles.gridItem}>
                  <GiftCard
                    gift={gift}
                    compactDate
                    onPress={(item) => safePush(`/gift/${item.id}`)}
                  />
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Occasions Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText variant="titleLg">Recent occasions</AppText>
            <Pressable
              onPress={() => openSection('/occasions')}
              style={styles.viewAllBtn}
            >
              <AppText variant="labelMd" color={theme.primaryAccent}>
                View all
              </AppText>
            </Pressable>
          </View>

          {recentOccasions.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.occasionsRow}
            >
              {recentOccasions.map((occ) => (
                <AnimatedPressable
                  key={occ.id}
                  pressScale={0.97}
                  onPress={() => safePush(`/occasions/${occ.id}`)}
                  style={({ pressed }) => [
                    styles.occasionCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: pressed ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.occasionThumb,
                      { backgroundColor: theme.softLavender },
                    ]}
                  >
                    {occ.coverThumbnailUrl ? (
                      <Image
                        source={{ uri: occ.coverThumbnailUrl }}
                        style={styles.fullImg}
                        contentFit="cover"
                        transition={150}
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <MaterialIcons
                        name="celebration"
                        size={30}
                        color={theme.primaryAccent}
                      />
                    )}
                  </View>
                  <View style={styles.occasionBody}>
                    <AppText variant="labelLg" numberOfLines={1}>
                      {occ.name}
                    </AppText>
                    <AppText
                      variant="labelSm"
                      color={theme.onSurfaceVariant}
                      tabularNums
                      numberOfLines={1}
                    >
                      {occ.giftsCount} {occ.giftsCount === 1 ? 'gift' : 'gifts'}
                      {occ.date ? ` · ${formatFriendlyDate(occ.date, false)}` : ''}
                    </AppText>
                  </View>
                </AnimatedPressable>
              ))}
            </ScrollView>
          ) : (
            <EmptyState
              icon="celebration"
              title="Organize by occasion"
              message="Group gifts and memories by birthdays, Eid, Diwali, or naming ceremonies."
              actionLabel="Browse occasions"
              onAction={() => openSection('/occasions')}
            />
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  greetingBlock: {
    flex: 1,
    gap: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.xl,
  },
  chipsRow: {
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  browseRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  browsePillWrap: {
    flex: 1,
  },
  browsePill: {
    minHeight: 44,
    borderRadius: Radius.default,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
  quickAddCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  quickAddCopy: {
    flex: 1,
    gap: Spacing.xs,
  },
  quickAddBtn: {
    paddingHorizontal: Spacing.lg,
  },
  moneySummaryCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  moneyIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moneyCopy: {
    flex: 1,
    gap: 2,
  },
  moneyAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 38,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  viewAllBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: {
    width: '48%',
  },
  occasionsRow: {
    gap: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  occasionCard: {
    width: 176,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  occasionThumb: {
    width: '100%',
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  occasionBody: {
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
});
