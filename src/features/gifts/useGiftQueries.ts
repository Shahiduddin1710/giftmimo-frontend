import { InfiniteData, QueryClient, useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  familyApi,
  giftsApi,
  GiftsQueryParams,
  occasionsApi,
  OccasionsQueryParams,
  sendersApi,
  usersApi,
} from '@/services/giftmimoApi';
import { Gift, Occasion } from '@/types/api';

export const queryKeys = {
  me: ['users', 'me'] as const,
  familyProfiles: ['family-profiles'] as const,
  occasions: ['occasions'] as const,
  occasionsList: (params: OccasionsQueryParams) => ['occasions', 'list', params] as const,
  occasionDetail: (id: string) => ['occasions', id] as const,
  senders: (q?: string) => ['senders', q ?? ''] as const,
  senderDetail: (id: string) => ['senders', id] as const,
  giftsList: (params: GiftsQueryParams) => ['gifts', 'list', params] as const,
  giftDetail: (id: string) => ['gifts', 'detail', id] as const,
};

export function useMeQuery() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => (await usersApi.getMe()).data.user,
  });
}

export function useFamilyProfilesQuery() {
  return useQuery({
    queryKey: queryKeys.familyProfiles,
    queryFn: async () => (await familyApi.list()).data.profiles,
  });
}

export function useOccasionsQuery() {
  return useQuery({
    queryKey: queryKeys.occasions,
    queryFn: async () => (await occasionsApi.list()).data.occasions,
  });
}

export function useInfiniteOccasionsQuery(params: Omit<OccasionsQueryParams, 'page'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.occasionsList(params),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) =>
      await occasionsApi.list(
        { ...params, page: pageParam, limit: params.limit ?? 20 },
        signal
      ),
    getNextPageParam: (lastPage) =>
      lastPage.data.pagination?.hasMore ? lastPage.data.pagination.page + 1 : undefined,
  });
}

export function useSendersQuery(q?: string) {
  return useQuery({
    queryKey: queryKeys.senders(q),
    queryFn: async () => (await sendersApi.list(q)).data.senders,
  });
}

export function useRecentGiftsQuery(familyProfileId?: string) {
  const params: GiftsQueryParams = {
    page: 1,
    limit: 6,
    sort: 'newest',
    ...(familyProfileId ? { familyProfileId } : {}),
  };

  return useQuery({
    queryKey: queryKeys.giftsList(params),
    queryFn: async ({ signal }) => await giftsApi.list(params, signal),
  });
}

export function useInfiniteGiftsQuery(params: Omit<GiftsQueryParams, 'page'>) {
  return useInfiniteQuery({
    queryKey: queryKeys.giftsList(params),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) =>
      await giftsApi.list({ ...params, page: pageParam, limit: params.limit ?? 20 }, signal),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
  });
}

function findCachedGift(
  qc: QueryClient,
  id: string
): { gift: Gift; updatedAt: number } | undefined {
  if (!id) return undefined;

  const listEntries = qc.getQueriesData<
    InfiniteData<{ data: Gift[] }> | { data: Gift[] }
  >({ queryKey: ['gifts', 'list'] });

  for (const [key, entry] of listEntries) {
    if (!entry) continue;
    const items =
      'pages' in entry
        ? entry.pages.flatMap((p) => p.data)
        : Array.isArray(entry.data)
          ? entry.data
          : [];
    const match = items.find((g) => g.id === id);
    if (match) {
      return {
        gift: match,
        updatedAt: qc.getQueryState(key)?.dataUpdatedAt ?? Date.now(),
      };
    }
  }

  return undefined;
}

function findCachedOccasion(qc: QueryClient, id: string): Occasion | undefined {
  if (!id) return undefined;
  const listEntries = qc.getQueriesData<
    | Occasion[]
    | InfiniteData<{ data: { occasions: Occasion[] } }>
  >({ queryKey: queryKeys.occasions });

  for (const [, entry] of listEntries) {
    if (!entry) continue;
    if (Array.isArray(entry)) {
      const match = entry.find((o) => o.id === id);
      if (match) return match;
    } else if ('pages' in entry) {
      const match = entry.pages.flatMap((p) => p.data.occasions).find((o) => o.id === id);
      if (match) return match;
    }
  }
  return undefined;
}

export function useGiftDetailQuery(id: string) {
  const qc = useQueryClient();
  const cached = findCachedGift(qc, id);

  return useQuery({
    queryKey: queryKeys.giftDetail(id),
    queryFn: async () => (await giftsApi.getById(id)).data.gift,
    enabled: Boolean(id),
    initialData: cached?.gift,
    initialDataUpdatedAt: cached?.updatedAt,
  });
}

export function useOccasionDetailQuery(id: string) {
  const qc = useQueryClient();
  const cachedOccasion = findCachedOccasion(qc, id);

  return useQuery({
    queryKey: queryKeys.occasionDetail(id),
    queryFn: async () => (await occasionsApi.getById(id, 1, 50)).data,
    enabled: Boolean(id),
    placeholderData: cachedOccasion
      ? {
          occasion: cachedOccasion,
          gifts: [],
          moneyGifts: [],
          pagination: { page: 1, limit: 50, total: 0, totalPages: 1, hasMore: false },
        }
      : undefined,
  });
}

export function useInvalidateGiftData() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['gifts'] });
    void qc.invalidateQueries({ queryKey: ['money'] });
    void qc.invalidateQueries({ queryKey: queryKeys.occasions });
    void qc.invalidateQueries({ queryKey: queryKeys.familyProfiles });
    void qc.invalidateQueries({ queryKey: ['senders'] });
    void qc.invalidateQueries({ queryKey: queryKeys.me });
  };
}
