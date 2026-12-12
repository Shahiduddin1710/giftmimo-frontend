import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { PasswordInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { OtpVerificationView } from '@/components/ui/OtpVerificationView';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const passwordSchema = z
  .object({
    newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

export default function ResetPasswordScreen() {
  const theme = useAppTheme();
  const showToast = useToastStore((s) => s.showToast);
  const {
    email: rawEmail,
    retryAfter: rawRetryAfter,
    configured: rawConfigured,
  } = useLocalSearchParams<{
    email?: string;
    retryAfter?: string;
    configured?: string;
  }>();

  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  const initialCooldown = Math.max(0, Number(rawRetryAfter) || 0);

  const [step, setStep] = useState<'otp' | 'password'>('otp');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | null>(
    rawConfigured === '0'
      ? 'Email delivery is not configured on this server yet.'
      : null
  );
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState(
    () => Date.now() + initialCooldown * 1000
  );
  const [secondsLeft, setSecondsLeft] = useState(initialCooldown);

  const [resetToken, setResetToken] = useState<string | null>(null);
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const syncTimer = () => {
      setSecondsLeft(
        Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000))
      );
    };
    syncTimer();
    const interval = setInterval(syncTimer, 1000);
    return () => clearInterval(interval);
  }, [resendAvailableAt]);

  const {
    control,
    handleSubmit,
    reset: resetPasswordForm,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const handleVerifyOtp = async () => {
    if (!email || otp.length !== 6 || verifyingOtp) return;

    setOtpError(null);
    setOtpSuccess(null);
    setVerifyingOtp(true);
    try {
      const res = await authApi.verifyResetOtp({ email, otp });
      setResetToken(res.data.resetToken);
      setPasswordError(null);
      resetPasswordForm({ newPassword: '', confirmPassword: '' });
      setStep('password');
      showToast('Code verified. Choose a new password.', 'success');
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Could not verify code. Please check and try again.';
      setOtpError(msg);
      if (
        err instanceof ApiClientError &&
        (err.code === 'OTP_MAX_ATTEMPTS' ||
          err.code === 'OTP_EXPIRED' ||
          err.code === 'OTP_INVALID_OR_EXPIRED')
      ) {
        setOtp('');
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email || secondsLeft > 0 || resendingOtp) return;

    setOtpError(null);
    setOtpSuccess(null);
    setResendingOtp(true);
    try {
      const res = await authApi.forgotPassword(email);
      const nextCooldown = res.data.retryAfterSeconds ?? 60;
      setResendAvailableAt(Date.now() + nextCooldown * 1000);

      if (!res.data.emailConfigured) {
        setOtpError('Email delivery is not configured on this server yet.');
      } else {
        setOtp('');
        setOtpSuccess('A fresh 6-digit verification code has been sent.');
      }
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'OTP_COOLDOWN') {
        const details =
          err.details && !Array.isArray(err.details) ? err.details : {};
        const retry =
          typeof details.retryAfterSeconds === 'number'
            ? details.retryAfterSeconds
            : 60;
        setResendAvailableAt(Date.now() + retry * 1000);
      }
      setOtpError(
        err instanceof ApiClientError ? err.message : 'Unable to resend code.'
      );
    } finally {
      setResendingOtp(false);
    }
  };

  const handleUpdatePassword = async (values: PasswordValues) => {
    if (submittingPassword || !resetToken) return;
    setPasswordError(null);
    setSubmittingPassword(true);
    try {
      await authApi.resetPassword({
        resetToken,
        newPassword: values.newPassword,
      });
      setResetToken(null);
      showToast('Password updated. Please log in with your new password.', 'success');
      router.replace('/(auth)/login');
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'INVALID_RESET_TOKEN') {
        setResetToken(null);
        setOtp('');
        setOtpSuccess(null);
        setOtpError(err.message);
        setStep('otp');
        return;
      }
      setPasswordError(
        err instanceof ApiClientError ? err.message : 'Unable to update password.'
      );
    } finally {
      setSubmittingPassword(false);
    }
  };

  if (!email) {
    return (
      <KeyboardAwareScreen
        header={<ScreenHeader title="Reset password" />}
        contentContainerStyle={styles.content}
      >
        <View style={styles.emptyWrap}>
          <AppText variant="titleMd" style={{ textAlign: 'center' }}>
            Email address required
          </AppText>
          <AppText
            variant="bodyMd"
            color={theme.onSurfaceVariant}
            style={{ textAlign: 'center' }}
          >
            Enter your email address first to receive a 6-digit password reset code.
          </AppText>
          <AppButton
            label="Go to Forgot Password"
            onPress={() => router.replace('/(auth)/forgot-password')}
          />
        </View>
      </KeyboardAwareScreen>
    );
  }

  return (
    <KeyboardAwareScreen
      header={
        <ScreenHeader
          title={step === 'otp' ? 'Verify reset code' : 'Set new password'}
        />
      }
      contentContainerStyle={styles.content}
    >
      {step === 'otp' ? (
        <OtpVerificationView
          icon="lock-reset"
          title="Enter reset code"
          subtitle="Enter the 6-digit verification code sent to your email address."
          email={email}
          otp={otp}
          onChangeOtp={(next) => {
            setOtp(next);
            if (otpError) setOtpError(null);
            if (otpSuccess) setOtpSuccess(null);
          }}
          errorMessage={otpError}
          successMessage={otpSuccess}
          verifying={verifyingOtp}
          resending={resendingOtp}
          secondsLeft={secondsLeft}
          verifyLabel="Verify code"
          verifyingLabel="Verifying..."
          onVerify={() => void handleVerifyOtp()}
          onResend={() => void handleResendOtp()}
          footerSlot={
            <>
              <AppButton
                label="Change email"
                variant="ghost"
                fullWidth={false}
                disabled={verifyingOtp || resendingOtp}
                onPress={() => router.back()}
              />
              <AppButton
                label="Back to login"
                variant="ghost"
                fullWidth={false}
                disabled={verifyingOtp}
                onPress={() => router.replace('/(auth)/login')}
              />
            </>
          }
        />
      ) : (
        <View style={styles.passwordStep}>
          <View
            style={[
              styles.verifiedPill,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <MaterialIcons name="verified-user" size={18} color={theme.success} />
            <AppText variant="labelMd" color={theme.onSurface} style={{ flex: 1 }}>
              Verified for {email}
            </AppText>
          </View>

          <View style={styles.copyBlock}>
            <AppText variant="headlineLg">Create a new password</AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Choose a strong password of at least 8 characters. All existing sessions will be signed out once updated.
            </AppText>
          </View>

          {passwordError ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.errorBanner,
                { backgroundColor: theme.surface, borderColor: theme.error },
              ]}
            >
              <MaterialIcons name="error-outline" size={20} color={theme.error} />
              <AppText variant="bodyMd" color={theme.error} style={{ flex: 1 }}>
                {passwordError}
              </AppText>
            </View>
          ) : null}

          <Controller
            control={control}
            name="newPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordInput
                label="New password"
                placeholder="At least 8 characters"
                autoComplete="password-new"
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.newPassword?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordInput
                ref={confirmRef}
                label="Confirm new password"
                placeholder="Re-enter new password"
                autoComplete="password-new"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(handleUpdatePassword)()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.confirmPassword?.message}
              />
            )}
          />

          <AppButton
            label={submittingPassword ? 'Updating password...' : 'Update password'}
            loading={submittingPassword}
            onPress={handleSubmit(handleUpdatePassword)}
          />
        </View>
      )}
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  emptyWrap: {
    marginVertical: 'auto',
    gap: Spacing.md,
    alignItems: 'center',
  },
  passwordStep: {
    paddingTop: Spacing.md,
    gap: Spacing.lg,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.default,
    borderWidth: 1,
  },
  copyBlock: {
    gap: Spacing.xs,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.default,
    borderWidth: 1,
  },
});
