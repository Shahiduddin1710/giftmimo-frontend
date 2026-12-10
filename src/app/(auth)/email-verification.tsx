import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { OtpInputGrid } from '@/components/ui/OtpInputGrid';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

function formatCooldown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getSecondsLeft(resendAvailableAt: number): number {
  return Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000));
}

export default function EmailVerificationScreen() {
  const theme = useAppTheme();
  const pending = useAuthStore((s) => s.pendingVerification);
  const startPendingVerification = useAuthStore((s) => s.startPendingVerification);
  const clearPendingVerification = useAuthStore((s) => s.clearPendingVerification);
  const setSession = useAuthStore((s) => s.setSession);
  const showToast = useToastStore((s) => s.showToast);

  const [otp, setOtp] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(() =>
    pending ? getSecondsLeft(pending.resendAvailableAt) : 0
  );

  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [changeEmailError, setChangeEmailError] = useState<string | null>(null);
  const [changingEmail, setChangingEmail] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const syncTimer = () => {
      setSecondsLeft(getSecondsLeft(pending.resendAvailableAt));
    };
    syncTimer();
    const interval = setInterval(syncTimer, 1000);
    return () => clearInterval(interval);
  }, [pending]);

  const email = pending?.email || '';

  const handleVerify = async (codeOverride?: string) => {
    const code = (codeOverride ?? otp).trim();
    if (!email || code.length !== 6 || verifying) return;

    setErrorMessage(null);
    setVerifying(true);
    try {
      const res = await authApi.verifyEmail({ email, otp: code });
      await setSession(res.data.user, res.data.tokens);
      showToast('Email verified! Welcome to GiftMimo.', 'success');
      router.replace('/(auth)/initial-setup');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Could not verify code. Please check and try again.';
      setErrorMessage(msg);
      if (
        err instanceof ApiClientError &&
        (err.code === 'OTP_MAX_ATTEMPTS' || err.code === 'OTP_EXPIRED')
      ) {
        setOtp('');
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email || secondsLeft > 0 || resending) return;

    setErrorMessage(null);
    setResending(true);
    try {
      const res = await authApi.resendVerification(email);
      const nextRetry = res.data.retryAfterSeconds || 60;
      await startPendingVerification({
        email,
        verificationToken: pending?.verificationToken || '',
        retryAfterSeconds: nextRetry,
      });

      if (!res.data.emailVerificationSent) {
        showToast(
          'Could not deliver verification email. Please check your configuration and try again.',
          'error'
        );
      } else {
        setOtp('');
        showToast('A fresh 6-digit code has been sent.', 'success');
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'OTP_COOLDOWN') {
        const details =
          err.details && !Array.isArray(err.details) ? err.details : {};
        const retry =
          typeof details.retryAfterSeconds === 'number' ? details.retryAfterSeconds : 60;
        await startPendingVerification({
          email,
          verificationToken: pending?.verificationToken || '',
          retryAfterSeconds: retry,
        });
      }
      showToast(
        err instanceof ApiClientError ? err.message : 'Unable to resend code.',
        'error'
      );
    } finally {
      setResending(false);
    }
  };

  const handleChangeEmail = async () => {
    if (changingEmail) return;
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setChangeEmailError('Please enter a valid email address.');
      return;
    }
    if (!pending?.verificationToken) {
      setChangeEmailError('Verification session expired. Please log in again.');
      return;
    }

    setChangeEmailError(null);
    setChangingEmail(true);
    try {
      const res = await authApi.changeVerificationEmail({
        verificationToken: pending.verificationToken,
        newEmail: trimmed,
      });

      await startPendingVerification({
        email: res.data.email,
        verificationToken: res.data.verificationToken,
        retryAfterSeconds: res.data.retryAfterSeconds,
      });

      setOtp('');
      setErrorMessage(null);
      setNewEmail('');
      setChangeEmailOpen(false);

      if (res.data.emailVerificationSent) {
        showToast(`Verification code sent to ${res.data.email}.`, 'success');
      } else {
        showToast(
          'Email updated, but we could not send the code. Tap Resend code to try again.',
          'error'
        );
      }
    } catch (err) {
      setChangeEmailError(
        err instanceof ApiClientError ? err.message : 'Could not update email address.'
      );
    } finally {
      setChangingEmail(false);
    }
  };

  const handleBackToLogin = async () => {
    await clearPendingVerification();
    router.replace('/(auth)/login');
  };

  return (
    <KeyboardAwareScreen
      header={
        <View style={styles.header}>
          <BrandLogo size="sm" />
          <AppText variant="titleMd">GiftMimo</AppText>
        </View>
      }
      contentContainerStyle={styles.content}
    >
      <View style={styles.main}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.softLavender, borderColor: theme.border },
          ]}
        >
          <MaterialIcons name="mark-email-unread" size={38} color={theme.primaryAccent} />
        </View>

        <View style={styles.headerCopy}>
          <AppText variant="headlineLg" style={styles.centered}>
            Verify your email
          </AppText>
          <AppText
            variant="bodyLg"
            color={theme.onSurfaceVariant}
            style={styles.centered}
          >
            Enter the 6-digit verification code sent to your email address.
          </AppText>
          {email ? (
            <View
              style={[
                styles.emailPill,
                { backgroundColor: theme.warmAccent, borderColor: theme.border },
              ]}
            >
              <AppText variant="labelLg" color={theme.onWarmAccent} numberOfLines={1}>
                {email}
              </AppText>
            </View>
          ) : null}
        </View>

        {errorMessage ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorBanner,
              { backgroundColor: theme.surface, borderColor: theme.error },
            ]}
          >
            <MaterialIcons name="error-outline" size={20} color={theme.error} />
            <AppText variant="bodyMd" color={theme.error} style={{ flex: 1 }}>
              {errorMessage}
            </AppText>
          </View>
        ) : null}

        <OtpInputGrid
          value={otp}
          onChange={(next) => {
            setOtp(next);
            if (errorMessage) setErrorMessage(null);
          }}
          hasError={Boolean(errorMessage)}
          disabled={verifying}
        />

        <View style={styles.actionsBlock}>
          <AppButton
            label={verifying ? 'Verifying...' : 'Verify Email'}
            loading={verifying}
            disabled={otp.length !== 6 || verifying}
            onPress={() => void handleVerify()}
          />

          <View style={styles.resendRow}>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Didn’t receive the code?
            </AppText>
            {secondsLeft > 0 ? (
              <AppText
                variant="labelMd"
                color={theme.onSurfaceVariant}
                tabularNums
              >
                Resend code in {formatCooldown(secondsLeft)}
              </AppText>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={resending}
                onPress={() => void handleResend()}
                style={({ pressed }) => ({
                  paddingVertical: Spacing.xs,
                  opacity: pressed || resending ? 0.6 : 1,
                })}
              >
                <AppText variant="labelLg" color={theme.primaryAccent}>
                  {resending ? 'Sending code...' : 'Resend code'}
                </AppText>
              </Pressable>
            )}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        {pending?.verificationToken ? (
          <AppButton
            label="Change email"
            variant="ghost"
            fullWidth={false}
            disabled={verifying || resending}
            onPress={() => {
              setNewEmail(email);
              setChangeEmailError(null);
              setChangeEmailOpen(true);
            }}
          />
        ) : null}

        <AppButton
          label="Back to login"
          variant="ghost"
          fullWidth={false}
          disabled={verifying}
          onPress={() => void handleBackToLogin()}
        />
      </View>

      <AppBottomSheet
        visible={changeEmailOpen}
        onClose={() => {
          if (!changingEmail) setChangeEmailOpen(false);
        }}
        title="Change email address"
      >
        <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
          Enter the email address where you would like to receive your 6-digit verification code.
        </AppText>
        <AppInput
          label="New email address"
          placeholder="priya.sharma@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          value={newEmail}
          onChangeText={(text) => {
            setNewEmail(text);
            if (changeEmailError) setChangeEmailError(null);
          }}
          errorText={changeEmailError ?? undefined}
        />
        <AppButton
          label={changingEmail ? 'Updating email...' : 'Send code to new email'}
          loading={changingEmail}
          onPress={() => void handleChangeEmail()}
        />
      </AppBottomSheet>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  content: {
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  main: {
    alignItems: 'center',
    gap: Spacing.xl,
    marginVertical: 'auto',
  },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    alignItems: 'center',
    gap: Spacing.sm,
    maxWidth: 340,
  },
  centered: {
    textAlign: 'center',
  },
  emailPill: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1,
    maxWidth: '100%',
  },
  errorBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.default,
    borderWidth: 1,
  },
  actionsBlock: {
    width: '100%',
    gap: Spacing.lg,
  },
  resendRow: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
});
