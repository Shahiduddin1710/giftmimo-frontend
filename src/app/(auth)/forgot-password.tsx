import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export default function ForgotPasswordScreen() {
  const theme = useAppTheme();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async ({ email }: { email: string }) => {
    if (submitting) return;
    setServerError(null);
    setSubmitting(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const res = await authApi.forgotPassword(normalizedEmail);
      router.push({
        pathname: '/(auth)/password-reset-sent',
        params: {
          email: normalizedEmail,
          configured: res.data.emailConfigured ? '1' : '0',
        },
      });
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to send reset link. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScreen header={<ScreenHeader />}>
      <View style={styles.main}>
        <View style={[styles.iconBox, { backgroundColor: theme.softLavender }]}>
          <MaterialIcons name="lock-reset" size={28} color={theme.primaryAccent} />
        </View>

        <View style={styles.copy}>
          <AppText variant="headlineLg">Forgot your password?</AppText>
          <AppText variant="bodyLg" color={theme.onSurfaceVariant}>
            Enter the email address linked to your account and we’ll send you a code to reset your password.
          </AppText>
        </View>

        {serverError ? (
          <AppText variant="bodyMd" color={theme.error}>
            {serverError}
          </AppText>
        ) : null}

        <View style={styles.form}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Email address"
                placeholder="priya.sharma@gmail.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.email?.message}
              />
            )}
          />

          <AppButton
            label={submitting ? 'Sending...' : 'Send reset link'}
            loading={submitting}
            onPress={handleSubmit(onSubmit)}
          />
        </View>

        <AppButton
          label="Already have a reset code?"
          variant="ghost"
          onPress={() => router.push('/(auth)/reset-password')}
        />
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  main: {
    paddingTop: Spacing.xl,
    gap: Spacing.xl,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: Spacing.sm,
  },
  form: {
    gap: Spacing.lg,
  },
});
