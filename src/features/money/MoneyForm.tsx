import React, { useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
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
  useOccasionsQuery,
} from '@/features/gifts/useGiftQueries';
import { useMoneySummaryQuery } from '@/features/money/useMoneyQueries';
import { MoneyMutationPayload } from '@/services/giftmimoApi';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr, parseInrInputToPaise } from '@/utils/currency';
import { formatFriendlyDate } from '@/utils/date';

const QUICK_RELATIONSHIPS = ['Grandparent', 'Uncle', 'Aunt', 'Cousin', 'Family friend'];
const FALLBACK_OCCASIONS = ['Birthday', 'Eid', 'Diwali', 'Wedding', 'Naming ceremony'];

export interface MoneyFormInitialValues {
  amountText?: string;
  senderName?: string;
  relationship?: string;
  familyProfileId?: string | null;
  occasionName?: string;
  receivedDate?: Date;
  notes?: string;
}

interface MoneyFormProps {
  title: string;
  submitLabel: string;
  submittingLabel: string;
  initialValues?: MoneyFormInitialValues;
  onSubmit: (payload: MoneyMutationPayload) => Promise<void>;
  onCancel: () => void;
}

export function MoneyForm({
  title,
  submitLabel,
  submittingLabel,
  initialValues,
  onSubmit,
  onCancel,
}: MoneyFormProps) {
  const theme = useAppTheme();
  const profilesQuery = useFamilyProfilesQuery();
  const occasionsQuery = useOccasionsQuery();
  const summaryQuery = useMoneySummaryQuery();

  const [amountText, setAmountText] = useState(initialValues?.amountText ?? '');
  const [senderName, setSenderName] = useState(initialValues?.senderName ?? '');
  const [relationship, setRelationship] = useState(initialValues?.relationship ?? '');
  const [familyProfileId, setFamilyProfileId] = useState<string | null>(
    initialValues?.familyProfileId ?? null
  );
  const [customRecipient, setCustomRecipient] = useState('');
  const [occasionName, setOccasionName] = useState(initialValues?.occasionName ?? '');
  const [receivedDate, setReceivedDate] = useState<Date>(
    () => initialValues?.receivedDate ?? new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [notes, setNotes] = useState(initialValues?.notes ?? '');

  const [fieldErrors, setFieldErrors] = useState<{
    amount?: string;
    senderName?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const senderRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const relationshipRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const occasionRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const parsedPaise = useMemo(() => parseInrInputToPaise(amountText), [amountText]);

  const isDirty = Boolean(
    amountText !== (initialValues?.amountText ?? '') ||
      senderName !== (initialValues?.senderName ?? '') ||
      relationship !== (initialValues?.relationship ?? '') ||
      familyProfileId !== (initialValues?.familyProfileId ?? null) ||
      customRecipient.trim() !== '' ||
      occasionName !== (initialValues?.occasionName ?? '') ||
      notes !== (initialValues?.notes ?? '')
  );

  const handleAmountChange = (raw: string) => {
    // Allow digits and at most one decimal point with 2 decimal digits
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    let formatted = parts[0] ?? '';
    if (parts.length > 1) {
      formatted = `${formatted}.${parts.slice(1).join('').slice(0, 2)}`;
    }
    setAmountText(formatted);
    if (fieldErrors.amount) {
      setFieldErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleRequestExit = () => {
    if (saving) return;
    if (isDirty) {
      setDiscardOpen(true);
      return;
    }
    onCancel();
  };

  const handleSave = async () => {
    if (saving) return;

    const errors: { amount?: string; senderName?: string } = {};
    if (!parsedPaise) {
      errors.amount = 'Enter a valid amount greater than ₹0.';
    }
    if (!senderName.trim()) {
      errors.senderName = 'Please enter who gifted this money.';
    }

    if (errors.amount || errors.senderName) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitError(null);
    setSaving(true);
    try {
      const trimmedRecipient = customRecipient.trim();
      await onSubmit({
        amountPaise: parsedPaise!,
        senderName: senderName.trim(),
        relationship: relationship.trim() || null,
        familyProfileId: familyProfileId ?? (trimmedRecipient ? undefined : null),
        ...(familyProfileId === null && trimmedRecipient
          ? { recipientName: trimmedRecipient }
          : {}),
        occasionName: occasionName.trim() || null,
        receivedDate: receivedDate.toISOString(),
        notes: notes.trim() || null,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save money record. Your entered details are preserved.'
      );
    } finally {
      setSaving(false);
    }
  };

  const profiles = profilesQuery.data ?? [];
  const recentSenders = (summaryQuery.data?.recentSenders ?? []).slice(0, 6);
  const quickOccasions = useMemo(() => {
    const existing = (occasionsQuery.data ?? []).map((o) => o.name);
    if (existing.length > 0) return existing.slice(0, 6);
    return FALLBACK_OCCASIONS;
  }, [occasionsQuery.data]);

  return (
    <KeyboardAwareScreen
      header={<ScreenHeader title={title} bordered onBack={handleRequestExit} />}
    >
      <View style={styles.form}>
        {submitError ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: theme.surface, borderColor: theme.error },
            ]}
          >
            <AppText variant="bodyMd" color={theme.error}>
              {submitError}
            </AppText>
          </View>
        ) : null}

        {/* Amount Input */}
        <AppInput
          label="Amount (₹) *"
          leftIcon="currency-rupee"
          placeholder="0"
          keyboardType="decimal-pad"
          value={amountText}
          onChangeText={handleAmountChange}
          errorText={fieldErrors.amount}
          helperText={parsedPaise ? `Formatted: ${formatPaiseToInr(parsedPaise)}` : 'Enter amount in Indian Rupees'}
          returnKeyType="next"
          onSubmitEditing={() => senderRef.current?.focus()}
        />

        {/* Sender Name + Quick Suggestions */}
        <View style={styles.fieldBlock}>
          <AppInput
            ref={senderRef}
            label="Received from *"
            placeholder="e.g. Nani, Imran Uncle, Friend"
            value={senderName}
            onChangeText={(text) => {
              setSenderName(text);
              if (fieldErrors.senderName) {
                setFieldErrors((prev) => ({ ...prev, senderName: undefined }));
              }
            }}
            errorText={fieldErrors.senderName}
            returnKeyType="next"
            onSubmitEditing={() => relationshipRef.current?.focus()}
          />
          {recentSenders.length > 0 && !senderName.trim() ? (
            <View style={styles.chipsWrap}>
              {recentSenders.map((s) => (
                <FilterChip
                  key={s.name}
                  label={s.name}
                  onPress={() => {
                    setSenderName(s.name);
                    if (!relationship.trim() && s.relationship) {
                      setRelationship(s.relationship);
                    }
                    setFieldErrors((prev) => ({ ...prev, senderName: undefined }));
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* Received By (Child or Family Member) */}
        <View style={styles.fieldBlock}>
          <AppText variant="labelMd">Received by (child or family member)</AppText>
          {profiles.length > 0 ? (
            <View style={styles.chipsWrap}>
              {profiles.map((profile) => (
                <FilterChip
                  key={profile.id}
                  label={profile.name}
                  selected={familyProfileId === profile.id}
                  onPress={() => {
                    setFamilyProfileId((prev) => (prev === profile.id ? null : profile.id));
                    setCustomRecipient('');
                  }}
                />
              ))}
            </View>
          ) : null}

          {!familyProfileId ? (
            <AppInput
              placeholder={
                profiles.length > 0
                  ? 'Or type a child or family member name (optional)'
                  : 'e.g. Aarav, Zoya, or Family (optional)'
              }
              value={customRecipient}
              onChangeText={setCustomRecipient}
              returnKeyType="next"
              onSubmitEditing={() => relationshipRef.current?.focus()}
            />
          ) : null}
        </View>

        {/* Relationship */}
        <View style={styles.fieldBlock}>
          <AppInput
            ref={relationshipRef}
            label="Relationship (optional)"
            placeholder="e.g. Grandmother, Uncle, Friend"
            value={relationship}
            onChangeText={setRelationship}
            returnKeyType="next"
            onSubmitEditing={() => occasionRef.current?.focus()}
          />
          {!relationship.trim() ? (
            <View style={styles.chipsWrap}>
              {QUICK_RELATIONSHIPS.map((rel) => (
                <FilterChip
                  key={rel}
                  label={rel}
                  onPress={() => setRelationship(rel)}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* Occasion */}
        <View style={styles.fieldBlock}>
          <AppInput
            ref={occasionRef}
            label="Occasion (optional)"
            placeholder="e.g. Eid, Birthday, Diwali, Wedding"
            value={occasionName}
            onChangeText={setOccasionName}
            returnKeyType="done"
          />
          {!occasionName.trim() ? (
            <View style={styles.chipsWrap}>
              {quickOccasions.map((occ) => (
                <FilterChip
                  key={occ}
                  label={occ}
                  onPress={() => setOccasionName(occ)}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* Date Received */}
        <View style={styles.fieldBlock}>
          <AppText variant="labelMd">Date received</AppText>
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

        {/* Notes */}
        <AppInput
          label="Notes (optional)"
          placeholder="Write a blessing or memory about this gift..."
          multiline
          numberOfLines={3}
          value={notes}
          onChangeText={setNotes}
        />

        {/* Submit & Cancel Actions */}
        <View style={styles.actions}>
          <AppButton
            label={saving ? submittingLabel : submitError ? 'Try saving again' : submitLabel}
            loading={saving}
            onPress={handleSave}
          />
          <AppButton
            label="Cancel"
            variant="secondary"
            disabled={saving}
            onPress={handleRequestExit}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={discardOpen}
        title="Discard changes?"
        message="Your unsaved money gift details will be lost."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => {
          setDiscardOpen(false);
          onCancel();
        }}
        onCancel={() => setDiscardOpen(false)}
      />
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.lg,
  },
  errorBanner: {
    padding: Spacing.md,
    borderRadius: Radius.default,
    borderWidth: 1,
  },
  fieldBlock: {
    gap: Spacing.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  dateField: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.default,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
});
