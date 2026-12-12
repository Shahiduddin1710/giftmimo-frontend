import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GiftCard } from '@/components/ui/GiftCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import {
  EmptyState,
  ErrorState,
  GiftGridSkeleton,
  OccasionDetailSkeleton,
} from '@/components/ui/StateViews';
import { useInvalidateGiftData, useOccasionDetailQuery } from '@/features/gifts/useGiftQueries';
import { MoneyTransactionCard } from '@/features/money/MoneyTransactionCard';
import { ApiClientError } from '@/services/apiClient';
import { occasionsApi } from '@/services/giftmimoApi';
import { useGiftDraftStore } from '@/store/giftDraftStore';
import { useToastStore } from '@/store/toastStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate } from '@/utils/date';

export default function OccasionDetailsScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const invalidateAll = useInvalidateGiftData();
  const clearSelectedImage = useGiftDraftStore((s) => s.clearSelectedImage);
  const showToast = useToastStore((s) => s.showToast);

  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const detailQuery = useOccasionDetailQuery(id || '');
  const isFetchingInitialDetails = detailQuery.isPlaceholderData && detailQuery.isFetching;

  const occasion = detailQuery.data?.occasion;
  const gifts = detailQuery.data?.gifts ?? [];
  const moneyGifts = detailQuery.data?.moneyGifts ?? [];
  const familyProfiles = occasion?.familyProfiles ?? [];
  const totalMoneyPaise = occasion?.totalMoneyPaise ?? 0;
  const moneyCount = occasion?.moneyCount ?? moneyGifts.length;

  const handleOpenAddGift = () => {
    if (!occasion) return;
    clearSelectedImage();
    safePush({
      pathname: '/gift/add',
      params: { occasionName: occasion.name, returnTo: 'occasion' },
    });
  };

  const handleOpenAddMoney = () => {
    if (!occasion) return;
    safePush({
      pathname: '/money/add',
      params: { occasionName: occasion.name, returnTo: 'occasion' },
    });
  };

  const handleDelete = async () => {
    if (!id || deleting) return;
    setDeleting(true);
    try {
      await occasionsApi.remove(id);
      invalidateAll();
      setDeleteOpen(false);
      showToast('Occasion deleted.', 'success');
      router.back();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete occasion.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={occasion?.name || 'Occasion'}
        subtitle={
          occasion
            ? `${occasion.giftsCount} ${occasion.giftsCount === 1 ? 'gift' : 'gifts'} · ${formatPaiseToInr(totalMoneyPaise)}${
                occasion.date ? ` · ${formatFriendlyDate(occasion.date)}` : ''
              }`
            : undefined
        }
        bordered
        rightSlot={
          occasion ? (
            <IconButton
              icon="more-vert"
              accessibilityLabel="Occasion options"
              onPress={() => setMenuOpen(true)}
            />
          ) : null
        }
      />

      {detailQuery.isLoading ? (
        <OccasionDetailSkeleton />
      ) : detailQuery.isError || !occasion ? (
        <View style={styles.padded}>
          <ErrorState
            message={
              detailQuery.error instanceof ApiClientError
                ? detailQuery.error.message
                : 'Could not load this occasion.'
            }
            onRetry={() => detailQuery.refetch()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={detailQuery.isRefetching}
              onRefresh={() => {
                void detailQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
        >
          {/* Occasion Summary Card */}
          <StaggerEntrance index={0} style={[styles.summaryCard, { backgroundColor: theme.primary }]}>
            <View style={styles.summaryStatsRow}>
              <View style={styles.summaryStat}>
                <AppText variant="labelSm" color={theme.onPrimaryMuted}>
                  Total gifts
                </AppText>
                <AppText variant="headlineMd" color={theme.onPrimary} tabularNums>
                  {occasion.giftsCount}
                </AppText>
              </View>
              <View style={[styles.divider, { backgroundColor: theme.onPrimarySubtle }]} />
              <View style={styles.summaryStat}>
                <AppText variant="labelSm" color={theme.onPrimaryMuted}>
                  Total money received
                </AppText>
                <AppText variant="headlineMd" color={theme.onPrimary} tabularNums>
                  {formatPaiseToInr(totalMoneyPaise)}
                </AppText>
                <AppText variant="labelSm" color={theme.onPrimarySubtle} tabularNums>
                  {moneyCount} {moneyCount === 1 ? 'record' : 'records'}
                </AppText>
              </View>
            </View>

            {occasion.date ? (
              <View style={styles.summaryMetaRow}>
                <MaterialIcons name="event" size={16} color={theme.onPrimaryMuted} />
                <AppText variant="labelMd" color={theme.onPrimaryMuted} tabularNums>
                  {formatFriendlyDate(occasion.date)}
                </AppText>
              </View>
            ) : null}
          </StaggerEntrance>

          {/* Associated Family Members */}
          {familyProfiles.length > 0 ? (
            <StaggerEntrance
              index={1}
              style={[
                styles.membersBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <AppText variant="labelMd" color={theme.onSurfaceVariant}>
                Associated family members
              </AppText>
              <View style={styles.membersWrap}>
                {familyProfiles.map((member) => (
                  <View
                    key={member.id}
                    style={[styles.memberPill, { backgroundColor: theme.softLavender }]}
                  >
                    <AppText variant="labelMd" color={theme.primaryAccent}>
                      {member.name}
                    </AppText>
                  </View>
                ))}
              </View>
            </StaggerEntrance>
          ) : null}

          {/* Occasion Notes */}
          {occasion.notes ? (
            <StaggerEntrance
              index={1}
              style={[
                styles.notesBox,
                { backgroundColor: theme.warmAccent, borderColor: theme.border },
              ]}
            >
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Notes
              </AppText>
              <AppText variant="bodyMd" color={theme.onWarmAccent}>
                {occasion.notes}
              </AppText>
            </StaggerEntrance>
          ) : null}

          {/* Associated Gift Photos Section */}
          <StaggerEntrance index={2} style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText variant="titleMd">
                Gifts ({occasion.giftsCount})
              </AppText>
              <AnimatedPressable
                pressScale={0.95}
                haptic="selection"
                onPress={handleOpenAddGift}
                style={[styles.inlineAddBtn, { backgroundColor: theme.softLavender }]}
              >
                <MaterialIcons name="add" size={16} color={theme.primaryAccent} />
                <AppText variant="labelMd" color={theme.primaryAccent}>
                  Add gift
                </AppText>
              </AnimatedPressable>
            </View>

            {isFetchingInitialDetails && occasion.giftsCount > 0 ? (
              <GiftGridSkeleton count={Math.min(occasion.giftsCount, 4)} />
            ) : gifts.length === 0 ? (
              <EmptyState
                icon="card-giftcard"
                title="No gift photos yet"
                message="Add a gift and tag it with this occasion to see all photos here."
                actionLabel="Add gift"
                onAction={handleOpenAddGift}
              />
            ) : (
              <View style={styles.grid}>
                {gifts.map((item) => (
                  <View key={item.id} style={styles.gridItem}>
                    <GiftCard
                      gift={item}
                      showDetails
                      onPress={(g) => safePush(`/gift/${g.id}`)}
                    />
                  </View>
                ))}
              </View>
            )}
          </StaggerEntrance>

          {/* Associated Monetary Gift Records Section */}
          <StaggerEntrance index={3} style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText variant="titleMd">
                Money received ({moneyCount})
              </AppText>
              <AnimatedPressable
                pressScale={0.95}
                haptic="selection"
                onPress={handleOpenAddMoney}
                style={[styles.inlineAddBtn, { backgroundColor: theme.softLavender }]}
              >
                <MaterialIcons name="add" size={16} color={theme.primaryAccent} />
                <AppText variant="labelMd" color={theme.primaryAccent}>
                  Add money
                </AppText>
              </AnimatedPressable>
            </View>

            {moneyGifts.length === 0 ? (
              <EmptyState
                icon="currency-rupee"
                title="No money records yet"
                message="Save shagun, Eidi, or cash gifts received for this occasion."
                actionLabel="Add money"
                onAction={handleOpenAddMoney}
              />
            ) : (
              <View style={styles.moneyList}>
                {moneyGifts.map((item) => (
                  <MoneyTransactionCard
                    key={item.id}
                    item={item}
                    onPress={(entry) => safePush(`/money/${entry.id}`)}
                  />
                ))}
              </View>
            )}
          </StaggerEntrance>
        </ScrollView>
      )}

      <AppBottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Occasion options"
      >
        <AppButton
          label="Edit occasion"
          variant="secondary"
          icon="edit"
          onPress={() => {
            setMenuOpen(false);
            safePush({ pathname: '/occasions/manage', params: { id } });
          }}
        />
        <AppButton
          label="Delete occasion"
          variant="danger"
          icon="delete-outline"
          onPress={() => {
            setMenuOpen(false);
            setDeleteOpen(true);
          }}
        />
      </AppBottomSheet>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete this occasion?"
        message="Gifts and money records saved under this occasion will remain in your journal without an occasion label."
        confirmLabel={deleting ? 'Deleting...' : 'Delete occasion'}
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  padded: {
    padding: Spacing.pageMargin,
  },
  scrollContent: {
    padding: Spacing.pageMargin,
    paddingBottom: Spacing.xxl,
    gap: Spacing.lg,
  },
  summaryCard: {
    borderRadius: Radius.md,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  summaryStat: {
    flex: 1,
    gap: 2,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    opacity: 0.3,
  },
  summaryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  membersBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  membersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  memberPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  notesBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 4,
  },
  section: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  inlineAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    minHeight: 36,
    borderRadius: Radius.full,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: {
    width: '48%',
  },
  moneyList: {
    gap: Spacing.md,
  },
});
