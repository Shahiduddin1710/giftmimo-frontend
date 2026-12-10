import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { FilterChip } from '@/components/ui/FilterChip';
import { GiftCard } from '@/components/ui/GiftCard';
import { SearchBar } from '@/components/ui/SearchBar';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import {
  useFamilyProfilesQuery,
  useInfiniteGiftsQuery,
  useOccasionsQuery,
} from '@/features/gifts/useGiftQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiClientError } from '@/services/apiClient';
import { useAppTheme } from '@/theme/ThemeContext';
import { Gift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatMonthYear } from '@/utils/date';

const CATEGORIES = [
  'Toys',
  'Clothes',
  'Books',
  'Electronics',
  'Jewellery',
  'Cash / Shagun',
  'Other',
];

type SortOption = 'newest' | 'oldest' | 'title_asc';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  title_asc: 'Name A–Z',
};

type ListRow =
  | { kind: 'header'; key: string; title: string }
  | { kind: 'pair'; key: string; items: [Gift, Gift?] }
  | { kind: 'single'; key: string; item: Gift };

export default function GiftsScreen() {
  const theme = useAppTheme();

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  const [isListView, setIsListView] = useState(false);
  const [sort, setSort] = useState<SortOption>('newest');
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>();
  const [selectedOccasionId, setSelectedOccasionId] = useState<string | undefined>();
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>();

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const profilesQuery = useFamilyProfilesQuery();
  const occasionsQuery = useOccasionsQuery();

  const giftsQuery = useInfiniteGiftsQuery({
    q: debouncedSearch || undefined,
    familyProfileId: selectedProfileId,
    occasionId: selectedOccasionId,
    category: selectedCategory,
    sort,
    limit: 20,
  });

  const allGifts = useMemo(
    () => giftsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [giftsQuery.data]
  );

  const totalCount = giftsQuery.data?.pages[0]?.pagination.total ?? 0;

  const activeFilterCount =
    (selectedProfileId ? 1 : 0) +
    (selectedOccasionId ? 1 : 0) +
    (selectedCategory ? 1 : 0);

  const rows = useMemo<ListRow[]>(() => {
    if (allGifts.length === 0) return [];

    if (sort === 'title_asc') {
      if (isListView) {
        return allGifts.map((item) => ({ kind: 'single', key: item.id, item }));
      }
      const out: ListRow[] = [];
      for (let i = 0; i < allGifts.length; i += 2) {
        out.push({
          kind: 'pair',
          key: `pair_${allGifts[i].id}`,
          items: [allGifts[i], allGifts[i + 1]],
        });
      }
      return out;
    }

    const out: ListRow[] = [];
    let currentMonth = '';
    let bucket: Gift[] = [];

    const flushBucket = () => {
      if (bucket.length === 0) return;
      if (isListView) {
        bucket.forEach((item) => out.push({ kind: 'single', key: item.id, item }));
      } else {
        for (let i = 0; i < bucket.length; i += 2) {
          out.push({
            kind: 'pair',
            key: `pair_${bucket[i].id}`,
            items: [bucket[i], bucket[i + 1]],
          });
        }
      }
      bucket = [];
    };

    for (const gift of allGifts) {
      const monthLabel = formatMonthYear(gift.receivedDate);
      if (monthLabel !== currentMonth) {
        flushBucket();
        currentMonth = monthLabel;
        out.push({ kind: 'header', key: `hdr_${monthLabel}`, title: monthLabel });
      }
      bucket.push(gift);
    }
    flushBucket();
    return out;
  }, [allGifts, isListView, sort]);

  const clearAllFilters = () => {
    setSelectedProfileId(undefined);
    setSelectedOccasionId(undefined);
    setSelectedCategory(undefined);
    setSearchText('');
  };

  return (
    <ScreenContainer edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <IconButton
            icon="arrow-back"
            accessibilityLabel="Back to Home"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
          />
          <AppText variant="headlineMd">My Gifts.</AppText>
        </View>
        <AppText variant="labelMd" color={theme.onSurfaceVariant} tabularNums>
          {totalCount} {totalCount === 1 ? 'memory' : 'memories'}
        </AppText>
      </View>

      {/* Search & Filter Controls */}
      <View style={styles.controls}>
        <SearchBar value={searchText} onChangeText={setSearchText} />

        <View style={styles.chipRow}>
          <View style={styles.leftChips}>
            <FilterChip
              label={activeFilterCount > 0 ? `Filter (${activeFilterCount})` : 'Filter'}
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
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isListView ? 'Switch to grid view' : 'Switch to list view'}
            onPress={() => setIsListView((v) => !v)}
            style={[
              styles.viewToggle,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons
              name={isListView ? 'grid-view' : 'view-list'}
              size={20}
              color={theme.onSurface}
            />
          </Pressable>
        </View>
      </View>

      {/* Content */}
      {giftsQuery.isLoading ? (
        <View style={styles.padded}>
          <GiftGridSkeleton count={6} />
        </View>
      ) : giftsQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message={
              giftsQuery.error instanceof ApiClientError
                ? giftsQuery.error.message
                : 'Unable to load your gifts.'
            }
            onRetry={() => giftsQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (giftsQuery.hasNextPage && !giftsQuery.isFetchingNextPage) {
              void giftsQuery.fetchNextPage();
            }
          }}
          refreshControl={
            <RefreshControl
              refreshing={giftsQuery.isRefetching && !giftsQuery.isFetchingNextPage}
              onRefresh={() => {
                void giftsQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="redeem"
              title={
                debouncedSearch || activeFilterCount > 0
                  ? 'No matching gifts'
                  : 'No gifts saved yet'
              }
              message={
                debouncedSearch || activeFilterCount > 0
                  ? 'Try adjusting your search or clearing active filters.'
                  : 'Tap the + button below to save your first gift memory.'
              }
              actionLabel={
                debouncedSearch || activeFilterCount > 0 ? 'Clear filters' : 'Add gift'
              }
              onAction={
                debouncedSearch || activeFilterCount > 0
                  ? clearAllFilters
                  : () => router.push('/gift/capture')
              }
            />
          }
          ListFooterComponent={
            giftsQuery.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.primary} />
              </View>
            ) : undefined
          }
          renderItem={({ item: row }) => {
            if (row.kind === 'header') {
              return (
                <AppText variant="titleMd" style={styles.monthHeader}>
                  {row.title}
                </AppText>
              );
            }

            if (row.kind === 'single') {
              return (
                <View style={styles.rowSpacing}>
                  <GiftCard
                    gift={row.item}
                    layout="list"
                    onPress={(g) => router.push(`/gift/${g.id}`)}
                  />
                </View>
              );
            }

            const [first, second] = row.items;
            return (
              <View style={styles.pairRow}>
                <View style={styles.pairCol}>
                  <GiftCard
                    gift={first}
                    onPress={(g) => router.push(`/gift/${g.id}`)}
                  />
                </View>
                <View style={styles.pairCol}>
                  {second ? (
                    <GiftCard
                      gift={second}
                      onPress={(g) => router.push(`/gift/${g.id}`)}
                    />
                  ) : null}
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Filter Bottom Sheet */}
      <AppBottomSheet
        visible={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter gifts"
      >
        {(profilesQuery.data?.length ?? 0) > 0 ? (
          <View style={styles.sheetSection}>
            <AppText variant="labelMd">Family profile</AppText>
            <View style={styles.wrapChips}>
              <FilterChip
                label="All"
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

        {(occasionsQuery.data?.length ?? 0) > 0 ? (
          <View style={styles.sheetSection}>
            <AppText variant="labelMd">Occasion</AppText>
            <View style={styles.wrapChips}>
              <FilterChip
                label="All"
                selected={!selectedOccasionId}
                onPress={() => setSelectedOccasionId(undefined)}
              />
              {occasionsQuery.data?.map((o) => (
                <FilterChip
                  key={o.id}
                  label={o.name}
                  selected={selectedOccasionId === o.id}
                  onPress={() =>
                    setSelectedOccasionId((prev) => (prev === o.id ? undefined : o.id))
                  }
                />
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.sheetSection}>
          <AppText variant="labelMd">Category</AppText>
          <View style={styles.wrapChips}>
            <FilterChip
              label="All"
              selected={!selectedCategory}
              onPress={() => setSelectedCategory(undefined)}
            />
            {CATEGORIES.map((cat) => (
              <FilterChip
                key={cat}
                label={cat}
                selected={selectedCategory === cat}
                onPress={() =>
                  setSelectedCategory((prev) => (prev === cat ? undefined : cat))
                }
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
              setSelectedOccasionId(undefined);
              setSelectedCategory(undefined);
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
        title="Sort gifts by"
      >
        {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => {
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  controls: {
    paddingHorizontal: Spacing.pageMargin,
    gap: Spacing.md,
    paddingBottom: Spacing.md,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  leftChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  viewToggle: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    paddingHorizontal: Spacing.pageMargin,
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
  },
  monthHeader: {
    marginTop: Spacing.md,
    marginBottom: Spacing.md,
  },
  pairRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  pairCol: {
    flex: 1,
  },
  rowSpacing: {
    marginBottom: Spacing.md,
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
