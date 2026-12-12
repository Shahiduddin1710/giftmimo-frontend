import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StaggerEntrance } from '@/components/ui/StaggerEntrance';
import { useInvalidateGiftData } from '@/features/gifts/useGiftQueries';
import { ApiClientError } from '@/services/apiClient';
import { LocalImageAsset, usersApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

export default function EditProfileScreen() {
  const theme = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const invalidateAll = useInvalidateGiftData();
  const showToast = useToastStore((s) => s.showToast);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [newAvatar, setNewAvatar] = useState<LocalImageAsset | null>(null);
  const [removeExistingAvatar, setRemoveExistingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Gallery permission is needed to update your photo.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      setNewAvatar({
        uri: a.uri,
        name: a.fileName || 'avatar.jpg',
        type: a.mimeType || 'image/jpeg',
      });
      setRemoveExistingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    if (!fullName.trim()) {
      showToast('Please enter your name.', 'error');
      return;
    }
    setSaving(true);
    try {
      let latestUser = user;
      if (newAvatar) {
        const avRes = await usersApi.uploadAvatar(newAvatar);
        latestUser = avRes.data.user;
      } else if (removeExistingAvatar && user?.avatarUrl) {
        const delRes = await usersApi.removeAvatar();
        latestUser = delRes.data.user;
      }

      const meRes = await usersApi.updateMe({ fullName: fullName.trim() });
      latestUser = meRes.data.user;

      if (latestUser) {
        setUser(latestUser);
      }
      invalidateAll();
      showToast('Profile updated.', 'success');
      router.back();
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not update profile.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const displayAvatarUri = removeExistingAvatar
    ? null
    : newAvatar?.uri || user?.avatarUrl;

  return (
    <KeyboardAwareScreen
      header={
        <StaggerEntrance index={0}>
          <ScreenHeader title="Edit profile" bordered />
        </StaggerEntrance>
      }
    >
      <StaggerEntrance index={1} style={styles.main}>
        <View style={styles.avatarBlock}>
          <Avatar
            name={fullName || user?.fullName}
            imageUrl={displayAvatarUri}
            size={96}
            editable
            onPress={pickAvatar}
          />
          <View style={styles.avatarActions}>
            <AppButton
              label="Change photo"
              variant="ghost"
              fullWidth={false}
              onPress={pickAvatar}
            />
            {displayAvatarUri ? (
              <AppButton
                label="Remove"
                variant="ghost"
                fullWidth={false}
                onPress={() => {
                  setNewAvatar(null);
                  setRemoveExistingAvatar(true);
                }}
              />
            ) : null}
          </View>
        </View>

        <AppInput
          label="Full name"
          placeholder="Your full name"
          value={fullName}
          onChangeText={setFullName}
        />

        <View style={styles.emailBlock}>
          <AppText variant="labelMd" color={theme.onSurface}>
            Email address
          </AppText>
          <AppText variant="bodyLg" color={theme.onSurfaceVariant}>
            {user?.email}
          </AppText>
        </View>

        <AppButton
          label={saving ? 'Saving...' : 'Save changes'}
          loading={saving}
          onPress={handleSave}
        />
      </StaggerEntrance>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  main: {
    gap: Spacing.xl,
  },
  avatarBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatarActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  emailBlock: {
    gap: Spacing.xs,
  },
});
