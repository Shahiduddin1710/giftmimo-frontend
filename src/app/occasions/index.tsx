import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FilterChip } from '@/components/ui/FilterChip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { CardListSkeleton, EmptyState, ErrorState } from '@/components/ui/StateViews';
import {
  useFamilyProfilesQuery,
  useInfiniteOccasionsQuery,
  useInvalidateGiftData,
} from '@/features/gifts/useGiftQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiClientError } from '@/services/apiClient';
import { occasionsApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safeBack, safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Occasion } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate } from '@/utils/date';

type OccasionSortOption = 'newest' | 'oldest' | 'name_asc' | 'most_gifts' | 'highest_money';
type ContentFilter = 'all' | 'with_gifts' | 'with_money';

const SORT_LABELS: Record<OccasionSortOption, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  name_asc: 'Name A–Z',
  most_gifts: 'Most gifts',
  highest_money: 'Highest ₹',
};

const CONTENT_FILTER_LABELS: Record<ContentFilter, string> = {
  all: 'All',
  with_gifts: 'With gifts',
  with_money: 'With money',
};

export default function OccasionsScreen() {
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ familyProfileId?: string }>();
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  const [sort, setSort] = useState<OccasionSortOption>('newest');
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>(
    params.familyProfileId || undefined
  );
  const [contentFilter, setContentFilter] = useState<ContentFilter>('all');

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [actionOccasion, setActionOccasion] = useState<Occasion | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Occasion | null>(null);
  const [deleting, setDeleting] = useState(false);

  const profilesQuery = useFamilyProfilesQuery();

  const occasionsQuery = useInfiniteOccasionsQuery({
    q: debouncedSearch || undefined,
    familyProfileId: selectedProfileId,
    hasGifts: contentFilter === 'with_gifts' ? 'true' : undefined,
    hasMoney: contentFilter === 'with_money' ? 'true' : undefined,
    sort,
    limit: 20,
  });

  const occasions = useMemo(
    () => occasionsQuery.data?.pages.flatMap((p) => p.data.occasions) ?? [],
    [occasionsQuery.data]
  );

  const totalCount =
    occasionsQuery.data?.pages[0]?.data.pagination?.total ?? occasions.length;

  const selectedProfileName = useMemo(
    () => profilesQuery.data?.find((p) => p.id === selectedProfileId)?.name,
    [profilesQuery.data, selectedProfileId]
  );

  const activeFilterCount =
    (selectedProfileId ? 1 : 0) + (contentFilter !== 'all' ? 1 : 0);

  const hasFilters = Boolean(debouncedSearch || activeFilterCount > 0);

  const clearAllFilters = () => {
    setSelectedProfileId(undefined);
    setContentFilter('all');
    setSearchText('');
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await occasionsApi.remove(deleteTarget.id);
      invalidateAll();
      setDeleteTarget(null);
      showToast('Occasion deleted.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete occasion.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const renderOccasionCard = ({ item }: { item: Occasion }) => {
    const giftThumbnails = item.giftThumbnails ?? (item.coverThumbnailUrl ? [item.coverThumbnailUrl] : []);
    const moneyCount = item.moneyCount ?? 0;
    const totalMoneyPaise = item.totalMoneyPaise ?? 0;
    const familyProfiles = item.familyProfiles ?? [];
    const recentMoneyGifts = item.recentMoneyGifts ?? [];

    return (
      <AnimatedPressable
        onPress={() => safePush(`/occasions/${item.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${item.giftsCount} gifts, ${formatPaiseToInr(totalMoneyPaise)}`}
        pressScale={0.98}
        pressOpacity={0.94}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: pressed ? theme.primary : theme.border,
          },
        ]}
      >
        {/* Top Row: Icon + Name + Date + Actions */}
        <View style={styles.cardTopRow}>
          <View style={[styles.iconBox, { backgroundColor: theme.softLavender }]}>
            {item.coverThumbnailUrl ? (
              <Image
                source={{ uri: item.coverThumbnailUrl }}
                style={styles.fullImg}
                contentFit="cover"
                transition={150}
                cachePolicy="memory-disk"
              />
            ) : (
              <MaterialIcons name="celebration" size={24} color={theme.primaryAccent} />
            )}
          </View>

          <View style={styles.cardTitleWrap}>
            <AppText variant="titleMd" numberOfLines={1}>
              {item.name}
            </AppText>
            <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums numberOfLines={1}>
              {item.date ? formatFriendlyDate(item.date) : 'Date not added'}
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Options for ${item.name}`}
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              setActionOccasion(item);
            }}
            style={({ pressed }) => [
              styles.moreBtn,
              { backgroundColor: pressed ? theme.surfaceVariant : 'transparent' },
            ]}
          >
            <MaterialIcons name="more-vert" size={20} color={theme.onSurfaceVariant} />
          </Pressable>
        </View>

        {/* Stats Row: Total Gifts & Total Money */}
        <View style={styles.statsRow}>
          <View style={[styles.statPill, { backgroundColor: theme.surfaceVariant }]}>
            <MaterialIcons name="card-giftcard" size={15} color={theme.primaryAccent} />
            <AppText variant="labelMd" tabularNums>
              {item.giftsCount} {item.giftsCount === 1 ? 'gift' : 'gifts'}
            </AppText>
          </View>

          <View style={[styles.statPill, { backgroundColor: theme.softLavender }]}>
            <MaterialIcons name="currency-rupee" size={15} color={theme.primaryAccent} />
            <AppText variant="labelMd" color={theme.primaryAccent} tabularNums>
              {formatPaiseToInr(totalMoneyPaise)}
            </AppText>
            {moneyCount > 0 ? (
              <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums>
                ({moneyCount})
              </AppText>
            ) : null}
          </View>
        </View>

        {/* Associated Family Members */}
        {familyProfiles.length > 0 ? (
          <View style={styles.membersRow}>
            <MaterialIcons name="group" size={14} color={theme.onSurfaceVariant} />
            <View style={styles.membersWrap}>
              {familyProfiles.map((member) => (
                <View
                  key={member.id}
                  style={[
                    styles.memberPill,
                    { backgroundColor: theme.warmAccent, borderColor: theme.border },
                  ]}
                >
                  <AppText variant="labelSm" color={theme.onWarmAccent} numberOfLines={1}>
                    {member.name}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Associated Gift Photos Preview */}
        {giftThumbnails.length > 0 ? (
          <View style={styles.previewSection}>
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Gift photos
            </AppText>
            <View style={styles.thumbStrip}>
              {giftThumbnails.slice(0, 4).map((uri, idx) => (
                <View
                  key={`${item.id}_thumb_${idx}`}
                  style={[styles.thumbItem, { backgroundColor: theme.surfaceVariant }]}
                >
                  <Image
                    source={{ uri }}
                    style={styles.fullImg}
                    contentFit="cover"
                    transition={150}
                    cachePolicy="memory-disk"
                  />
                </View>
              ))}
              {item.giftsCount > 4 ? (
                <View
                  style={[
                    styles.thumbMore,
                    { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
                  ]}
                >
                  <AppText variant="labelMd" color={theme.primaryAccent} tabularNums>
                    +{item.giftsCount - 4}
                  </AppText>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Associated Monetary Gifts Preview */}
        {recentMoneyGifts.length > 0 ? (
          <View
            style={[
              styles.moneyPreviewBox,
              { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
            ]}
          >
            {recentMoneyGifts.slice(0, 2).map((m) => (
              <View key={m.id} style={styles.moneyPreviewRow}>
                <AppText variant="labelMd" numberOfLines={1} style={{ flex: 1 }}>
                  {m.senderName}
                  {m.familyProfile ? ` · For ${m.familyProfile.name}` : ''}
                </AppText>
                <AppText variant="labelLg" color={theme.primaryAccent} tabularNums>
                  {formatPaiseToInr(m.amountPaise)}
                </AppText>
              </View>
            ))}
            {moneyCount > 2 ? (
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                +{moneyCount - 2} more monetary {moneyCount - 2 === 1 ? 'record' : 'records'}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </AnimatedPressable>
    );
  };

  return (
    <ScreenContainer>
      {/* Dedicated Stack Header */}
      <StaggerEntrance index={0}>
        <ScreenHeader
          title="Occasions"
          subtitle={
            occasionsQuery.isLoading
              ? undefined
              : `${totalCount} ${totalCount === 1 ? 'occasion' : 'occasions'}${selectedProfileName ? ` · ${selectedProfileName}` : ''
              }`
          }
          onBack={() => safeBack()}
          rightSlot={
            <IconButton
              icon="add"
              accessibilityLabel="Add occasion"
              onPress={() => safePush('/occasions/manage')}
            />
          }
        />
      </StaggerEntrance>

      {/* Search & Filters */}
      <StaggerEntrance index={1} style={styles.controls}>
        <SearchBar
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search"
        />

        <View style={styles.chipsBar}>
          <FilterChip
            label={activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filters'}
            icon="tune"
            selected={activeFilterCount > 0}
            onPress={() => setFilterSheetOpen(true)}
          />
          <FilterChip
            label={SORT_LABELS[sort]}
            icon="swap-vert"
            selected={sort !== 'newest'}
            onPress={() => setSortSheetOpen(true)}
          />
          {selectedProfileName ? (
            <FilterChip
              label={selectedProfileName}
              selected
              onPress={() => setSelectedProfileId(undefined)}
            />
          ) : null}
          {hasFilters ? (
            <Pressable onPress={clearAllFilters} style={styles.clearLink}>
              <AppText variant="labelMd" color={theme.primaryAccent}>
                Clear all
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </StaggerEntrance>

      {/* Content */}
      {occasionsQuery.isLoading ? (
        <View style={styles.padded}>
          <CardListSkeleton count={4} />
        </View>
      ) : occasionsQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message={
              occasionsQuery.error instanceof ApiClientError
                ? occasionsQuery.error.message
                : 'Unable to load occasions.'
            }
            onRetry={() => occasionsQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={occasions}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (occasionsQuery.hasNextPage && !occasionsQuery.isFetchingNextPage) {
              void occasionsQuery.fetchNextPage();
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={occasionsQuery.isRefetching && !occasionsQuery.isFetchingNextPage}
              onRefresh={() => {
                void occasionsQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            hasFilters ? (
              <EmptyState
                icon="search-off"
                title="No matching occasions"
                message="Try adjusting your search or clearing active filters."
                actionLabel="Clear filters"
                onAction={clearAllFilters}
              />
            ) : (
              <EmptyState
                icon="celebration"
                title="No occasions yet"
                message="Create celebrations like First Birthday, Diwali, or Eid to group gifts and money blessings together."
                actionLabel="Create occasion"
                onAction={() => safePush('/occasions/manage')}
              />
            )
          }
          ListFooterComponent={
            occasionsQuery.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.primary} />
              </View>
            ) : undefined
          }
          renderItem={renderOccasionCard}
        />
      )}

      {/* Filter Bottom Sheet */}
      <AppBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter occasions"
      >
        {(profilesQuery.data?.length ?? 0) > 0 ? (
          <View style={styles.sheetSection}>
            <AppText variant="labelMd">Associated family member</AppText>
            <View style={styles.wrapChips}>
              <FilterChip
                label="Everyone"
                selected={!selectedProfileId}
                onPress={() => setSelectedProfileId(undefined)}
              />
              {profilesQuery.data?.map((p) => (
                <FilterChip
                  key={p.id}
                  label={p.name}
                  selected={selectedProfileId === p.id}
                  onPress={() =>
                    setSelectedProfileId((prev) => (prev === p.id ? undefined : p.id))
                  }
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.sheetSection}>
          <AppText variant="labelMd">Records included</AppText>
          <View style={styles.wrapChips}>
            {(Object.keys(CONTENT_FILTER_LABELS) as ContentFilter[]).map((key) => (
              <FilterChip
                key={key}
                label={CONTENT_FILTER_LABELS[key]}
                selected={contentFilter === key}
                onPress={() => setContentFilter(key)}
              />
            ))}
          </View>
        </View>

        <View style={styles.sheetActions}>
          <AppButton
            label="Reset"
            variant="secondary"
            fullWidth={false}
            style={{ flex: 1 }}
            onPress={() => {
              setSelectedProfileId(undefined);
              setContentFilter('all');
            }}
          />
          <AppButton
            label="Apply"
            fullWidth={false}
            style={{ flex: 1 }}
            onPress={() => setFilterSheetOpen(false)}
          />
        </View>
      </AppBottomSheet>

      {/* Sort Bottom Sheet */}
      <AppBottomSheet
        visible={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title="Sort occasions by"
      >
        {(Object.keys(SORT_LABELS) as OccasionSortOption[]).map((key) => {
          const active = sort === key;
          return (
            <Pressable
              key={key}
              onPress={() => {
                setSort(key);
                setSortSheetOpen(false);
              }}
              style={[
                styles.sortOption,
                {
                  backgroundColor: active ? theme.softLavender : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <AppText
                variant="labelLg"
                color={active ? theme.primaryAccent : theme.onSurface}
              >
                {SORT_LABELS[key]}
              </AppText>
              {active ? (
                <MaterialIcons name="check" size={20} color={theme.primaryAccent} />
              ) : null}
            </Pressable>
          );
        })}
      </AppBottomSheet>

      {/* Quick Occasion Actions */}
      <AppBottomSheet
        visible={Boolean(actionOccasion)}
        onClose={() => setActionOccasion(null)}
        title={actionOccasion?.name ?? 'Occasion options'}
      >
        {actionOccasion ? (
          <>
            <AppButton
              label="View occasion details"
              variant="secondary"
              icon="visibility"
              onPress={() => {
                const target = actionOccasion;
                setActionOccasion(null);
                safePush(`/occasions/${target.id}`);
              }}
            />
            <AppButton
              label="Edit occasion"
              variant="secondary"
              icon="edit"
              onPress={() => {
                const target = actionOccasion;
                setActionOccasion(null);
                safePush({ pathname: '/occasions/manage', params: { id: target.id } });
              }}
            />
            <AppButton
              label="Delete occasion"
              variant="danger"
              icon="delete-outline"
              onPress={() => {
                const target = actionOccasion;
                setActionOccasion(null);
                setDeleteTarget(target);
              }}
            />
          </>
        ) : null}
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete this occasion?"
        message="Gifts and money records linked to this occasion will remain saved without an occasion label."
        confirmLabel={deleting ? 'Deleting...' : 'Delete occasion'}
        destructive
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  controls: {
    paddingHorizontal: Spacing.pageMargin,
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  chipsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  clearLink: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  padded: {
    paddingHorizontal: Spacing.pageMargin,
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  cardTitleWrap: {
    flex: 1,
    gap: 2,
  },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  membersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  membersWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  memberPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  previewSection: {
    gap: Spacing.xs,
  },
  thumbStrip: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  thumbItem: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  thumbMore: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moneyPreviewBox: {
    borderRadius: Radius.default,
    borderWidth: 1,
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  moneyPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  sheetSection: {
    gap: Spacing.sm,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  sheetActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
  sortOption: {
    minHeight: 52,
    borderRadius: Radius.default,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
