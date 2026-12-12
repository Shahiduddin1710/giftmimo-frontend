import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/ThemeContext';
import { MoneyGift } from '@/types/api';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate } from '@/utils/date';

interface MoneyTransactionCardProps {
  item: MoneyGift;
  onPress?: (item: MoneyGift) => void;
  onMore?: (item: MoneyGift) => void;
}

export function MoneyTransactionCard({ item, onPress, onMore }: MoneyTransactionCardProps) {
  const theme = useAppTheme();

  return (
    <AnimatedPressable
      onPress={() => onPress?.(item)}
      accessibilityRole="button"
      accessibilityLabel={`${formatPaiseToInr(item.amountPaise)} from ${item.senderName}`}
      pressScale={0.98}
      pressOpacity={0.94}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? theme.surfaceVariant : theme.surface,
          borderColor: pressed ? theme.primary : theme.border,
        },
      ]}
    >
      <View style={[styles.iconBadge, { backgroundColor: theme.softLavender }]}>
        <MaterialIcons name="currency-rupee" size={20} color={theme.primaryAccent} />
      </View>

      <View style={styles.body}>
        <View style={styles.topRow}>
          <View style={styles.senderBlock}>
            <AppText variant="labelLg" numberOfLines={1}>
              {item.senderName}
            </AppText>
            {item.relationship ? (
              <AppText variant="labelSm" color={theme.onSurfaceVariant} numberOfLines={1}>
                {item.relationship}
              </AppText>
            ) : null}
          </View>
          <View style={styles.amountActions}>
            <AppText variant="titleMd" color={theme.primaryAccent} tabularNums>
              {formatPaiseToInr(item.amountPaise)}
            </AppText>
            {onMore ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Actions for money gift from ${item.senderName}`}
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  onMore(item);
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
        </View>

        <View style={styles.metaRow}>
          {item.familyProfile ? (
            <View style={[styles.pill, { backgroundColor: theme.surfaceVariant }]}>
              <AppText variant="labelSm" color={theme.onSurface} numberOfLines={1}>
                For {item.familyProfile.name}
              </AppText>
            </View>
          ) : null}
          {item.occasion ? (
            <View style={[styles.pill, { backgroundColor: theme.warmAccent, borderColor: theme.border, borderWidth: 1 }]}>
              <AppText variant="labelSm" color={theme.onWarmAccent} numberOfLines={1}>
                {item.occasion.name}
              </AppText>
            </View>
          ) : null}
          <AppText variant="labelSm" color={theme.onSurfaceVariant} tabularNums>
            {formatFriendlyDate(item.receivedDate)}
          </AppText>
        </View>

        {item.notes ? (
          <AppText variant="bodyMd" color={theme.onSurfaceVariant} numberOfLines={2}>
            {item.notes}
          </AppText>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  body: {
    flex: 1,
    gap: Spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  amountActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  moreBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  senderBlock: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  pill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
});
