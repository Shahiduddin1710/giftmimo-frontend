import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { ErrorState, MoneyDetailSkeleton } from '@/components/ui/StateViews';
import {
  useInvalidateMoneyData,
  useMoneyDetailQuery,
} from '@/features/money/useMoneyQueries';
import { ApiClientError } from '@/services/apiClient';
import { moneyApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';
import { formatPaiseToInr } from '@/utils/currency';
import { formatFriendlyDate } from '@/utils/date';

export default function MoneyDetailScreen() {
  const theme = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detailQuery = useMoneyDetailQuery(id ?? '');
  const invalidateMoney = useInvalidateMoneyData();
  const showToast = useToastStore((s) => s.showToast);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const record = detailQuery.data;

  const handleDelete = async () => {
    if (!record || deleting) return;
    setDeleting(true);
    try {
      await moneyApi.remove(record.id);
      invalidateMoney();
      setDeleteOpen(false);
      showToast('Money record deleted.', 'success');
      router.back();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to delete money record.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  if (detailQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Money gift" bordered />
        <MoneyDetailSkeleton />
      </ScreenContainer>
    );
  }

  if (detailQuery.isError || !record) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Money gift" bordered />
        <View style={styles.padded}>
          <ErrorState
            message={
              detailQuery.error instanceof ApiClientError
                ? detailQuery.error.message
                : 'Could not load this money record.'
            }
            onRetry={() => detailQuery.refetch()}
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Money gift"
        bordered
        rightSlot={
          <IconButton
            icon="edit"
            accessibilityLabel="Edit money gift"
            onPress={() => safePush(`/money/edit/${record.id}`)}
          />
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Amount Hero Card */}
        <StaggerEntrance index={0} style={[styles.amountCard, { backgroundColor: theme.primary }]}>
          <AppText variant="labelMd" color={theme.onPrimaryMuted}>
            Amount received
          </AppText>
          <AppText variant="headlineLg" color={theme.onPrimary} tabularNums>
            {formatPaiseToInr(record.amountPaise)}
          </AppText>
          <AppText variant="bodyMd" color={theme.onPrimaryMuted}>
            From {record.senderName}
            {record.relationship ? ` (${record.relationship})` : ''}
          </AppText>
        </StaggerEntrance>

        {/* Structured Details */}
        <StaggerEntrance
          index={1}
          style={[
            styles.attrGrid,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.attrCell}>
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Received from
            </AppText>
            <AppText variant="labelLg">{record.senderName}</AppText>
          </View>

          <View style={styles.attrCell}>
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Received by
            </AppText>
            <AppText variant="labelLg">
              {record.familyProfile?.name || 'Not added'}
            </AppText>
          </View>

          <View style={styles.attrCell}>
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Relationship
            </AppText>
            <AppText variant="labelLg">{record.relationship || 'Not added'}</AppText>
          </View>

          <Pressable
            disabled={!record.occasion}
            onPress={() => record.occasion && safePush(`/occasions/${record.occasion.id}`)}
            style={styles.attrCell}
          >
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Occasion
            </AppText>
            <AppText
              variant="labelLg"
              color={record.occasion ? theme.primaryAccent : theme.onSurface}
            >
              {record.occasion?.name || 'Not added'}
            </AppText>
          </Pressable>

          <View style={styles.attrCell}>
            <AppText variant="labelSm" color={theme.onSurfaceVariant}>
              Date received
            </AppText>
            <AppText variant="labelLg" tabularNums>
              {formatFriendlyDate(record.receivedDate)}
            </AppText>
          </View>
        </StaggerEntrance>

        {record.notes ? (
          <StaggerEntrance
            index={2}
            style={[
              styles.notesCard,
              { backgroundColor: theme.warmAccent, borderColor: theme.border },
            ]}
          >
            <AppText variant="labelMd" color={theme.onSurfaceVariant}>
              Notes
            </AppText>
            <AppText variant="bodyLg">{record.notes}</AppText>
          </StaggerEntrance>
        ) : null}

        <StaggerEntrance index={2} style={styles.actions}>
          <AppButton
            label="Edit money record"
            icon="edit"
            onPress={() => safePush(`/money/edit/${record.id}`)}
          />
          <AppButton
            label="Delete record"
            variant="danger"
            icon="delete-outline"
            onPress={() => setDeleteOpen(true)}
          />
        </StaggerEntrance>
      </ScrollView>

      <ConfirmDialog
        visible={deleteOpen}
        title="Delete money record?"
        message="This record will be permanently removed and your totals will update."
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        cancelLabel="Cancel"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padded: {
    padding: Spacing.pageMargin,
  },
  scrollContent: {
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.lg,
    gap: Spacing.xl,
  },
  amountCard: {
    borderRadius: Radius.md,
    padding: Spacing.xl,
    gap: Spacing.xs,
    alignItems: 'flex-start',
  },
  attrGrid: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.lg,
  },
  attrCell: {
    width: '45%',
    gap: 2,
  },
  notesCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  actions: {
    gap: Spacing.md,
  },
});
