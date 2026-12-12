import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppBottomSheet } from '@/components/ui/AppBottomSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { OtpVerificationView } from '@/components/ui/OtpVerificationView';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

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
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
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

  const handleVerify = async () => {
    const code = otp.trim();
    if (!email || code.length !== 6 || verifying) return;

    setErrorMessage(null);
    setSuccessMessage(null);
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
        (err.code === 'OTP_MAX_ATTEMPTS' ||
          err.code === 'OTP_EXPIRED' ||
          err.code === 'OTP_INVALID_OR_EXPIRED')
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
    setSuccessMessage(null);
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
        setSuccessMessage('A fresh 6-digit verification code has been sent.');
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'OTP_COOLDOWN') {
        const details =
          err.details && !Array.isArray(err.details) ? err.details : {};
        const retry =
          typeof details.retryAfterSeconds === 'number'
            ? details.retryAfterSeconds
            : 60;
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
        setSuccessMessage(`Verification code sent to ${res.data.email}.`);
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
      <OtpVerificationView
        icon="mark-email-unread"
        title="Verify your email"
        subtitle="Enter the 6-digit verification code sent to your email address."
        email={email}
        otp={otp}
        onChangeOtp={(next) => {
          setOtp(next);
          if (errorMessage) setErrorMessage(null);
          if (successMessage) setSuccessMessage(null);
        }}
        errorMessage={errorMessage}
        successMessage={successMessage}
        verifying={verifying}
        resending={resending}
        secondsLeft={secondsLeft}
        verifyLabel="Verify Email"
        verifyingLabel="Verifying..."
        onVerify={() => void handleVerify()}
        onResend={() => void handleResend()}
        footerSlot={
          <>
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
          </>
        }
      />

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
          placeholder="shaho@gmail.com"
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
});
