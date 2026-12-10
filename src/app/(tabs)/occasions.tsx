import React from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState, ErrorState, GiftGridSkeleton } from '@/components/ui/StateViews';
import { useOccasionsQuery } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

export default function OccasionsScreen() {
  const theme = useAppTheme();
  const occasionsQuery = useOccasionsQuery();

  const occasions = occasionsQuery.data ?? [];

  return (
    <ScreenContainer edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <IconButton
            icon="arrow-back"
            accessibilityLabel="Back to Home"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/home'))}
          />
          <View style={styles.titleBlock}>
            <AppText variant="headlineMd">Occasions.</AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Your family celebrations, organized.
            </AppText>
          </View>
        </View>
        <AppButton
          label="Create"
          icon="add"
          fullWidth={false}
          style={styles.createBtn}
          onPress={() => router.push('/occasions/manage')}
        />
      </View>

      {occasionsQuery.isLoading ? (
        <View style={styles.padded}>
          <GiftGridSkeleton count={4} />
        </View>
      ) : occasionsQuery.isError ? (
        <View style={styles.padded}>
          <ErrorState
            message={
              occasionsQuery.error instanceof ApiClientError
                ? occasionsQuery.error.message
                : 'Unable to load occasions.'
            }
            onRetry={() => occasionsQuery.refetch()}
          />
        </View>
      ) : (
        <FlatList
          data={occasions}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={occasionsQuery.isRefetching}
              onRefresh={() => {
                void occasionsQuery.refetch();
              }}
              tintColor={theme.primary}
              colors={[theme.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="celebration"
              title="No occasions yet"
              message="Create celebrations like First Birthday, Diwali, or Naming Ceremony, or add an occasion when saving a gift."
              actionLabel="Create occasion"
              onAction={() => router.push('/occasions/manage')}
            />
          }
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => router.push(`/occasions/${item.id}`)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: theme.surface,
                  borderColor: pressed ? theme.primary : theme.border,
                },
              ]}
            >
              <View
                style={[
                  styles.cover,
                  {
                    backgroundColor:
                      index % 2 === 0 ? theme.softLavender : theme.warmAccent,
                  },
                ]}
              >
                {item.coverThumbnailUrl ? (
                  <Image
                    source={{ uri: item.coverThumbnailUrl }}
                    style={styles.fullImg}
                    contentFit="cover"
                    transition={150}
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <MaterialIcons
                    name="celebration"
                    size={34}
                    color={theme.primaryAccent}
                  />
                )}
              </View>
              <View style={styles.cardBody}>
                <AppText variant="labelLg" numberOfLines={2}>
                  {item.name}
                </AppText>
                <AppText
                  variant="labelSm"
                  color={theme.onSurfaceVariant}
                  tabularNums
                  numberOfLines={1}
                >
                  {item.giftsCount} {item.giftsCount === 1 ? 'gift' : 'gifts'}
                  {item.date ? ` · ${formatFriendlyDate(item.date)}` : ''}
                </AppText>
              </View>
            </Pressable>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  createBtn: {
    paddingHorizontal: Spacing.lg,
  },
  padded: {
    paddingHorizontal: Spacing.pageMargin,
  },
  listContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  columnWrapper: {
    gap: Spacing.md,
  },
  card: {
    flex: 1,
    maxWidth: '48.5%',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    aspectRatio: 4 / 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
  cardBody: {
    padding: Spacing.md,
    gap: Spacing.xs,
    flex: 1,
    justifyContent: 'space-between',
  },
});
