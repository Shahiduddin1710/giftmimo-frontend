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
import { openLegalDocument } from '@/config/legal';
import { useGoogleAuth } from '@/features/auth/useGoogleAuth';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

const signupSchema = z
  .object({
    fullName: z.string().trim().min(1, 'Please enter your full name.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    acceptedTerms: z.boolean().refine((val) => val === true, {
      message: 'Please accept the Terms & Conditions and Privacy Policy.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupScreen() {
  const theme = useAppTheme();
  const startPendingVerification = useAuthStore((s) => s.startPendingVerification);
  const showToast = useToastStore((s) => s.showToast);
  const { loading: googleLoading, startGoogleSignIn } = useGoogleAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptedTerms: false,
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    if (submitting) return;
    setServerError(null);
    setSubmitting(true);
    try {
      const res = await authApi.register({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      await startPendingVerification({
        email: res.data.email,
        verificationToken: res.data.verificationToken,
        retryAfterSeconds: res.data.retryAfterSeconds,
      });

      if (!res.data.emailVerificationSent) {
        showToast(
          'Account created, but we could not deliver the verification code. Tap Resend code to try again.',
          'error'
        );
      }
      router.replace('/(auth)/email-verification');
    } catch (err) {
      setServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Could not create your account. Please try again.'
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
          <AppText variant="headlineLg">Create your account.</AppText>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
            Start preserving your family’s gift memories.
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
            name="fullName"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                label="Full name"
                placeholder="Shaho"
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.fullName?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <AppInput
                ref={emailRef}
                label="Email address"
                placeholder="shaho@gmail.com"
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

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordInput
                ref={passwordRef}
                label="Password"
                placeholder="Create a password"
                helperText="At least 8 characters"
                autoComplete="password-new"
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.password?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <PasswordInput
                ref={confirmRef}
                label="Confirm password"
                placeholder="Re-enter your password"
                autoComplete="password-new"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit(onSubmit)()}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                errorText={errors.confirmPassword?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="acceptedTerms"
            render={({ field: { value, onChange } }) => (
              <View style={styles.termsWrap}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: value }}
                  onPress={() => onChange(!value)}
                  style={styles.termsRow}
                >
                  <View
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: value ? theme.primary : theme.surface,
                        borderColor: value ? theme.primary : theme.border,
                      },
                    ]}
                  >
                    {value ? (
                      <MaterialIcons name="check" size={14} color={theme.onPrimary} />
                    ) : null}
                  </View>
                  <AppText
                    variant="labelSm"
                    color={theme.onSurfaceVariant}
                    style={{ flex: 1 }}
                  >
                    I agree to the{' '}
                    <AppText
                      variant="labelSm"
                      color={theme.primaryAccent}
                      style={{ textDecorationLine: 'underline' }}
                      onPress={() => openLegalDocument('terms')}
                    >
                      Terms & Conditions
                    </AppText>{' '}
                    and{' '}
                    <AppText
                      variant="labelSm"
                      color={theme.primaryAccent}
                      style={{ textDecorationLine: 'underline' }}
                      onPress={() => openLegalDocument('privacy')}
                    >
                      Privacy Policy
                    </AppText>
                    .
                  </AppText>
                </Pressable>
                {errors.acceptedTerms ? (
                  <AppText variant="labelSm" color={theme.error}>
                    {errors.acceptedTerms.message}
                  </AppText>
                ) : null}
              </View>
            )}
          />

          <AppButton
            label={submitting ? 'Creating account...' : 'Create account'}
            loading={submitting}
            onPress={handleSubmit(onSubmit)}
          />
        </View>

        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            or
          </AppText>
          <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
        </View>

        <GoogleAuthButton loading={googleLoading} onPress={startGoogleSignIn} />
      </View>

      <View style={styles.footer}>
        <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
          Already have an account?{' '}
          <AppText
            variant="labelMd"
            color={theme.primaryAccent}
            onPress={() => router.replace('/(auth)/login')}
          >
            Log in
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
    gap: Spacing.lg,
  },
  main: {
    gap: Spacing.lg,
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
    gap: Spacing.md,
  },
  termsWrap: {
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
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
