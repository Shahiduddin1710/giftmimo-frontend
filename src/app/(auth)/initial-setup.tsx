import React, { useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { KeyboardAwareScreen } from '@/components/layout/KeyboardAwareScreen';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { FilterChip } from '@/components/ui/FilterChip';
import { ApiClientError } from '@/services/apiClient';
import { familyApi, LocalImageAsset, usersApi } from '@/services/giftmimoApi';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { FamilyProfileType } from '@/types/api';
import { Spacing } from '@/theme/tokens';

const PROFILE_TYPES: { label: string; value: FamilyProfileType }[] = [
  { label: 'Myself', value: 'MYSELF' },
  { label: 'Child', value: 'CHILD' },
  { label: 'Family', value: 'FAMILY' },
  { label: 'Other', value: 'OTHER' },
];

export default function InitialSetupScreen() {
  const theme = useAppTheme();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const showToast = useToastStore((s) => s.showToast);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [profileName, setProfileName] = useState('');
  const [profileType, setProfileType] = useState<FamilyProfileType>('CHILD');
  const [avatarAsset, setAvatarAsset] = useState<LocalImageAsset | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const profileInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const pickAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast('Gallery permission is needed to pick a profile photo.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setAvatarAsset({
        uri: asset.uri,
        name: asset.fileName || 'avatar.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  const finishSetup = async (skip: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      if (!skip && avatarAsset) {
        await usersApi.uploadAvatar(avatarAsset);
      }

      const trimmedFullName = fullName.trim();
      const updatedRes = await usersApi.updateMe({
        ...( !skip && trimmedFullName ? { fullName: trimmedFullName } : {} ),
        onboardingCompleted: true,
      });

      if (!skip && profileName.trim()) {
        await familyApi
          .create({ name: profileName.trim(), type: profileType })
          .catch(() => {});
      }

      setUser(updatedRes.data.user);
      router.replace('/(tabs)/home');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not save setup.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAwareScreen
      header={
        <View style={styles.header}>
          <AppButton
            label="Skip for now"
            variant="ghost"
            fullWidth={false}
            disabled={submitting}
            onPress={() => finishSetup(true)}
          />
        </View>
      }
    >
      <View style={styles.main}>
        <View style={styles.copy}>
          <AppText variant="headlineLg">Let’s make it yours.</AppText>
          <AppText variant="bodyLg" color={theme.onSurfaceVariant}>
            Add your name and optionally create a first profile for your child or family.
          </AppText>
        </View>

        <View style={styles.avatarBlock}>
          <Avatar
            name={fullName || user?.fullName}
            imageUrl={avatarAsset?.uri || user?.avatarUrl}
            size={96}
            editable
            onPress={pickAvatar}
          />
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            Optional profile photo
          </AppText>
        </View>

        <AppInput
          label="Your full name"
          placeholder="e.g. Priya Sharma"
          value={fullName}
          onChangeText={setFullName}
          returnKeyType="next"
          onSubmitEditing={() => profileInputRef.current?.focus()}
        />

        <AppInput
          ref={profileInputRef}
          label="Family or child profile (optional)"
          placeholder="e.g. Aarav, Anaya, or Family"
          value={profileName}
          onChangeText={setProfileName}
          returnKeyType="done"
        />

        <View style={styles.chipsSection}>
          <AppText variant="labelMd" color={theme.onSurface}>
            Profile type
          </AppText>
          <View style={styles.chipsWrap}>
            {PROFILE_TYPES.map((item) => (
              <FilterChip
                key={item.value}
                label={item.label}
                selected={profileType === item.value}
                onPress={() => setProfileType(item.value)}
              />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <AppButton
            label={submitting ? 'Saving...' : 'Continue'}
            loading={submitting}
            onPress={() => finishSetup(false)}
          />
          <AppButton
            label="Skip for now"
            variant="ghost"
            disabled={submitting}
            onPress={() => finishSetup(true)}
          />
        </View>
      </View>
    </KeyboardAwareScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.xs,
  },
  main: {
    gap: Spacing.xl,
  },
  copy: {
    gap: Spacing.xs,
  },
  avatarBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  chipsSection: {
    gap: Spacing.sm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actions: {
    gap: Spacing.sm,
    paddingTop: Spacing.xs,
  },
});
