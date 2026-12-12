import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { CardListSkeleton, EmptyState, ErrorState } from '@/components/ui/StateViews';
import { useInvalidateGiftData, useSendersQuery } from '@/features/gifts/useGiftQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiClientError } from '@/services/apiClient';
import { sendersApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

export default function GiftSendersScreen() {
  const theme = useAppTheme();
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 250);
  const sendersQuery = useSendersQuery(debounced || undefined);
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (saving) return;
    if (!name.trim()) {
      showToast('Please enter the sender’s name.', 'error');
      return;
    }
    setSaving(true);
    try {
      await sendersApi.create({
        name: name.trim(),
        relationship: relationship.trim() || null,
      });
      invalidateAll();
      setName('');
      setRelationship('');
      setSheetOpen(false);
      showToast('Gift sender added.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to save sender.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const senders = sendersQuery.data ?? [];

  return (
    <ScreenContainer>
      <StaggerEntrance index={0}>
        <ScreenHeader
          title="Gift senders"
          bordered
          rightSlot={
            <AppButton
              label="Add"
              icon="add"
              fullWidth={false}
              style={{ paddingHorizontal: Spacing.md }}
              onPress={() => setSheetOpen(true)}
            />
          }
        />
      </StaggerEntrance>

      <StaggerEntrance index={1} style={styles.searchWrap}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search Nani, Uncle, friend..."
        />
      </StaggerEntrance>

      {sendersQuery.isLoading ? (
        <View style={styles.padded}>
          <CardListSkeleton count={4} />
        </View>
      ) : sendersQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message="Unable to load gift senders."
            onRetry={() => sendersQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={senders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={sendersQuery.isRefetching}
              onRefresh={() => {
                void sendersQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No senders saved yet"
              message="Senders appear here automatically whenever you enter who gave a gift."
              actionLabel="Add sender"
              onAction={() => setSheetOpen(true)}
            />
          }
          renderItem={({ item }) => (
            <AnimatedPressable
              pressScale={0.98}
              onPress={() => safePush(`/senders/${item.id}`)}
              style={({ pressed }) => [
                styles.rowCard,
                {
                  backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                  borderColor: pressed ? theme.primary : theme.border,
                },
              ]}
            >
              <Avatar name={item.name} size={46} />
              <View style={styles.rowCopy}>
                <AppText variant="labelLg">{item.name}</AppText>
                <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums>
                  {item.giftsCount} {item.giftsCount === 1 ? 'gift' : 'gifts'}
                  {item.relationship ? ` · ${item.relationship}` : ''}
                  {item.lastGiftedAt ? ` · ${formatFriendlyDate(item.lastGiftedAt, false)}` : ''}
                </AppText>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={theme.onSurfaceVariant} />
            </AnimatedPressable>
          )}
        />
      )}

      <AppBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Add gift sender"
      >
        <AppInput
          label="Name"
          placeholder="e.g. Shahid Mama"
          value={name}
          onChangeText={setName}
        />
        <AppInput
          label="Relationship (optional)"
          placeholder="e.g. Grandmother, Family friend"
          value={relationship}
          onChangeText={setRelationship}
        />
        <AppButton
          label={saving ? 'Saving...' : 'Save sender'}
          loading={saving}
          onPress={handleCreate}
        />
      </AppBottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  padded: {
    padding: Spacing.pageMargin,
  },
  listContent: {
    padding: Spacing.pageMargin,
    gap: Spacing.md,
  },
  rowCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
});
