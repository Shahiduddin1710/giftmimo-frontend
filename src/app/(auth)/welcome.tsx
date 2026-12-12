import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { GoogleAuthButton } from '@/components/ui/GoogleAuthButton';
import { openLegalDocument } from '@/config/legal';
import { useGoogleAuth } from '@/features/auth/useGoogleAuth';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

export default function WelcomeScreen() {
  const theme = useAppTheme();
  const { loading: googleLoading, startGoogleSignIn } = useGoogleAuth();

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BrandLogo size="sm" />
          <AppText variant="titleLg">GiftMimo</AppText>
        </View>

        <View style={styles.main}>
          <Pressable
            onPress={() => router.push('/(auth)/onboarding')}
            style={[
              styles.heroCard,
              {
                backgroundColor: theme.warmAccent,
                borderColor: theme.border,
              },
            ]}
          >
            <Image
              source={require('@/assets/images/welcome-gift.jpg')}
              style={styles.heroImage}
              contentFit="cover"
              transition={200}
            />
            <View
              style={[
                styles.tourPill,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              <MaterialIcons name="auto-stories" size={14} color={theme.primaryAccent} />
              <AppText variant="labelSm" color={theme.primaryAccent}>
                How it works
              </AppText>
            </View>
          </Pressable>

          <View style={styles.copyBlock}>
            <AppText variant="headlineLg" style={styles.centeredText}>
              Memories worth keeping.
            </AppText>
            <AppText
              variant="bodyLg"
              color={theme.onSurfaceVariant}
              style={styles.centeredText}
            >
              Save photos of every gift, who gave it, and the occasion, all in one private family journal.
            </AppText>
          </View>

          <View style={styles.actions}>
            <AppButton
              label="Create an account"
              onPress={() => router.push('/(auth)/signup')}
            />
            <AppButton
              label="Log in"
              variant="secondary"
              onPress={() => router.push('/(auth)/login')}
            />
            <GoogleAuthButton
              loading={googleLoading}
              onPress={startGoogleSignIn}
            />
          </View>
        </View>

        <View style={styles.footer}>
          <AppText
            variant="labelSm"
            color={theme.onSurfaceVariant}
            style={styles.centeredText}
          >
            By continuing, you agree to our{' '}
            <AppText
              variant="labelSm"
              color={theme.primaryAccent}
              style={styles.linkText}
              onPress={() => openLegalDocument('terms')}
            >
              Terms & Conditions
            </AppText>{' '}
            and{' '}
            <AppText
              variant="labelSm"
              color={theme.primaryAccent}
              style={styles.linkText}
              onPress={() => openLegalDocument('privacy')}
            >
              Privacy Policy
            </AppText>
            .
          </AppText>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.xl,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  main: {
    gap: Spacing.xl,
    marginVertical: 'auto',
  },
  heroCard: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: Radius.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  tourPill: {
    position: 'absolute',
    bottom: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  copyBlock: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  centeredText: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.md,
  },
  footer: {
    paddingBottom: Spacing.xs,
  },
  linkText: {
    textDecorationLine: 'underline',
  },
});
