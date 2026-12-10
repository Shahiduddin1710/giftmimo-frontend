import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  familyApi,
  giftsApi,
  GiftsQueryParams,
  occasionsApi,
  sendersApi,
  usersApi,
} from '@/services/giftmimoApi';

export const queryKeys = {
  me: ['users', 'me'] as const,
  familyProfiles: ['family-profiles'] as const,
  occasions: ['occasions'] as const,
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

export function useGiftDetailQuery(id: string) {
  return useQuery({
    queryKey: queryKeys.giftDetail(id),
    queryFn: async () => (await giftsApi.getById(id)).data.gift,
    enabled: Boolean(id),
  });
}

export function useInvalidateGiftData() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['gifts'] });
    void qc.invalidateQueries({ queryKey: queryKeys.occasions });
    void qc.invalidateQueries({ queryKey: queryKeys.familyProfiles });
    void qc.invalidateQueries({ queryKey: ['senders'] });
    void qc.invalidateQueries({ queryKey: queryKeys.me });
  };
}
