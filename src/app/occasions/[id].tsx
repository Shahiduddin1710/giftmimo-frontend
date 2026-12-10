import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GiftCard } from '@/components/ui/GiftCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import { queryKeys, useInvalidateGiftData } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { occasionsApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

export default function OccasionDetailsScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const detailQuery = useQuery({
    queryKey: queryKeys.occasionDetail(id || ''),
    queryFn: async () => (await occasionsApi.getById(id || '', 1, 50)).data,
    enabled: Boolean(id),
  });

  const occasion = detailQuery.data?.occasion;
  const gifts = detailQuery.data?.gifts ?? [];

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
            ? `${occasion.giftsCount} ${occasion.giftsCount === 1 ? 'gift' : 'gifts'}${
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
        <View style={styles.padded}>
          <GiftGridSkeleton count={4} />
        </View>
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
        <FlatList
          data={gifts}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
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
          ListHeaderComponent={
            occasion.notes ? (
              <View
                style={[
                  styles.notesBox,
                  { backgroundColor: theme.warmAccent, borderColor: theme.border },
                ]}
              >
                <AppText variant="bodyMd" color={theme.onWarmAccent}>
                  {occasion.notes}
                </AppText>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon="card-giftcard"
              title="No gifts linked yet"
              message="Add a gift and tag it with this occasion to see all memories together."
              actionLabel="Add gift"
              onAction={() => router.push('/gift/capture')}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <GiftCard gift={item} onPress={(g) => router.push(`/gift/${g.id}`)} />
            </View>
          )}
        />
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
            router.push({ pathname: '/occasions/manage', params: { id } });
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
        message="Gifts saved under this occasion will remain in your journal without an occasion label."
        confirmLabel="Delete occasion"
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
  listContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.md,
  },
  columnWrapper: {
    gap: Spacing.md,
  },
  gridItem: {
    flex: 1,
    maxWidth: '48.5%',
  },
  notesBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
  },
});
