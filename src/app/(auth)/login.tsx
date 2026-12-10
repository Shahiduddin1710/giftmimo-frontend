import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppInput, PasswordInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { GoogleAuthButton } from '@/components/ui/GoogleAuthButton';
import { useGoogleAuth } from '@/features/auth/useGoogleAuth';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const theme = useAppTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const startPendingVerification = useAuthStore((s) => s.startPendingVerification);
  const showToast = useToastStore((s) => s.showToast);
  const { loading: googleLoading, startGoogleSignIn } = useGoogleAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (submitting) return;
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await authApi.login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      await setSession(res.data.user, res.data.tokens);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'EMAIL_NOT_VERIFIED') {
        const details =
          err.details && !Array.isArray(err.details) ? err.details : {};
        const pendingEmail =
          typeof details.email === 'string'
            ? details.email
            : values.email.trim().toLowerCase();
        const verificationToken =
          typeof details.verificationToken === 'string' ? details.verificationToken : '';
        const retryAfter =
          typeof details.retryAfterSeconds === 'number' ? details.retryAfterSeconds : 0;

        await startPendingVerification({
          email: pendingEmail,
          verificationToken,
          retryAfterSeconds: retryAfter,
        });
        showToast('Please verify your email address to continue.', 'info');
        router.replace('/(auth)/email-verification');
        return;
      }

      setServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to log in right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScreen
      header={
        <View style={styles.header}>
          <IconButton
            icon="arrow-back"
            accessibilityLabel="Back to welcome"
            onPress={() => router.back()}
          />
          <BrandLogo size="sm" />
          <View style={styles.headerSpacer} />
        </View>
      }
      contentContainerStyle={styles.content}
    >
      <View style={styles.main}>
        <View style={styles.titleBlock}>
          <AppText variant="headlineLg">Welcome back.</AppText>
          <AppText variant="bodyLg" color={theme.onSurfaceVariant}>
            Your memories are waiting for you.
          </AppText>
        </View>

        {serverError ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorBanner,
              { backgroundColor: theme.surface, borderColor: theme.error },
            ]}
          >
            <MaterialIcons name="error-outline" size={20} color={theme.error} />
            <AppText variant="bodyMd" color={theme.error} style={{ flex: 1 }}>
              {serverError}
            </AppText>
          </View>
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
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.email?.message}
              />
            )}
          />

          <View style={styles.passwordGroup}>
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <PasswordInput
                  ref={passwordRef}
                  label="Password"
                  placeholder="Enter your password"
                  autoComplete="password"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSubmit(onSubmit)()}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  errorText={errors.password?.message}
                />
              )}
            />
            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotLink}
            >
              <AppText variant="labelMd" color={theme.primaryAccent}>
                Forgot password?
              </AppText>
            </Pressable>
          </View>

          <AppButton
            label={submitting ? 'Logging in...' : 'Log in'}
            loading={submitting}
            onPress={handleSubmit(onSubmit)}
          />
        </View>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            or continue with
          </AppText>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        </View>

        <GoogleAuthButton loading={googleLoading} onPress={startGoogleSignIn} />
      </View>

      <View style={styles.footer}>
        <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
          Don’t have an account?{' '}
          <AppText
            variant="labelMd"
            color={theme.primaryAccent}
            onPress={() => router.replace('/(auth)/signup')}
          >
            Sign up
          </AppText>
          .
        </AppText>
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  headerSpacer: {
    width: 48,
  },
  content: {
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  main: {
    gap: Spacing.xl,
    marginVertical: 'auto',
  },
  titleBlock: {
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
  form: {
    gap: Spacing.lg,
  },
  passwordGroup: {
    gap: Spacing.xs,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: Spacing.xs,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
});
