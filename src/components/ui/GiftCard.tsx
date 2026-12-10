import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useAppTheme } from '@/theme/ThemeContext';
import { Gift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';
import { AppText } from './AppText';

interface GiftCardProps {
  gift: Gift;
  onPress: (gift: Gift) => void;
  layout?: 'grid' | 'list';
  compactDate?: boolean;
}

export const GiftCard = memo(function GiftCard({
  gift,
  onPress,
  layout = 'grid',
  compactDate = false,
}: GiftCardProps) {
  const theme = useAppTheme();

  const title = gift.title?.trim() || 'Gift memory';
  const senderLabel = gift.sender?.name ? `From ${gift.sender.name}` : 'Sender not added';
  const dateLabel = formatFriendlyDate(gift.receivedDate, !compactDate);
  const metaLine =
    compactDate && gift.occasion?.name
      ? `${gift.occasion.name} · ${dateLabel}`
      : dateLabel;

  if (layout === 'list') {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => onPress(gift)}
        style={({ pressed }) => [
          styles.listCard,
          {
            backgroundColor: theme.surface,
            borderColor: pressed ? theme.primary : theme.border,
          },
        ]}
      >
        <View style={[styles.listThumbWrap, { backgroundColor: theme.surfaceVariant }]}>
          <Image
            source={{ uri: gift.thumbnailUrl || gift.imageUrl }}
            style={styles.fullImg}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
          />
        </View>
        <View style={styles.listContent}>
          <View style={styles.topText}>
            <AppText variant="labelLg" color={theme.onSurface} numberOfLines={1}>
              {title}
            </AppText>
            <AppText variant="labelMd" color={theme.onSurfaceVariant} numberOfLines={1}>
              {senderLabel}
            </AppText>
          </View>
          <AppText
            variant="labelSm"
            color={theme.onSurfaceVariant}
            tabularNums
            numberOfLines={1}
          >
            {gift.occasion?.name ? `${gift.occasion.name} · ${dateLabel}` : dateLabel}
          </AppText>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress(gift)}
      style={({ pressed }) => [
        styles.gridCard,
        {
          backgroundColor: theme.surface,
          borderColor: pressed ? theme.primary : theme.border,
        },
      ]}
    >
      <View style={[styles.gridThumbWrap, { backgroundColor: theme.surfaceVariant }]}>
        <Image
          source={{ uri: gift.thumbnailUrl || gift.imageUrl }}
          style={styles.fullImg}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      </View>
      <View style={styles.gridContent}>
        <View style={styles.topText}>
          <AppText variant="labelLg" color={theme.onSurface} numberOfLines={1}>
            {title}
          </AppText>
          <AppText variant="labelMd" color={theme.onSurfaceVariant} numberOfLines={1}>
            {senderLabel}
          </AppText>
        </View>
        <AppText
          variant="labelSm"
          color={theme.onSurfaceVariant}
          tabularNums
          numberOfLines={1}
        >
          {metaLine}
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  gridCard: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  gridThumbWrap: {
    width: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
  },
  gridContent: {
    padding: Spacing.md,
    gap: Spacing.xs,
    flex: 1,
    justifyContent: 'space-between',
  },
  listCard: {
    flexDirection: 'row',
    borderRadius: Radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    padding: Spacing.sm,
    gap: Spacing.md,
    alignItems: 'center',
  },
  listThumbWrap: {
    width: 84,
    height: 84,
    borderRadius: Radius.default,
    overflow: 'hidden',
  },
  listContent: {
    flex: 1,
    gap: Spacing.xs,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  topText: {
    gap: 2,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
});
