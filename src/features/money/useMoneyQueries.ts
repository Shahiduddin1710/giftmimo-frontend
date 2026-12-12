import { InfiniteData, QueryClient, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { moneyApi, MoneyQueryParams } from '@/services/giftmimoApi';
import { queryKeys } from '@/features/gifts/useGiftQueries';
import { MoneyGift } from '@/types/api';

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

function findCachedMoneyGift(
  qc: QueryClient,
  id: string
): { record: MoneyGift; updatedAt: number } | undefined {
  if (!id) return undefined;

  const listEntries = qc.getQueriesData<
    InfiniteData<{ data: MoneyGift[] }> | { data: MoneyGift[] }
  >({ queryKey: ['money', 'list'] });

  for (const [key, entry] of listEntries) {
    if (!entry) continue;
    const items =
      'pages' in entry
        ? entry.pages.flatMap((p) => p.data)
        : Array.isArray(entry.data)
          ? entry.data
          : [];
    const match = items.find((m) => m.id === id);
    if (match) {
      return {
        record: match,
        updatedAt: qc.getQueryState(key)?.dataUpdatedAt ?? Date.now(),
      };
    }
  }

  return undefined;
}

export function useMoneyDetailQuery(id: string) {
  const qc = useQueryClient();
  const cached = findCachedMoneyGift(qc, id);

  return useQuery({
    queryKey: moneyQueryKeys.detail(id),
    queryFn: async () => (await moneyApi.getById(id)).data.moneyGift,
    enabled: Boolean(id),
    initialData: cached?.record,
    initialDataUpdatedAt: cached?.updatedAt,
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
