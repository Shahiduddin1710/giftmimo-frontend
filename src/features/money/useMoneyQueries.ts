import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { moneyApi, MoneyQueryParams } from '@/services/giftmimoApi';
import { queryKeys } from '@/features/gifts/useGiftQueries';

export const moneyQueryKeys = {
  all: ['money'] as const,
  summary: (params: Omit<MoneyQueryParams, 'page' | 'limit' | 'sort'> = {}) =>
    ['money', 'summary', params] as const,
  list: (params: MoneyQueryParams) => ['money', 'list', params] as const,
  detail: (id: string) => ['money', 'detail', id] as const,
};

export function useMoneySummaryQuery(
  params: Omit<MoneyQueryParams, 'page' | 'limit' | 'sort'> = {}
) {
  return useQuery({
    queryKey: moneyQueryKeys.summary(params),
    queryFn: async ({ signal }) => (await moneyApi.summary(params, signal)).data.summary,
  });
}

export function useRecentMoneyQuery(familyProfileId?: string) {
  const params: MoneyQueryParams = {
    page: 1,
    limit: 5,
    sort: 'newest',
    ...(familyProfileId ? { familyProfileId } : {}),
  };

  return useQuery({
    queryKey: moneyQueryKeys.list(params),
    queryFn: async ({ signal }) => await moneyApi.list(params, signal),
  });
}

export function useInfiniteMoneyQuery(params: Omit<MoneyQueryParams, 'page'>) {
  return useInfiniteQuery({
    queryKey: moneyQueryKeys.list(params),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) =>
      await moneyApi.list({ ...params, page: pageParam, limit: params.limit ?? 20 }, signal),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });
}

export function useMoneyDetailQuery(id: string) {
  return useQuery({
    queryKey: moneyQueryKeys.detail(id),
    queryFn: async () => (await moneyApi.getById(id)).data.moneyGift,
    enabled: Boolean(id),
  });
}

export function useInvalidateMoneyData() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: moneyQueryKeys.all });
    void qc.invalidateQueries({ queryKey: queryKeys.occasions });
    void qc.invalidateQueries({ queryKey: queryKeys.familyProfiles });
    void qc.invalidateQueries({ queryKey: queryKeys.me });
  };
}
