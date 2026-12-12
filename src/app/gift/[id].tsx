import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AnimatedPressable } from '@/components/ui/AnimatedPressable';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { ErrorState, GiftDetailSkeleton } from '@/components/ui/StateViews';
import { useGiftDetailQuery, useInvalidateGiftData } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { giftsApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { safePush } from '@/theme/navigation';
import { useAppTheme } from '@/theme/ThemeContext';
import { BrandColors, Radius, Spacing } from '@/theme/tokens';
import { formatFriendlyDate } from '@/utils/date';

export default function GiftDetailsScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const giftQuery = useGiftDetailQuery(id || '');
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [fullImageOpen, setFullImageOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const gift = giftQuery.data;

  const handleShare = async () => {
    if (!gift) return;
    const parts = [
      gift.title ? `${gift.title}` : 'Gift memory',
      gift.sender?.name ? `Gifted by ${gift.sender.name}` : null,
      gift.occasion?.name ? `Occasion: ${gift.occasion.name}` : null,
      `Received: ${formatFriendlyDate(gift.receivedDate)}`,
      gift.notes ? `\n"${gift.notes}"` : null,
    ].filter(Boolean);

    try {
      await Share.share({ message: parts.join('\n') });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDelete = async () => {
    if (!gift || deleting) return;
    setDeleting(true);
    try {
      await giftsApi.remove(gift.id);
      invalidateAll();
      setDeleteConfirmOpen(false);
      showToast('Gift deleted.', 'success');
      router.back();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not delete gift.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  if (giftQuery.isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader />
        <GiftDetailSkeleton />
      </ScreenContainer>
    );
  }

  if (giftQuery.isError || !gift) {
    return (
      <ScreenContainer>
        <ScreenHeader />
        <View style={styles.padded}>
          <ErrorState
            message={
              giftQuery.error instanceof ApiClientError
                ? giftQuery.error.message
                : 'Could not load this gift memory.'
            }
            onRetry={() => giftQuery.refetch()}
          />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScreenHeader
        rightSlot={
          <>
            <IconButton icon="share" accessibilityLabel="Share gift memory" onPress={handleShare} />
            <IconButton
              icon="more-vert"
              accessibilityLabel="More options"
              onPress={() => setMenuOpen(true)}
            />
          </>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Edge-to-Edge Square Photograph */}
        <StaggerEntrance index={0}>
          <AnimatedPressable
            pressScale={0.985}
            onPress={() => setFullImageOpen(true)}
            style={[styles.heroWrap, { backgroundColor: theme.surfaceVariant }]}
          >
            <Image
              source={{ uri: gift.imageUrl }}
              style={styles.heroImg}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
            />
            <View
              style={[
                styles.expandBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <MaterialIcons name="open-in-full" size={20} color={theme.onSurface} />
            </View>
          </AnimatedPressable>
        </StaggerEntrance>

        {/* Personal Memory Details */}
        <View style={styles.body}>
          <StaggerEntrance index={1} style={styles.titleBlock}>
            <AppText variant="headlineLg">
              {gift.title?.trim() || 'Gift memory'}
            </AppText>
            {gift.sender ? (
              <AnimatedPressable
                pressScale={0.97}
                haptic="selection"
                onPress={() => safePush(`/senders/${gift.sender!.id}`)}
              >
                <AppText variant="titleMd" color={theme.primaryAccent}>
                  Gifted by {gift.sender.name}
                </AppText>
              </AnimatedPressable>
            ) : (
              <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
                Sender not added
              </AppText>
            )}
          </StaggerEntrance>

          {/* Structured Memory Attributes */}
          <StaggerEntrance
            index={2}
            style={[
              styles.attrGrid,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Pressable
              disabled={!gift.occasion}
              onPress={() => gift.occasion && safePush(`/occasions/${gift.occasion.id}`)}
              style={styles.attrCell}
            >
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Occasion
              </AppText>
              <AppText
                variant="labelLg"
                color={gift.occasion ? theme.primaryAccent : theme.onSurface}
              >
                {gift.occasion?.name || 'Not added'}
              </AppText>
            </Pressable>

            <View style={styles.attrCell}>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Received date
              </AppText>
              <AppText variant="labelLg" tabularNums>
                {formatFriendlyDate(gift.receivedDate)}
              </AppText>
            </View>

            <View style={styles.attrCell}>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                For
              </AppText>
              <AppText variant="labelLg">
                {gift.familyProfile?.name || 'Not added'}
              </AppText>
            </View>

            <View style={styles.attrCell}>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                Category
              </AppText>
              <AppText variant="labelLg">{gift.category || 'Not added'}</AppText>
            </View>
          </StaggerEntrance>

          {/* Personal Notes */}
          {gift.notes ? (
            <StaggerEntrance
              index={3}
              style={[
                styles.notesCard,
                { backgroundColor: theme.warmAccent, borderColor: theme.border },
              ]}
            >
              <AppText variant="labelMd" color={theme.onSurfaceVariant}>
                Personal note
              </AppText>
              <AppText variant="bodyLg" color={theme.onWarmAccent}>
                {gift.notes}
              </AppText>
            </StaggerEntrance>
          ) : null}

          {/* Actions */}
          <StaggerEntrance index={3} style={styles.actions}>
            <AppButton
              label="Edit gift"
              icon="edit"
              fullWidth={false}
              style={{ flex: 1 }}
              onPress={() => safePush(`/gift/edit/${gift.id}`)}
            />
            <AppButton
              label="Share"
              variant="secondary"
              icon="share"
              fullWidth={false}
              style={{ flex: 1 }}
              onPress={handleShare}
            />
          </StaggerEntrance>
        </View>
      </ScrollView>

      {/* Fullscreen Image Viewer */}
      <Modal
        visible={fullImageOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFullImageOpen(false)}
      >
        <View
          style={[
            styles.fullscreenOverlay,
            { paddingTop: insets.top, paddingBottom: insets.bottom },
          ]}
        >
          <View style={styles.fullscreenHeader}>
            <IconButton
              icon="close"
              accessibilityLabel="Close full screen image"
              onPress={() => setFullImageOpen(false)}
            />
          </View>
          <Image
            source={{ uri: gift.imageUrl }}
            style={styles.fullscreenImg}
            contentFit="contain"
          />
        </View>
      </Modal>

      {/* More Options Bottom Sheet */}
      <AppBottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Gift options"
      >
        <AppButton
          label="Edit gift details"
          variant="secondary"
          icon="edit"
          onPress={() => {
            setMenuOpen(false);
            safePush(`/gift/edit/${gift.id}`);
          }}
        />
        <AppButton
          label="Delete gift"
          variant="danger"
          icon="delete-outline"
          onPress={() => {
            setMenuOpen(false);
            setDeleteConfirmOpen(true);
          }}
        />
      </AppBottomSheet>

      <ConfirmDialog
        visible={deleteConfirmOpen}
        title="Delete this gift memory?"
        message="This gift and its photo will be permanently removed."
        confirmLabel="Delete gift"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirmOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  heroWrap: {
    width: '100%',
    aspectRatio: 1,
    overflow: 'hidden',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  expandBtn: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: Spacing.pageMargin,
    gap: Spacing.xl,
  },
  titleBlock: {
    gap: Spacing.xs,
  },
  attrGrid: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: Spacing.lg,
  },
  attrCell: {
    width: '50%',
    gap: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  notesCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  skeletonWrap: {
    gap: Spacing.lg,
    paddingHorizontal: Spacing.pageMargin,
  },
  skeletonHero: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: Radius.md,
  },
  skeletonLine: {
    height: 24,
    width: '65%',
    borderRadius: 6,
  },
  skeletonLineSm: {
    height: 16,
    width: '40%',
    borderRadius: 6,
  },
  padded: {
    padding: Spacing.pageMargin,
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: BrandColors.mediaBackground,
  },
  fullscreenHeader: {
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.sm,
    alignItems: 'flex-start',
  },
  fullscreenImg: {
    flex: 1,
  },
});
