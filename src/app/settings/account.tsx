import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { PasswordInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { ApiClientError } from '@/services/apiClient';
import { usersApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing } from '@/theme/tokens';

export default function AccountSettingsScreen() {
  const theme = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const clearLocalSession = useAuthStore((s) => s.clearLocalSession);
  const showToast = useToastStore((s) => s.showToast);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const newPwRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const handleChangePassword = async () => {
    if (changingPw) return;
    if (!currentPassword || newPassword.length < 8) {
      showToast('Enter your current password and a new password (8+ chars).', 'error');
      return;
    }
    setChangingPw(true);
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      showToast('Password updated. Please log in again.', 'success');
      await clearLocalSession();
      router.replace('/(auth)/login');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not update password.',
        'error'
      );
    } finally {
      setChangingPw(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await usersApi.deleteAccount();
      setDeleteDialogOpen(false);
      await clearLocalSession();
      showToast('Your account and saved gifts have been deleted.', 'info');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not delete account.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <KeyboardAwareScreen
      header={
        <StaggerEntrance index={0}>
          <ScreenHeader title="Account settings" bordered />
        </StaggerEntrance>
      }
    >
      <View style={styles.main}>
        {/* Verified Email Status */}
        <StaggerEntrance
          index={1}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.rowHeader}>
            <MaterialIcons name="verified" size={22} color={theme.success} />
            <View style={{ flex: 1 }}>
              <AppText variant="labelLg">Email verified</AppText>
              <AppText variant="labelSm" color={theme.onSurfaceVariant}>
                {user?.email}
              </AppText>
            </View>
          </View>
        </StaggerEntrance>

        {/* Change Password */}
        {user?.hasPassword ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <AppText variant="titleMd">Change password</AppText>
            <PasswordInput
              label="Current password"
              placeholder="Enter current password"
              returnKeyType="next"
              onSubmitEditing={() => newPwRef.current?.focus()}
              value={currentPassword}
              onChangeText={setCurrentPassword}
            />
            <PasswordInput
              ref={newPwRef}
              label="New password"
              placeholder="At least 8 characters"
              returnKeyType="done"
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <AppButton
              label={changingPw ? 'Updating...' : 'Update password'}
              loading={changingPw}
              onPress={handleChangePassword}
            />
          </View>
        ) : (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <AppText variant="titleMd">Signed in with Google</AppText>
            <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
              Your account uses Google Sign-In. Password and security settings are managed through your Google Account.
            </AppText>
          </View>
        )}

        {/* Danger Zone */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <AppText variant="titleMd" color={theme.error}>
            Delete account
          </AppText>
          <AppText variant="bodyMd" color={theme.onSurfaceVariant}>
            Permanently remove your GiftMimo account, all gift photographs, family profiles, occasions, and sender records. This action cannot be undone.
          </AppText>
          <AppButton
            label="Delete account"
            variant="danger"
            icon="delete-forever"
            onPress={() => setDeleteDialogOpen(true)}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={deleteDialogOpen}
        title="Permanently delete account?"
        message="All of your gift memories and photos will be erased permanently and cannot be recovered."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  main: {
    gap: Spacing.xl,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
});
