import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { FilterChip } from '@/components/ui/FilterChip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ErrorState } from '@/components/ui/StateViews';
import {
  useFamilyProfilesQuery,
  useGiftDetailQuery,
  useInvalidateGiftData,
} from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { giftsApi } from '@/services/giftmimoApi';
import { useGiftDraftStore } from '@/store/giftDraftStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Gift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

const CATEGORIES = [
  'Toys',
  'Clothes',
  'Books',
  'Electronics',
  'Jewellery',
  'Cash / Shagun',
  'Other',
];

function EditGiftForm({ gift }: { gift: Gift }) {
  const theme = useAppTheme();
  const profilesQuery = useFamilyProfilesQuery();
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const replacementImage = useGiftDraftStore((s) => s.selectedImage);
  const clearSelectedImage = useGiftDraftStore((s) => s.clearSelectedImage);

  const [senderName, setSenderName] = useState(gift.sender?.name || '');
  const [title, setTitle] = useState(gift.title || '');
  const [occasionName, setOccasionName] = useState(gift.occasion?.name || '');
  const [receivedDate, setReceivedDate] = useState<Date>(() => new Date(gift.receivedDate));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [familyProfileId, setFamilyProfileId] = useState<string | null>(
    gift.familyProfile?.id ?? null
  );
  const [category, setCategory] = useState<string | null>(gift.category ?? null);
  const [notes, setNotes] = useState(gift.notes || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const titleRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const occasionRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    clearSelectedImage();
    return () => {
      clearSelectedImage();
    };
  }, [clearSelectedImage]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await giftsApi.update(
        gift.id,
        {
          title: title.trim() || null,
          senderName: senderName.trim() || null,
          occasionName: occasionName.trim() || null,
          familyProfileId,
          category,
          receivedDate: receivedDate.toISOString(),
          notes: notes.trim() || null,
        },
        replacementImage
      );
      invalidateAll();
      clearSelectedImage();
      showToast('Gift updated.', 'success');
      router.back();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to save changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const previewUri = replacementImage?.uri || gift.imageUrl;

  return (
    <View style={styles.main}>
      <View
        style={[
          styles.photoCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Image source={{ uri: previewUri }} style={styles.photo} contentFit="cover" />
        <Pressable
          onPress={() =>
            router.push({ pathname: '/gift/capture', params: { mode: 'replace', returnTo: 'edit' } })
          }
          style={[
            styles.changePhotoBtn,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <MaterialIcons name="photo-camera" size={18} color={theme.onSurface} />
          <AppText variant="labelMd">Replace photo</AppText>
        </Pressable>
      </View>

      {errorMsg ? (
        <AppText variant="bodyMd" color={theme.error}>
          {errorMsg}
        </AppText>
      ) : null}

      <AppInput
        label="Gifted by (optional)"
        placeholder="e.g. Nani, Rahul Uncle"
        value={senderName}
        onChangeText={setSenderName}
        returnKeyType="next"
        onSubmitEditing={() => titleRef.current?.focus()}
      />

      <AppInput
        ref={titleRef}
        label="Gift name (optional)"
        placeholder="e.g. Plush teddy bear"
        value={title}
        onChangeText={setTitle}
        returnKeyType="next"
        onSubmitEditing={() => occasionRef.current?.focus()}
      />

      <AppInput
        ref={occasionRef}
        label="Occasion (optional)"
        placeholder="e.g. Birthday"
        value={occasionName}
        onChangeText={setOccasionName}
      />

      <View style={styles.dateBlock}>
        <AppText variant="labelMd">Received date</AppText>
        <Pressable
          onPress={() => setShowDatePicker(true)}
          style={[
            styles.dateField,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <AppText variant="bodyLg" tabularNums>
            {formatFriendlyDate(receivedDate)}
          </AppText>
          <MaterialIcons name="calendar-today" size={18} color={theme.onSurfaceVariant} />
        </Pressable>
        {showDatePicker ? (
          <DateTimePicker
            value={receivedDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            themeVariant={theme.mode}
            maximumDate={new Date()}
            onChange={(_e, d) => {
              if (Platform.OS !== 'ios') setShowDatePicker(false);
              if (d) setReceivedDate(d);
            }}
          />
        ) : null}
      </View>

      {(profilesQuery.data?.length ?? 0) > 0 ? (
        <View style={styles.chipsBlock}>
          <AppText variant="labelMd">Family profile (optional)</AppText>
          <View style={styles.chipsWrap}>
            {profilesQuery.data?.map((p) => (
              <FilterChip
                key={p.id}
                label={p.name}
                selected={familyProfileId === p.id}
                onPress={() =>
                  setFamilyProfileId((prev) => (prev === p.id ? null : p.id))
                }
              />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.chipsBlock}>
        <AppText variant="labelMd">Category (optional)</AppText>
        <View style={styles.chipsWrap}>
          {CATEGORIES.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              selected={category === cat}
              onPress={() => setCategory((prev) => (prev === cat ? null : cat))}
            />
          ))}
        </View>
      </View>

      <AppInput
        label="Additional notes (optional)"
        placeholder="Write a small memory about this gift..."
        multiline
        numberOfLines={3}
        value={notes}
        onChangeText={setNotes}
      />

      <View style={styles.actions}>
        <AppButton
          label={saving ? 'Saving changes...' : 'Save changes'}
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

export default function EditGiftScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const giftQuery = useGiftDetailQuery(id || '');

  return (
    <KeyboardAwareScreen header={<ScreenHeader title="Edit gift" bordered />}>
      {giftQuery.isLoading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : giftQuery.isError || !giftQuery.data ? (
        <ErrorState
          message="Could not load gift details."
          onRetry={() => giftQuery.refetch()}
        />
      ) : (
        <EditGiftForm key={giftQuery.data.id} gift={giftQuery.data} />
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
  photoCard: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  changePhotoBtn: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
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
  chipsBlock: {
    gap: Spacing.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actions: {
    gap: Spacing.md,
    paddingTop: Spacing.xs,
  },
});
