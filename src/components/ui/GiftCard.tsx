import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { Gift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';
import { AnimatedPressable } from './AnimatedPressable';
import { AppText } from './AppText';

interface GiftCardProps {
  gift: Gift;
  onPress: (gift: Gift) => void;
  onMore?: (gift: Gift) => void;
  layout?: 'grid' | 'list';
  compactDate?: boolean;
  showDetails?: boolean;
}

export const GiftCard = memo(function GiftCard({
  gift,
  onPress,
  onMore,
  layout = 'grid',
  compactDate = false,
  showDetails = false,
}: GiftCardProps) {
  const theme = useAppTheme();

  const title = gift.title?.trim() || 'Gift memory';
  const senderLabel = gift.sender?.name
    ? `From ${gift.sender.name}${
        showDetails && gift.sender.relationship ? ` (${gift.sender.relationship})` : ''
      }`
    : 'Sender not added';
  const dateLabel = formatFriendlyDate(gift.receivedDate, !compactDate);
  const metaLine =
    (compactDate || showDetails) && gift.occasion?.name
      ? `${gift.occasion.name} · ${dateLabel}`
      : dateLabel;

  if (layout === 'list') {
    return (
      <AnimatedPressable
        accessibilityRole="button"
        pressScale={0.98}
        pressOpacity={0.94}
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
          <View style={styles.listHeaderRow}>
            <View style={[styles.topText, { flex: 1 }]}>
              <AppText variant="labelLg" color={theme.onSurface} numberOfLines={1}>
                {title}
              </AppText>
              <AppText variant="labelMd" color={theme.onSurfaceVariant} numberOfLines={1}>
                {senderLabel}
              </AppText>
            </View>
            {onMore ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Actions for ${title}`}
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  onMore(gift);
                }}
                style={({ pressed }) => [
                  styles.moreBtn,
                  { backgroundColor: pressed ? theme.surfaceVariant : 'transparent' },
                ]}
              >
                <MaterialIcons name="more-vert" size={18} color={theme.onSurfaceVariant} />
              </Pressable>
            ) : null}
          </View>

          {showDetails && gift.familyProfile ? (
            <View style={styles.pillRow}>
              <View style={[styles.pill, { backgroundColor: theme.softLavender }]}>
                <AppText variant="labelSm" color={theme.primaryAccent} numberOfLines={1}>
                  For {gift.familyProfile.name}
                </AppText>
              </View>
            </View>
          ) : null}

          <AppText
            variant="labelSm"
            color={theme.onSurfaceVariant}
            tabularNums
            numberOfLines={1}
          >
            {gift.occasion?.name ? `${gift.occasion.name} · ${dateLabel}` : dateLabel}
          </AppText>

          {showDetails && gift.notes ? (
            <AppText variant="bodyMd" color={theme.onSurfaceVariant} numberOfLines={2}>
              {gift.notes}
            </AppText>
          ) : null}
        </View>
      </AnimatedPressable>
    );
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      pressScale={0.975}
      pressOpacity={0.94}
      containerStyle={styles.gridWrap}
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
        {onMore ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${title}`}
            hitSlop={6}
            onPress={(e) => {
              e.stopPropagation();
              onMore(gift);
            }}
            style={({ pressed }) => [
              styles.gridMoreOverlay,
              {
                backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <MaterialIcons name="more-vert" size={16} color={theme.onSurface} />
          </Pressable>
        ) : null}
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

        {showDetails && gift.familyProfile ? (
          <View style={styles.pillRow}>
            <View style={[styles.pill, { backgroundColor: theme.softLavender }]}>
              <AppText variant="labelSm" color={theme.primaryAccent} numberOfLines={1}>
                For {gift.familyProfile.name}
              </AppText>
            </View>
          </View>
        ) : null}

        {showDetails && gift.notes ? (
          <AppText variant="labelSm" color={theme.onSurfaceVariant} numberOfLines={1}>
            {gift.notes}
          </AppText>
        ) : null}

        <AppText
          variant="labelSm"
          color={theme.onSurfaceVariant}
          tabularNums
          numberOfLines={1}
        >
          {metaLine}
        </AppText>
      </View>
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  gridWrap: {
    flex: 1,
  },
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
  gridMoreOverlay: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    alignItems: 'flex-start',
  },
  listThumbWrap: {
    width: 88,
    height: 88,
    borderRadius: Radius.default,
    overflow: 'hidden',
  },
  listContent: {
    flex: 1,
    gap: Spacing.xs,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xs,
  },
  moreBtn: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  pill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  topText: {
    gap: 2,
  },
  fullImg: {
    width: '100%',
    height: '100%',
  },
});
