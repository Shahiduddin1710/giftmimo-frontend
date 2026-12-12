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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FilterChip } from '@/components/ui/FilterChip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { CardListSkeleton, EmptyState, ErrorState } from '@/components/ui/StateViews';
import {
  useFamilyProfilesQuery,
  useInvalidateGiftData,
} from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { familyApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { FamilyProfile, FamilyProfileType } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';

const TYPE_OPTIONS: { label: string; value: FamilyProfileType }[] = [
  { label: 'Myself', value: 'MYSELF' },
  { label: 'Child', value: 'CHILD' },
  { label: 'Family', value: 'FAMILY' },
  { label: 'Other', value: 'OTHER' },
];

export default function FamilyProfilesScreen() {
  const theme = useAppTheme();
  const profilesQuery = useFamilyProfilesQuery();
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<FamilyProfile | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<FamilyProfileType>('CHILD');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FamilyProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingProfile(null);
    setName('');
    setType('CHILD');
    setSheetOpen(true);
  };

  const openEdit = (profile: FamilyProfile) => {
    setEditingProfile(profile);
    setName(profile.name);
    setType(profile.type);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim()) {
      showToast('Please enter a profile name.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingProfile) {
        await familyApi.update(editingProfile.id, { name: name.trim(), type });
        showToast('Profile updated.', 'success');
      } else {
        await familyApi.create({ name: name.trim(), type });
        showToast('Family profile added.', 'success');
      }
      invalidateAll();
      setSheetOpen(false);
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to save profile.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await familyApi.remove(deleteTarget.id);
      invalidateAll();
      setDeleteTarget(null);
      showToast('Profile removed.', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not delete profile.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const profiles = profilesQuery.data ?? [];

  return (
    <ScreenContainer>
      <StaggerEntrance index={0}>
        <ScreenHeader
          title="Family profiles"
          bordered
          rightSlot={
            <AppButton
              label="Add"
              icon="add"
              fullWidth={false}
              style={{ paddingHorizontal: Spacing.md }}
              onPress={openCreate}
            />
          }
        />
      </StaggerEntrance>

      {profilesQuery.isLoading ? (
        <View style={styles.padded}>
          <CardListSkeleton count={4} />
        </View>
      ) : profilesQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message="Could not load family profiles."
            onRetry={() => profilesQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={profilesQuery.isRefetching}
              onRefresh={() => {
                void profilesQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="family-restroom"
              title="No family profiles yet"
              message="Create profiles for your children or household so gifts stay organized by who received them."
              actionLabel="Add family profile"
              onAction={openCreate}
            />
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.rowCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Avatar name={item.name} size={44} />
              <View style={styles.rowCopy}>
                <AppText variant="labelLg">{item.name}</AppText>
                <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums>
                  {TYPE_OPTIONS.find((t) => t.value === item.type)?.label || item.type} ·{' '}
                  {item.giftsCount} {item.giftsCount === 1 ? 'gift' : 'gifts'}
                </AppText>
              </View>
              <AnimatedPressable
                accessibilityLabel={`Edit ${item.name}`}
                pressScale={0.92}
                haptic="selection"
                onPress={() => openEdit(item)}
                style={styles.iconAction}
              >
                <MaterialIcons name="edit" size={20} color={theme.onSurfaceVariant} />
              </AnimatedPressable>
              <AnimatedPressable
                accessibilityLabel={`Delete ${item.name}`}
                pressScale={0.92}
                haptic="selection"
                onPress={() => setDeleteTarget(item)}
                style={styles.iconAction}
              >
                <MaterialIcons name="delete-outline" size={20} color={theme.error} />
              </AnimatedPressable>
            </View>
          )}
        />
      )}

      <AppBottomSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingProfile ? 'Edit family profile' : 'New family profile'}
      >
        <AppInput
          label="Name"
          placeholder="e.g. Zain or Family"
          value={name}
          onChangeText={setName}
        />

        <View style={styles.typeBlock}>
          <AppText variant="labelMd">Profile type</AppText>
          <View style={styles.chipsWrap}>
            {TYPE_OPTIONS.map((opt) => (
              <FilterChip
                key={opt.value}
                label={opt.label}
                selected={type === opt.value}
                onPress={() => setType(opt.value)}
              />
            ))}
          </View>
        </View>

        <AppButton
          label={saving ? 'Saving...' : editingProfile ? 'Save changes' : 'Save profile'}
          loading={saving}
          onPress={handleSave}
        />
      </AppBottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title={`Remove ${deleteTarget?.name || 'profile'}?`}
        message="Gifts tagged with this profile will remain in your journal."
        confirmLabel="Remove"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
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
  iconAction: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeBlock: {
    gap: Spacing.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
});
