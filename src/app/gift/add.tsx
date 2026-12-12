import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FilterChip } from '@/components/ui/FilterChip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import {
  useFamilyProfilesQuery,
  useInvalidateGiftData,
  useOccasionsQuery,
  useSendersQuery,
} from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { giftsApi } from '@/services/giftmimoApi';
import { useGiftDraftStore } from '@/store/giftDraftStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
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

export default function AddGiftScreen() {
  const theme = useAppTheme();
  const params = useLocalSearchParams<{
    familyProfileId?: string;
    returnTo?: string;
    occasionName?: string;
  }>();
  const selectedImage = useGiftDraftStore((s) => s.selectedImage);
  const clearSelectedImage = useGiftDraftStore((s) => s.clearSelectedImage);
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const profilesQuery = useFamilyProfilesQuery();
  const occasionsQuery = useOccasionsQuery();
  const sendersQuery = useSendersQuery();

  const [senderName, setSenderName] = useState('');
  const [title, setTitle] = useState('');
  const [occasionName, setOccasionName] = useState(params.occasionName || '');
  const [receivedDate, setReceivedDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [moreExpanded, setMoreExpanded] = useState(Boolean(params.familyProfileId));
  const [familyProfileId, setFamilyProfileId] = useState<string | null>(
    params.familyProfileId || null
  );
  const [category, setCategory] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const uploadAbortRef = useRef<AbortController | null>(null);
  const titleRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const occasionRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const hasUnsavedChanges = Boolean(
    selectedImage || senderName.trim() || title.trim() || occasionName.trim() || notes.trim()
  );

  const requestExit = () => {
    if (saving) {
      uploadAbortRef.current?.abort();
      setSaving(false);
      return;
    }
    if (hasUnsavedChanges) {
      setDiscardConfirmOpen(true);
    } else {
      clearSelectedImage();
      router.back();
    }
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (saving) {
        uploadAbortRef.current?.abort();
        setSaving(false);
        return true;
      }
      if (hasUnsavedChanges) {
        setDiscardConfirmOpen(true);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [hasUnsavedChanges, saving]);

  const handleSave = async () => {
    if (saving) return;
    if (!selectedImage) {
      router.push({ pathname: '/gift/capture', params: { mode: 'replace', returnTo: 'add' } });
      return;
    }

    setSaveError(null);
    setSaving(true);
    setUploadProgress(0);
    const controller = new AbortController();
    uploadAbortRef.current = controller;

    try {
      const res = await giftsApi.create(
        {
          title: title.trim() || null,
          senderName: senderName.trim() || null,
          occasionName: occasionName.trim() || null,
          familyProfileId,
          category,
          receivedDate: receivedDate.toISOString(),
          notes: notes.trim() || null,
        },
        selectedImage,
        {
          onProgress: (p) => setUploadProgress(p),
          signal: controller.signal,
        }
      );

      invalidateAll();
      clearSelectedImage();
      showToast('Gift memory saved.', 'success');
      if (params.returnTo === 'gifts' || params.returnTo === 'occasion') {
        router.back();
      } else {
        router.replace(`/gift/${res.data.gift.id}`);
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CANCELLED') {
        showToast('Upload cancelled.', 'info');
      } else {
        setSaveError(
          err instanceof ApiClientError
            ? err.message
            : 'Could not save gift. Your details are preserved. Please try again.'
        );
      }
    } finally {
      uploadAbortRef.current = null;
      setSaving(false);
    }
  };

  const quickSenders = (sendersQuery.data ?? []).slice(0, 5);
  const quickOccasions = (occasionsQuery.data ?? []).slice(0, 5);

  return (
    <KeyboardAwareScreen
      header={
        <ScreenHeader
          title="Add gift"
          bordered
          onBack={requestExit}
          rightSlot={
            selectedImage ? (
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Photo ready
              </AppText>
            ) : null
          }
        />
      }
    >
      <View style={styles.main}>
        {/* Large Gift Photo Preview */}
        {selectedImage ? (
          <View
            style={[
              styles.photoCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Image
              source={{ uri: selectedImage.uri }}
              style={styles.photo}
              contentFit="cover"
            />
            <Pressable
              onPress={() =>
                router.push({ pathname: '/gift/capture', params: { mode: 'replace', returnTo: 'add' } })
              }
              style={[
                styles.changePhotoBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <MaterialIcons name="photo-camera" size={18} color={theme.onSurface} />
              <AppText variant="labelMd">Change photo</AppText>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/gift/capture', params: { mode: 'replace', returnTo: 'add' } })
            }
            style={[
              styles.emptyPhotoCard,
              { backgroundColor: theme.warmAccent, borderColor: theme.border },
            ]}
          >
            <MaterialIcons name="add-a-photo" size={32} color={theme.primaryAccent} />
            <AppText variant="labelLg" color={theme.primaryAccent}>
              Add gift photo
            </AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Tap to snap a photo or choose from gallery
            </AppText>
          </Pressable>
        )}

        {/* Upload progress or retryable error banner */}
        {saving ? (
          <View
            style={[
              styles.statusCard,
              { backgroundColor: theme.softLavender, borderColor: theme.primary },
            ]}
          >
            <View style={styles.statusRow}>
              <AppText variant="labelMd" color={theme.primaryAccent}>
                Saving gift photo... {Math.round(uploadProgress * 100)}%
              </AppText>
              <Pressable onPress={() => uploadAbortRef.current?.abort()}>
                <AppText variant="labelMd" color={theme.error}>
                  Cancel
                </AppText>
              </Pressable>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: theme.surface }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: theme.primary,
                    width: `${Math.max(8, Math.round(uploadProgress * 100))}%`,
                  },
                ]}
              />
            </View>
          </View>
        ) : null}

        {saveError ? (
          <View
            style={[
              styles.statusCard,
              { backgroundColor: theme.surface, borderColor: theme.error },
            ]}
          >
            <AppText variant="bodyMd" color={theme.error}>
              {saveError}
            </AppText>
          </View>
        ) : null}

        {/* Fast Capture Form */}
        <View style={styles.form}>
          <View style={styles.fieldBlock}>
            <AppInput
              label="Gifted by (optional)"
              placeholder="e.g. Shahid Mama"
              value={senderName}
              onChangeText={setSenderName}
              returnKeyType="next"
              onSubmitEditing={() => titleRef.current?.focus()}
            />
            {quickSenders.length > 0 && !senderName.trim() ? (
              <View style={styles.suggestionRow}>
                {quickSenders.map((s) => (
                  <FilterChip
                    key={s.id}
                    label={s.name}
                    onPress={() => setSenderName(s.name)}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <AppInput
            ref={titleRef}
            label="Gift name (optional)"
            placeholder="e.g. Plush teddy bear"
            value={title}
            onChangeText={setTitle}
            returnKeyType="next"
            onSubmitEditing={() => occasionRef.current?.focus()}
          />

          <View style={styles.fieldBlock}>
            <AppInput
              ref={occasionRef}
              label="Occasion (optional)"
              placeholder="e.g. Birthday"
              value={occasionName}
              onChangeText={setOccasionName}
              returnKeyType="done"
            />
            {quickOccasions.length > 0 && !occasionName.trim() ? (
              <View style={styles.suggestionRow}>
                {quickOccasions.map((o) => (
                  <FilterChip
                    key={o.id}
                    label={o.name}
                    onPress={() => setOccasionName(o.name)}
                  />
                ))}
              </View>
            ) : null}
          </View>

          {/* Received Date Field */}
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
                onChange={(_event, pickedDate) => {
                  if (Platform.OS !== 'ios') {
                    setShowDatePicker(false);
                  }
                  if (pickedDate) {
                    setReceivedDate(pickedDate);
                  }
                }}
              />
            ) : null}
          </View>

          {/* Progressive Disclosure Toggle */}
          <View style={[styles.moreSection, { borderTopColor: theme.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: moreExpanded }}
              onPress={() => setMoreExpanded((v) => !v)}
              style={styles.moreToggle}
            >
              <AppText variant="labelLg" color={theme.primaryAccent}>
                Add more details
              </AppText>
              <MaterialIcons
                name={moreExpanded ? 'expand-less' : 'expand-more'}
                size={22}
                color={theme.primaryAccent}
              />
            </Pressable>

            {moreExpanded ? (
              <View style={styles.morePanel}>
                {(profilesQuery.data?.length ?? 0) > 0 ? (
                  <View style={styles.chipsBlock}>
                    <AppText variant="labelMd">Family profile (optional)</AppText>
                    <View style={styles.chipsWrap}>
                      {profilesQuery.data?.map((profile) => (
                        <FilterChip
                          key={profile.id}
                          label={profile.name}
                          selected={familyProfileId === profile.id}
                          onPress={() =>
                            setFamilyProfileId((prev) =>
                              prev === profile.id ? null : profile.id
                            )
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
              </View>
            ) : null}
          </View>

          {/* Primary & Secondary Actions */}
          <View style={styles.actions}>
            <AppButton
              label={saving ? 'Saving gift...' : saveError ? 'Retry saving gift' : 'Save gift'}
              loading={saving}
              onPress={handleSave}
            />
            <AppButton
              label="Cancel"
              variant="secondary"
              disabled={saving}
              onPress={requestExit}
            />
          </View>
        </View>
      </View>

      <ConfirmDialog
        visible={discardConfirmOpen}
        title="Discard this gift?"
        message="Your unsaved photo and details will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          clearSelectedImage();
          router.back();
        }}
        onCancel={() => setDiscardConfirmOpen(false)}
      />
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  main: {
    gap: Spacing.xl,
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
  emptyPhotoCard: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    padding: Spacing.lg,
  },
  statusCard: {
    borderRadius: Radius.default,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 6,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  form: {
    gap: Spacing.lg,
  },
  fieldBlock: {
    gap: Spacing.sm,
  },
  suggestionRow: {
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
  moreSection: {
    borderTopWidth: 1,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  moreToggle: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  morePanel: {
    gap: Spacing.lg,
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
