import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { authApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

export default function PasswordResetSentScreen() {
  const theme = useAppTheme();
  const { email, configured } = useLocalSearchParams<{ email?: string; configured?: string }>();
  const showToast = useToastStore((s) => s.showToast);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);

  const emailConfigured = configured === '1';

  const handleResend = async () => {
    if (!email || resending || resent) return;
    setResending(true);
    try {
      await authApi.forgotPassword(email);
      setResent(true);
      showToast('Reset instructions sent again.', 'success');
    } catch {
      showToast('Could not resend right now.', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.topSpacer} />

      <View style={styles.main}>
        <View style={[styles.circle, { backgroundColor: theme.softLavender }]}>
          <MaterialIcons name="mark-email-read" size={42} color={theme.primaryAccent} />
          <View
            style={[
              styles.badge,
              {
                backgroundColor: theme.success,
                borderColor: theme.background,
              },
            ]}
          >
            <MaterialIcons name="check" size={18} color={theme.onSuccess} />
          </View>
        </View>

        <View style={styles.copy}>
          <AppText variant="headlineLg" style={styles.centered}>
            Check your inbox.
          </AppText>
          <AppText
            variant="bodyLg"
            color={theme.onSurfaceVariant}
            style={styles.centered}
          >
            {emailConfigured
              ? `We’ve sent a password reset code to ${email || 'your email'}. Enter the code on the next screen to set a new password.`
              : `Email delivery is not configured on this server yet. Configure Brevo settings on the backend to send reset codes to ${email || 'your email'}.`}
          </AppText>
        </View>

        <View style={styles.actions}>
          <AppButton
            label="Enter reset code"
            onPress={() => router.push('/(auth)/reset-password')}
          />
          <AppButton
            label={resent ? 'Reset email sent again' : 'Resend email'}
            variant="secondary"
            loading={resending}
            disabled={resent || !email}
            onPress={handleResend}
          />
          <AppButton
            label="Back to login"
            variant="ghost"
            onPress={() => router.replace('/(auth)/login')}
          />
        </View>
      </View>

      <View style={styles.footer}>
        <AppText variant="labelSm" color={theme.onSurfaceVariant} style={styles.centered}>
          Didn’t receive it? Check your spam or promotions folder.
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingVertical: Spacing.xl,
  },
  topSpacer: {
    height: 32,
  },
  main: {
    alignItems: 'center',
    gap: Spacing.xl,
  },
  circle: {
    width: 96,
    height: 96,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: Spacing.sm,
    maxWidth: 320,
  },
  centered: {
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
  },
  footer: {
    paddingBottom: Spacing.sm,
  },
});
