import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ErrorState } from '@/components/ui/StateViews';
import { MoneyForm } from '@/features/money/MoneyForm';
import {
  useInvalidateMoneyData,
  useMoneyDetailQuery,
} from '@/features/money/useMoneyQueries';
import { ApiClientError } from '@/services/apiClient';
import { moneyApi, MoneyMutationPayload } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';
import { paiseToEditableRupees } from '@/utils/currency';

export default function EditMoneyScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detailQuery = useMoneyDetailQuery(id ?? '');
  const invalidateMoney = useInvalidateMoneyData();
  const showToast = useToastStore((s) => s.showToast);

  if (detailQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Edit money" bordered />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Edit money" bordered />
        <View style={styles.padded}>
          <ErrorState
            message="Could not load this money record for editing."
            onRetry={() => detailQuery.refetch()}
          />
        </View>
      </ScreenContainer>
    );
  }

  const record = detailQuery.data;

  const handleSubmit = async (payload: MoneyMutationPayload) => {
    try {
      await moneyApi.update(record.id, payload);
      invalidateMoney();
      showToast('Money record updated.', 'success');
      router.back();
    } catch (err) {
      if (err instanceof ApiClientError) {
        throw new Error(err.message);
      }
      throw new Error('Could not save changes. Please try again.');
    }
  };

  return (
    <MoneyForm
      title="Edit money"
      submitLabel="Save changes"
      submittingLabel="Saving changes..."
      initialValues={{
        amountText: paiseToEditableRupees(record.amountPaise),
        senderName: record.senderName,
        relationship: record.relationship ?? '',
        familyProfileId: record.familyProfile?.id ?? null,
        occasionName: record.occasion?.name ?? '',
        receivedDate: new Date(record.receivedDate),
        notes: record.notes ?? '',
      }}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    padding: Spacing.pageMargin,
  },
});
