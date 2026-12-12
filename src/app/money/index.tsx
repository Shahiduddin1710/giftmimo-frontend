import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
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
  useOccasionsQuery,
} from '@/features/gifts/useGiftQueries';
import { MoneyTransactionCard } from '@/features/money/MoneyTransactionCard';
import {
  useInfiniteMoneyQuery,
  useInvalidateMoneyData,
  useMoneySummaryQuery,
} from '@/features/money/useMoneyQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiClientError } from '@/services/apiClient';
import { moneyApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safeBack, safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { MoneyGift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate, formatMonthYear } from '@/utils/date';

type MoneySortOption = 'newest' | 'oldest' | 'amount_desc' | 'amount_asc';
type DatePreset = 'all' | 'this_month' | 'last_30' | 'last_90' | 'custom';

const SORT_LABELS: Record<MoneySortOption, string> = {
  newest: 'Newest',
  oldest: 'Oldest',
  amount_desc: 'Highest ₹',
  amount_asc: 'Lowest ₹',
};

const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  all: 'All time',
  this_month: 'This month',
  last_30: 'Last 30 days',
  last_90: 'Last 3 months',
  custom: 'Custom dates',
};

type ListRow =
  | { kind: 'header'; key: string; title: string }
  | { kind: 'item'; key: string; item: MoneyGift };

function toStartOfDayIso(d: Date): string {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy.toISOString();
}

function toEndOfDayIso(d: Date): string {
  const copy = new Date(d);
  copy.setHours(23, 59, 59, 999);
  return copy.toISOString();
}

function resolveDateRange(
  preset: DatePreset,
  customFrom: Date | null,
  customTo: Date | null
): { fromDate?: string; toDate?: string } {
  const now = new Date();
  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { fromDate: toStartOfDayIso(start), toDate: toEndOfDayIso(now) };
  }
  if (preset === 'last_30') {
    const start = new Date(now);
    start.setDate(start.getDate() - 30);
    return { fromDate: toStartOfDayIso(start), toDate: toEndOfDayIso(now) };
  }
  if (preset === 'last_90') {
    const start = new Date(now);
    start.setDate(start.getDate() - 90);
    return { fromDate: toStartOfDayIso(start), toDate: toEndOfDayIso(now) };
  }
  if (preset === 'custom') {
    return {
      ...(customFrom ? { fromDate: toStartOfDayIso(customFrom) } : {}),
      ...(customTo ? { toDate: toEndOfDayIso(customTo) } : {}),
    };
  }
  return {};
}

