import React from 'react';
import { router } from 'expo-router';
import { MoneyForm } from '@/features/money/MoneyForm';
import { useInvalidateMoneyData } from '@/features/money/useMoneyQueries';
import { ApiClientError } from '@/services/apiClient';
import { moneyApi, MoneyMutationPayload } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';

export default function AddMoneyScreen() {
  const invalidateMoney = useInvalidateMoneyData();
  const showToast = useToastStore((s) => s.showToast);

  const handleSubmit = async (payload: MoneyMutationPayload) => {
    try {
      const res = await moneyApi.create(payload);
      invalidateMoney();
      showToast('Money gift saved.', 'success');
      router.replace(`/money/${res.data.moneyGift.id}`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        throw new Error(err.message);
      }
      throw new Error('Could not save money record. Your entered details are preserved.');
    }
  };

  return (
    <MoneyForm
      title="Add money"
      submitLabel="Save money"
      submittingLabel="Saving money..."
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
