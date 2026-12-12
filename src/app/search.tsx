import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { GiftCard } from '@/components/ui/GiftCard';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SearchBar } from '@/components/ui/SearchBar';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import { useInfiniteGiftsQuery } from '@/features/gifts/useGiftQueries';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { ApiClientError } from '@/services/apiClient';
import { safePush } from '@/theme/navigation';
import { Spacing } from '@/theme/tokens';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 280);

  const resultsQuery = useInfiniteGiftsQuery({
    q: debounced || undefined,
    limit: 20,
    sort: 'newest',
  });

  const gifts = useMemo(
    () => resultsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [resultsQuery.data]
  );

  return (
    <ScreenContainer>
      <ScreenHeader title="Search gifts" bordered />

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          autoFocus
          placeholder="Search by gift name, sender, or occasion"
        />
      </View>

      {resultsQuery.isLoading ? (
        <View style={styles.padded}>
          <GiftGridSkeleton count={4} />
        </View>
      ) : resultsQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message={
              resultsQuery.error instanceof ApiClientError
                ? resultsQuery.error.message
                : 'Search failed. Please try again.'
            }
            onRetry={() => resultsQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={gifts}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            if (resultsQuery.hasNextPage && !resultsQuery.isFetchingNextPage) {
              void resultsQuery.fetchNextPage();
            }
          }}
          ListEmptyComponent={
            <EmptyState
              icon="search"
              title={debounced ? 'No gifts found' : 'Search your memories'}
              message={
                debounced
                  ? `No saved gifts match "${debounced}".`
                  : 'Try searching for a relative like "Nani", a gift like "Teddy", or an occasion like "Diwali".'
              }
            />
          }
          renderItem={({ item }) => (
            <GiftCard
              gift={item}
              layout="list"
              onPress={(g) => safePush(`/gift/${g.id}`)}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.md,
  },
  padded: {
    paddingHorizontal: Spacing.pageMargin,
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
});
