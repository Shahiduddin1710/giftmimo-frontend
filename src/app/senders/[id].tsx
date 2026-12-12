import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GiftCard } from '@/components/ui/GiftCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import { queryKeys, useInvalidateGiftData } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { sendersApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

export default function SenderHistoryScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRelationship, setEditRelationship] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const senderQuery = useQuery({
    queryKey: queryKeys.senderDetail(id || ''),
    queryFn: async () => (await sendersApi.getById(id || '', 1, 50)).data,
    enabled: Boolean(id),
  });

  const sender = senderQuery.data?.sender;
  const gifts = senderQuery.data?.gifts ?? [];

  const openEditSheet = () => {
    if (!sender) return;
    setEditName(sender.name);
    setEditRelationship(sender.relationship || '');
    setMenuOpen(false);
    setEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!id || saving || !editName.trim()) return;
    setSaving(true);
    try {
      await sendersApi.update(id, {
        name: editName.trim(),
        relationship: editRelationship.trim() || null,
      });
      invalidateAll();
      setEditOpen(false);
      showToast('Sender updated.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to update sender.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || deleting) return;
    setDeleting(true);
    try {
      await sendersApi.remove(id);
      invalidateAll();
      setDeleteOpen(false);
      showToast('Sender removed.', 'success');
      router.back();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to remove sender.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScreenContainer>
      <ScreenHeader
        title={sender?.name || 'Sender history'}
        subtitle={
          sender
            ? `${sender.giftsCount} ${sender.giftsCount === 1 ? 'gift' : 'gifts'}${
                sender.relationship ? ` · ${sender.relationship}` : ''
              }`
            : undefined
        }
        bordered
        rightSlot={
          sender ? (
            <IconButton
              icon="more-vert"
              accessibilityLabel="Sender options"
              onPress={() => setMenuOpen(true)}
            />
          ) : null
        }
      />

      {senderQuery.isLoading ? (
        <View style={styles.padded}>
          <GiftGridSkeleton count={4} />
        </View>
      ) : senderQuery.isError || !sender ? (
        <View style={styles.padded}>
          <ErrorState
            message="Could not load sender history."
            onRetry={() => senderQuery.refetch()}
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
              refreshing={senderQuery.isRefetching}
              onRefresh={() => {
                void senderQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="card-giftcard"
              title={`No gifts from ${sender.name} yet`}
              message="Gifts tagged with this sender will appear here."
              actionLabel="Add gift"
              onAction={() => safePush('/gift/capture')}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.gridItem}>
              <GiftCard gift={item} onPress={(g) => safePush(`/gift/${g.id}`)} />
            </View>
          )}
        />
      )}

      <AppBottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Sender options"
      >
        <AppButton
          label="Edit sender details"
          variant="secondary"
          icon="edit"
          onPress={openEditSheet}
        />
        <AppButton
          label="Remove sender"
          variant="danger"
          icon="delete-outline"
          onPress={() => {
            setMenuOpen(false);
            setDeleteOpen(true);
          }}
        />
      </AppBottomSheet>

      <AppBottomSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit sender"
      >
        <AppInput label="Name" value={editName} onChangeText={setEditName} />
        <AppInput
          label="Relationship (optional)"
          placeholder="e.g. Grandmother"
          value={editRelationship}
          onChangeText={setEditRelationship}
        />
        <AppButton
          label={saving ? 'Saving...' : 'Save changes'}
          loading={saving}
          onPress={handleUpdate}
        />
      </AppBottomSheet>

      <ConfirmDialog
        visible={deleteOpen}
        title={`Remove ${sender?.name || 'sender'}?`}
        message="Gifts linked to this sender will stay in your journal."
        confirmLabel="Remove"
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
});
