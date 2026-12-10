import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput, PasswordInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

const resetSchema = z
  .object({
    token: z.string().trim().min(10, 'Enter the reset code from your email.'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPasswordScreen() {
  const theme = useAppTheme();
  const { token: initialToken } = useLocalSearchParams<{ token?: string }>();
  const showToast = useToastStore((s) => s.showToast);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const pwRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { token: initialToken || '', newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetValues) => {
    if (submitting) return;
    setServerError(null);
    setSubmitting(true);
    try {
      await authApi.resetPassword({
        token: values.token.trim(),
        newPassword: values.newPassword,
      });
      showToast('Password updated. Please log in with your new password.', 'success');
      router.replace('/(auth)/login');
    } catch (err) {
      setServerError(
        err instanceof ApiClientError ? err.message : 'Unable to reset password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScreen header={<ScreenHeader title="Reset password" />}>
      <View style={styles.main}>
        <AppText variant="bodyLg" color={theme.onSurfaceVariant}>
          Paste the reset code sent to your email and choose a new password.
        </AppText>

        {serverError ? (
          <AppText variant="bodyMd" color={theme.error}>
            {serverError}
          </AppText>
        ) : null}

        <Controller
          control={control}
          name="token"
          render={({ field: { onChange, onBlur, value } }) => (
            <AppInput
              label="Reset code"
              placeholder="Paste reset code"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => pwRef.current?.focus()}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              errorText={errors.token?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="newPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <PasswordInput
              ref={pwRef}
              label="New password"
              placeholder="At least 8 characters"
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
              returnKeyType="done"
              onSubmitEditing={() => void handleSubmit(onSubmit)()}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              errorText={errors.confirmPassword?.message}
            />
          )}
        />

        <AppButton
          label={submitting ? 'Updating...' : 'Update password'}
          loading={submitting}
          onPress={handleSubmit(onSubmit)}
        />
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  main: {
    gap: Spacing.lg,
  },
});
