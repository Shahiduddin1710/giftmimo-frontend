import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { OtpInputGrid } from '@/components/ui/OtpInputGrid';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

function formatCooldown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface OtpVerificationViewProps {
  icon?: keyof typeof MaterialIcons.glyphMap;
  title: string;
  subtitle: string;
  email?: string;
  otp: string;
  onChangeOtp: (nextOtp: string) => void;
  errorMessage?: string | null;
  successMessage?: string | null;
  verifying?: boolean;
  resending?: boolean;
  secondsLeft: number;
  verifyLabel?: string;
  verifyingLabel?: string;
  onVerify: () => void;
  onResend: () => void;
  footerSlot?: React.ReactNode;
}

export function OtpVerificationView({
  icon = 'mark-email-unread',
  title,
  subtitle,
  email,
  otp,
  onChangeOtp,
  errorMessage,
  successMessage,
  verifying = false,
  resending = false,
  secondsLeft,
  verifyLabel = 'Verify code',
  verifyingLabel = 'Verifying...',
  onVerify,
  onResend,
  footerSlot,
}: OtpVerificationViewProps) {
  const theme = useAppTheme();

  return (
    <>
      <View style={styles.main}>
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.softLavender, borderColor: theme.border },
          ]}
        >
          <MaterialIcons name={icon} size={38} color={theme.primaryAccent} />
        </View>

        <View style={styles.headerCopy}>
          <AppText variant="headlineLg" style={styles.centered}>
            {title}
          </AppText>
          <AppText
            variant="bodyLg"
            color={theme.onSurfaceVariant}
            style={styles.centered}
          >
            {subtitle}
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
              styles.banner,
              { backgroundColor: theme.surface, borderColor: theme.error },
            ]}
          >
            <MaterialIcons name="error-outline" size={20} color={theme.error} />
            <AppText variant="bodyMd" color={theme.error} style={{ flex: 1 }}>
              {errorMessage}
            </AppText>
          </View>
        ) : null}

        {successMessage ? (
          <View
            accessibilityRole="status"
            style={[
              styles.banner,
              { backgroundColor: theme.surface, borderColor: theme.success },
            ]}
          >
            <MaterialIcons name="check-circle-outline" size={20} color={theme.success} />
            <AppText variant="bodyMd" color={theme.success} style={{ flex: 1 }}>
              {successMessage}
            </AppText>
          </View>
        ) : null}

        <OtpInputGrid
          value={otp}
          onChange={onChangeOtp}
          hasError={Boolean(errorMessage)}
          disabled={verifying}
        />

        <View style={styles.actionsBlock}>
          <AppButton
            label={verifying ? verifyingLabel : verifyLabel}
            loading={verifying}
            disabled={otp.length !== 6 || verifying}
            onPress={onVerify}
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
                disabled={resending || verifying}
                onPress={onResend}
                style={({ pressed }) => ({
                  paddingVertical: Spacing.xs,
                  opacity: pressed || resending || verifying ? 0.6 : 1,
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

      {footerSlot ? <View style={styles.footer}>{footerSlot}</View> : null}
    </>
  );
}

const styles = StyleSheet.create({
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
  banner: {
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