export default function MoneyScreen() {
  const theme = useAppTheme();
  const params = useLocalSearchParams<{ familyProfileId?: string }>();
  const invalidateMoney = useInvalidateMoneyData();
  const showToast = useToastStore((s) => s.showToast);

  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText.trim(), 300);
  const [sort, setSort] = useState<MoneySortOption>('newest');
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>(
    params.familyProfileId || undefined
  );
  const [selectedOccasionId, setSelectedOccasionId] = useState<string | undefined>();
  const [selectedSenderName, setSelectedSenderName] = useState<string | undefined>();
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFromDate, setCustomFromDate] = useState<Date | null>(null);
  const [customToDate, setCustomToDate] = useState<Date | null>(null);
  const [pickingBound, setPickingBound] = useState<'from' | 'to' | null>(null);

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [actionRecord, setActionRecord] = useState<MoneyGift | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MoneyGift | null>(null);
  const [deleting, setDeleting] = useState(false);

  const profilesQuery = useFamilyProfilesQuery();
  const occasionsQuery = useOccasionsQuery();

  const dateBounds = useMemo(
    () => resolveDateRange(datePreset, customFromDate, customToDate),
    [datePreset, customFromDate, customToDate]
  );

  const filterParams = useMemo(
    () => ({
      q: debouncedSearch || undefined,
      familyProfileId: selectedProfileId,
      occasionId: selectedOccasionId,
      senderName: selectedSenderName,
      ...dateBounds,
    }),
    [debouncedSearch, selectedProfileId, selectedOccasionId, selectedSenderName, dateBounds]
  );

  const summaryQuery = useMoneySummaryQuery(filterParams);
  const moneyQuery = useInfiniteMoneyQuery({
    ...filterParams,
    sort,
    limit: 20,
  });

  const allRecords = useMemo(
    () => moneyQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [moneyQuery.data]
  );

  const hasFilters = Boolean(
    debouncedSearch ||
      selectedProfileId ||
      selectedOccasionId ||
      selectedSenderName ||
      datePreset !== 'all'
  );

  const activeFilterCount =
    (selectedProfileId ? 1 : 0) +
    (selectedOccasionId ? 1 : 0) +
    (selectedSenderName ? 1 : 0) +
    (datePreset !== 'all' ? 1 : 0);

  const rows = useMemo<ListRow[]>(() => {
    if (allRecords.length === 0) return [];
    if (sort === 'amount_desc' || sort === 'amount_asc') {
      return allRecords.map((item) => ({ kind: 'item', key: item.id, item }));
    }

    const out: ListRow[] = [];
    let currentMonth = '';
    for (const record of allRecords) {
      const monthLabel = formatMonthYear(record.receivedDate);
      if (monthLabel !== currentMonth) {
        currentMonth = monthLabel;
        out.push({ kind: 'header', key: `hdr_${monthLabel}`, title: monthLabel });
      }
      out.push({ kind: 'item', key: record.id, item: record });
    }
    return out;
  }, [allRecords, sort]);

  const clearAllFilters = () => {
    setSelectedProfileId(undefined);
    setSelectedOccasionId(undefined);
    setSelectedSenderName(undefined);
    setDatePreset('all');
    setCustomFromDate(null);
    setCustomToDate(null);
    setSearchText('');
  };

  const handleOpenAddMoney = () => {
    const validProfileId =
      selectedProfileId && selectedProfileId !== 'unassigned' ? selectedProfileId : undefined;
    safePush({
      pathname: '/money/add',
      params: {
        returnTo: 'money',
        ...(validProfileId ? { familyProfileId: validProfileId } : {}),
      },
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await moneyApi.remove(deleteTarget.id);
      invalidateMoney();
      setDeleteTarget(null);
      showToast('Money record deleted.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete money record.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const summary = summaryQuery.data;
  const displayTotalPaise = hasFilters
    ? (summary?.filteredTotalPaise ?? 0)
    : (summary?.totalPaise ?? 0);
  const displayCount = hasFilters
    ? (summary?.filteredCount ?? 0)
    : (summary?.totalCount ?? 0);
  const byRecipient = summary?.byRecipient ?? [];
  const recentSenders = summary?.recentSenders ?? [];

  const headerComponent = (
    <View style={styles.topSection}>
      {/* Hero Total Card */}
      <StaggerEntrance index={2} style={[styles.heroCard, { backgroundColor: theme.primary }]}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroCopy}>
            <AppText variant="labelMd" color={theme.onPrimaryMuted}>
              {hasFilters ? 'Filtered total received' : 'Total money received'}
            </AppText>
            <AppText variant="headlineLg" color={theme.onPrimary} tabularNums>
              {summaryQuery.isLoading ? '₹0' : formatPaiseToInr(displayTotalPaise)}
            </AppText>
            <AppText variant="labelSm" color={theme.onPrimarySubtle}>
              {displayCount} {displayCount === 1 ? 'record' : 'records'}
              {hasFilters && summary
                ? ` of ${formatPaiseToInr(summary.totalPaise)} overall`
                : ''}
            </AppText>
          </View>
          <AnimatedPressable
            onPress={handleOpenAddMoney}
            accessibilityRole="button"
            accessibilityLabel="Add Money"
            pressScale={0.95}
            haptic="light"
            style={({ pressed }) => [
              styles.heroAddBtn,
              {
                backgroundColor: theme.onPrimary,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <MaterialIcons name="add" size={20} color={theme.primaryDark} />
            <AppText variant="labelLg" color={theme.primaryDark}>
              Add Money
            </AppText>
          </AnimatedPressable>
        </View>
      </StaggerEntrance>

      {/* Per-Child / Family Member Totals */}
      {byRecipient.length > 0 ? (
        <View style={styles.breakdownSection}>
          <AppText variant="labelMd" color={theme.onSurfaceVariant}>
            By family member
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.breakdownRow}
          >
            <Pressable
              onPress={() => setSelectedProfileId(undefined)}
              style={[
                styles.memberCard,
                {
                  backgroundColor: !selectedProfileId ? theme.softLavender : theme.surface,
                  borderColor: !selectedProfileId ? theme.primary : theme.border,
                },
              ]}
            >
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Everyone
              </AppText>
              <AppText
                variant="titleMd"
                color={!selectedProfileId ? theme.primaryAccent : theme.onSurface}
                tabularNums
              >
                {formatPaiseToInr(summary?.totalPaise ?? 0)}
              </AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                {summary?.totalCount ?? 0} {(summary?.totalCount ?? 0) === 1 ? 'gift' : 'gifts'}
              </AppText>
            </Pressable>

            {byRecipient.map((entry) => {
              const filterVal = entry.familyProfileId ?? 'unassigned';
              const isSelected = selectedProfileId === filterVal;
              return (
                <Pressable
                  key={filterVal}
                  onPress={() =>
                    setSelectedProfileId((prev) => (prev === filterVal ? undefined : filterVal))
                  }
                  style={[
                    styles.memberCard,
                    {
                      backgroundColor: isSelected ? theme.softLavender : theme.surface,
                      borderColor: isSelected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <AppText variant="labelSm" color={theme.onSurfaceVariant} numberOfLines={1}>
                    {entry.name}
                  </AppText>
                  <AppText
                    variant="titleMd"
                    color={isSelected ? theme.primaryAccent : theme.onSurface}
                    tabularNums
                  >
                    {formatPaiseToInr(entry.totalPaise)}
                  </AppText>
                  <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                    {entry.count} {entry.count === 1 ? 'gift' : 'gifts'}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* History Section Heading */}
      {rows.length > 0 ? (
        <View style={styles.historyTitleRow}>
          <AppText variant="titleMd">
            {hasFilters ? 'Matching records' : 'Recent & full history'}
          </AppText>
          <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums>
            {displayCount} {displayCount === 1 ? 'entry' : 'entries'}
          </AppText>
        </View>
      ) : null}
    </View>
  );

  return (
    <ScreenContainer>
      {/* Dedicated Stack Header */}
      <StaggerEntrance index={0}>
        <ScreenHeader
          title="Money"
          subtitle={
            summaryQuery.isLoading
              ? undefined
              : `${displayCount} ${displayCount === 1 ? 'record' : 'records'}`
          }
          onBack={() => safeBack()}
          rightSlot={
            <IconButton
              icon="add"
              accessibilityLabel="Add Money"
              onPress={handleOpenAddMoney}
            />
          }
        />
      </StaggerEntrance>

      {/* Search & Filters */}
      <StaggerEntrance index={1} style={styles.controls}>
        <SearchBar
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search sender, child, occasion, notes..."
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
            icon="sort"
            selected={sort !== 'newest'}
            onPress={() => setSortSheetOpen(true)}
          />
          {datePreset !== 'all' ? (
            <FilterChip
              label={DATE_PRESET_LABELS[datePreset]}
              selected
              onPress={() => setDatePreset('all')}
            />
          ) : null}
          {activeFilterCount > 0 || searchText ? (
            <Pressable onPress={clearAllFilters} style={styles.clearLink}>
              <AppText variant="labelMd" color={theme.primaryAccent}>
                Clear all
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </StaggerEntrance>

      {/* Content */}
      {moneyQuery.isLoading ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          {headerComponent}
          <CardListSkeleton count={4} />
        </ScrollView>
      ) : moneyQuery.isError ? (
        <ScrollView contentContainerStyle={styles.listContent}>
          {headerComponent}
          <ErrorState
            message={
              moneyQuery.error instanceof ApiClientError
                ? moneyQuery.error.message
                : 'Could not load money records.'
            }
            onRetry={() => {
              void summaryQuery.refetch();
              void moneyQuery.refetch();
            }}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={headerComponent}
          refreshControl={
            <RefreshControl
              refreshing={moneyQuery.isRefetching || summaryQuery.isRefetching}
              onRefresh={() => {
                void summaryQuery.refetch();
                void moneyQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (moneyQuery.hasNextPage && !moneyQuery.isFetchingNextPage) {
              void moneyQuery.fetchNextPage();
            }
          }}
          ListEmptyComponent={
            hasFilters ? (
              <EmptyState
                icon="search-off"
                title="No matching money records"
                message="Try adjusting your search or clearing the active filters."
                actionLabel="Clear filters"
                onAction={clearAllFilters}
              />
            ) : (
              <EmptyState
                icon="currency-rupee"
                title="No money gifts recorded yet"
                message="Keep track of shagun, Eidi, and birthday blessings received by your children in one place."
                actionLabel="Add Money"
                onAction={handleOpenAddMoney}
              />
            )
          }
          ListFooterComponent={
            moneyQuery.isFetchingNextPage ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            if (item.kind === 'header') {
              return (
                <AppText
                  variant="labelMd"
                  color={theme.onSurfaceVariant}
                  style={styles.monthHeader}
                >
                  {item.title}
                </AppText>
              );
            }
            return (
              <MoneyTransactionCard
                item={item.item}
                onMore={(entry) => setActionRecord(entry)}
                onPress={(entry) => safePush(`/money/${entry.id}`)}
              />
            );
          }}
        />
      )}

      {/* Filter Bottom Sheet */}
      <AppBottomSheet
        visible={filterSheetOpen}
        onClose={() => {
          setPickingBound(null);
          setFilterSheetOpen(false);
        }}
        title="Filter money records"
      >
        <View style={styles.sheetContent}>
          {(profilesQuery.data?.length ?? 0) > 0 ? (
            <View style={styles.sheetBlock}>
              <AppText variant="labelMd">Recipient</AppText>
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

          {(occasionsQuery.data?.length ?? 0) > 0 ? (
            <View style={styles.sheetBlock}>
              <AppText variant="labelMd">Occasion</AppText>
              <View style={styles.wrapChips}>
                <FilterChip
                  label="All occasions"
                  selected={!selectedOccasionId}
                  onPress={() => setSelectedOccasionId(undefined)}
                />
                {occasionsQuery.data?.map((occ) => (
                  <FilterChip
                    key={occ.id}
                    label={occ.name}
                    selected={selectedOccasionId === occ.id}
                    onPress={() =>
                      setSelectedOccasionId((prev) => (prev === occ.id ? undefined : occ.id))
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}

          {recentSenders.length > 0 ? (
            <View style={styles.sheetBlock}>
              <AppText variant="labelMd">Sender</AppText>
              <View style={styles.wrapChips}>
                <FilterChip
                  label="All senders"
                  selected={!selectedSenderName}
                  onPress={() => setSelectedSenderName(undefined)}
                />
                {recentSenders.slice(0, 8).map((s) => (
                  <FilterChip
                    key={s.name}
                    label={s.name}
                    selected={selectedSenderName === s.name}
                    onPress={() =>
                      setSelectedSenderName((prev) => (prev === s.name ? undefined : s.name))
                    }
                  />
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.sheetBlock}>
            <AppText variant="labelMd">Date range</AppText>
            <View style={styles.wrapChips}>
              {(Object.keys(DATE_PRESET_LABELS) as DatePreset[]).map((preset) => (
                <FilterChip
                  key={preset}
                  label={DATE_PRESET_LABELS[preset]}
                  selected={datePreset === preset}
                  onPress={() => {
                    setDatePreset(preset);
                    if (preset !== 'custom') {
                      setPickingBound(null);
                    }
                  }}
                />
              ))}
            </View>

            {datePreset === 'custom' ? (
              <View style={styles.customDateRow}>
                <Pressable
                  onPress={() => setPickingBound('from')}
                  style={[
                    styles.dateBtn,
                    { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
                  ]}
                >
                  <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                    From
                  </AppText>
                  <AppText variant="labelMd" tabularNums>
                    {customFromDate ? formatFriendlyDate(customFromDate) : 'Select date'}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => setPickingBound('to')}
                  style={[
                    styles.dateBtn,
                    { backgroundColor: theme.surfaceVariant, borderColor: theme.border },
                  ]}
                >
                  <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                    To
                  </AppText>
                  <AppText variant="labelMd" tabularNums>
                    {customToDate ? formatFriendlyDate(customToDate) : 'Today'}
                  </AppText>
                </Pressable>
              </View>
            ) : null}

            {pickingBound ? (
              <DateTimePicker
                value={
                  pickingBound === 'from'
                    ? (customFromDate ?? new Date())
                    : (customToDate ?? new Date())
                }
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                themeVariant={theme.mode}
                maximumDate={new Date()}
                onChange={(_event, pickedDate) => {
                  const activeBound = pickingBound;
                  if (Platform.OS !== 'ios') {
                    setPickingBound(null);
                  }
                  if (pickedDate) {
                    if (activeBound === 'from') {
                      setCustomFromDate(pickedDate);
                    } else {
                      setCustomToDate(pickedDate);
                    }
                  }
                }}
              />
            ) : null}
          </View>

          <View style={styles.sheetActions}>
            <AppButton
              label="Apply filters"
              onPress={() => {
                setPickingBound(null);
                setFilterSheetOpen(false);
              }}
            />
            {activeFilterCount > 0 ? (
              <AppButton
                label="Reset filters"
                variant="secondary"
                onPress={() => {
                  clearAllFilters();
                  setFilterSheetOpen(false);
                }}
              />
            ) : null}
          </View>
        </View>
      </AppBottomSheet>

      {/* Sort Bottom Sheet */}
      <AppBottomSheet
        visible={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title="Sort money records"
      >
        <View style={styles.sheetContent}>
          {(['newest', 'oldest', 'amount_desc', 'amount_asc'] as MoneySortOption[]).map(
            (opt) => (
              <Pressable
                key={opt}
                onPress={() => {
                  setSort(opt);
                  setSortSheetOpen(false);
                }}
                style={[
                  styles.sortOption,
                  {
                    backgroundColor: sort === opt ? theme.softLavender : theme.surface,
                    borderColor: sort === opt ? theme.primary : theme.border,
                  },
                ]}
              >
                <AppText
                  variant="labelLg"
                  color={sort === opt ? theme.primaryAccent : theme.onSurface}
                >
                  {SORT_LABELS[opt]}
                </AppText>
                {sort === opt ? (
                  <MaterialIcons name="check" size={20} color={theme.primaryAccent} />
                ) : null}
              </Pressable>
            )
          )}
        </View>
      </AppBottomSheet>

      {/* Quick Money Record Actions */}
      <AppBottomSheet
        visible={Boolean(actionRecord)}
        onClose={() => setActionRecord(null)}
        title={
          actionRecord
            ? `${formatPaiseToInr(actionRecord.amountPaise)} · ${actionRecord.senderName}`
            : 'Money record'
        }
      >
        {actionRecord ? (
          <>
            <AppButton
              label="View record details"
              variant="secondary"
              icon="visibility"
              onPress={() => {
                const target = actionRecord;
                setActionRecord(null);
                safePush(`/money/${target.id}`);
              }}
            />
            <AppButton
              label="Edit money record"
              variant="secondary"
              icon="edit"
              onPress={() => {
                const target = actionRecord;
                setActionRecord(null);
                safePush(`/money/edit/${target.id}`);
              }}
            />
            <AppButton
              label="Delete record"
              variant="danger"
              icon="delete-outline"
              onPress={() => {
                const target = actionRecord;
                setActionRecord(null);
                setDeleteTarget(target);
              }}
            />
          </>
        ) : null}
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete money record?"
        message="This record will be permanently removed and your totals will update."
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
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
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  topSection: {
    gap: Spacing.lg,
    paddingBottom: Spacing.xs,
  },
  heroCard: {
    borderRadius: Radius.md,
    padding: Spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  heroCopy: {
    flex: 1,
    gap: 4,
  },
  heroAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    minHeight: 44,
    borderRadius: Radius.full,
  },
  breakdownSection: {
    gap: Spacing.sm,
  },
  breakdownRow: {
    gap: Spacing.sm,
  },
  memberCard: {
    minWidth: 132,
    borderRadius: Radius.default,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 2,
  },
  historyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xs,
  },
  monthHeader: {
    paddingTop: Spacing.sm,
    paddingBottom: 2,
  },
  skeletonList: {
    gap: Spacing.md,
  },
  skeletonCard: {
    height: 82,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  sheetContent: {
    gap: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  sheetBlock: {
    gap: Spacing.sm,
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  customDateRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  dateBtn: {
    flex: 1,
    borderRadius: Radius.default,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 2,
  },
  sheetActions: {
    gap: Spacing.sm,
  },
  sortOption: {
    minHeight: 50,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.default,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
