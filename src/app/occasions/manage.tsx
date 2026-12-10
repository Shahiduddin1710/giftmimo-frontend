import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { FilterChip } from '@/components/ui/FilterChip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ErrorState } from '@/components/ui/StateViews';
import { queryKeys, useInvalidateGiftData } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { occasionsApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Occasion } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

const SUGGESTED_OCCASIONS = [
  'First Birthday',
  'Naming Ceremony',
  'Baby Shower',
  'Diwali',
  'Eid',
  'Wedding',
  'Housewarming',
];

function OccasionForm({ initial }: { initial?: Occasion }) {
  const theme = useAppTheme();
  const isEditing = Boolean(initial);
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [name, setName] = useState(initial?.name || '');
  const [date, setDate] = useState<Date | null>(() =>
    initial ? (initial.date ? new Date(initial.date) : null) : new Date()
  );
  const [showPicker, setShowPicker] = useState(false);
  const [notes, setNotes] = useState(initial?.notes || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async () => {
    if (saving) return;
    if (!name.trim()) {
      setErrorMsg('Please enter an occasion name.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      if (initial) {
        await occasionsApi.update(initial.id, {
          name: name.trim(),
          date: date ? date.toISOString() : null,
          notes: notes.trim() || null,
        });
        showToast('Occasion updated.', 'success');
      } else {
        await occasionsApi.create({
          name: name.trim(),
          date: date ? date.toISOString() : null,
          notes: notes.trim() || null,
        });
        showToast('Occasion created.', 'success');
      }
      invalidateAll();
      router.back();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Could not save occasion.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.main}>
      {errorMsg ? (
        <AppText variant="bodyMd" color={theme.error}>
          {errorMsg}
        </AppText>
      ) : null}

      <AppInput
        label="Occasion name"
        placeholder="e.g. First Birthday, Diwali"
        value={name}
        onChangeText={setName}
      />

      {!isEditing && !name.trim() ? (
        <View style={styles.suggestionsBlock}>
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            Popular celebrations
          </AppText>
          <View style={styles.wrap}>
            {SUGGESTED_OCCASIONS.map((item) => (
              <FilterChip key={item} label={item} onPress={() => setName(item)} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.dateBlock}>
        <AppText variant="labelMd">Celebration date (optional)</AppText>
        <Pressable
          onPress={() => setShowPicker(true)}
          style={[
            styles.dateField,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <AppText variant="bodyLg" tabularNums>
            {date ? formatFriendlyDate(date) : 'Select a date'}
          </AppText>
          <MaterialIcons name="calendar-today" size={18} color={theme.onSurfaceVariant} />
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={date ?? new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            themeVariant={theme.mode}
            onChange={(_e, picked) => {
              if (Platform.OS !== 'ios') setShowPicker(false);
              if (picked) setDate(picked);
            }}
          />
        ) : null}
      </View>

      <AppInput
        label="Notes (optional)"
        placeholder="Add a short note about this celebration..."
        multiline
        numberOfLines={3}
        value={notes}
        onChangeText={setNotes}
      />

      <View style={styles.actions}>
        <AppButton
          label={saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create occasion'}
          loading={saving}
          onPress={handleSave}
        />
        <AppButton
          label="Cancel"
          variant="secondary"
          disabled={saving}
          onPress={() => router.back()}
        />
      </View>
    </View>
  );
}

export default function ManageOccasionScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = Boolean(id);

  const detailQuery = useQuery({
    queryKey: queryKeys.occasionDetail(id || ''),
    queryFn: async () => (await occasionsApi.getById(id || '')).data.occasion,
    enabled: isEditing,
  });

  return (
    <KeyboardAwareScreen
      header={
        <ScreenHeader
          title={isEditing ? 'Edit occasion' : 'New occasion'}
          bordered
        />
      }
    >
      {isEditing && detailQuery.isLoading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : isEditing && (detailQuery.isError || !detailQuery.data) ? (
        <ErrorState
          message="Could not load occasion details."
          onRetry={() => detailQuery.refetch()}
        />
      ) : (
        <OccasionForm key={detailQuery.data?.id ?? 'new'} initial={detailQuery.data} />
      )}
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  loaderWrap: {
    paddingVertical: Spacing.xxl,
    alignItems: 'center',
  },
  main: {
    gap: Spacing.lg,
  },
  suggestionsBlock: {
    gap: Spacing.sm,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  dateBlock: {
    gap: Spacing.xs,
  },
  dateField: {
    minHeight: 48,
    borderRadius: Radius.default,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
});
