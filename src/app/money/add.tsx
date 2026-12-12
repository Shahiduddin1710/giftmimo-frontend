import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { MoneyForm } from '@/features/money/MoneyForm';
import { useInvalidateMoneyData } from '@/features/money/useMoneyQueries';
import { ApiClientError } from '@/services/apiClient';
import { moneyApi, MoneyMutationPayload } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';

export default function AddMoneyScreen() {
  const params = useLocalSearchParams<{
    familyProfileId?: string;
    returnTo?: string;
    occasionName?: string;
  }>();
  const invalidateMoney = useInvalidateMoneyData();
  const showToast = useToastStore((s) => s.showToast);

  const handleSubmit = async (payload: MoneyMutationPayload) => {
    try {
      const res = await moneyApi.create(payload);
      invalidateMoney();
      showToast('Money gift saved.', 'success');
      if (params.returnTo === 'money' || params.returnTo === 'occasion') {
        router.back();
      } else {
        router.replace(`/money/${res.data.moneyGift.id}`);
      }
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
      initialValues={
        params.familyProfileId || params.occasionName
          ? {
              ...(params.familyProfileId ? { familyProfileId: params.familyProfileId } : {}),
              ...(params.occasionName ? { occasionName: params.occasionName } : {}),
            }
          : undefined
      }
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
