import React, { useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, CameraType, FlashMode, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton, IconButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { LocalImageAsset } from '@/services/giftmimoApi';
import { useGiftDraftStore } from '@/store/giftDraftStore';
import { useToastStore } from '@/store/toastStore';
import { useAppTheme } from '@/theme/ThemeContext';
import { BrandColors, Radius, Spacing } from '@/theme/tokens';

export default function CaptureGiftScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mode?: string;
    returnTo?: string;
    familyProfileId?: string;
  }>();
  const setSelectedImage = useGiftDraftStore((s) => s.setSelectedImage);
  const showToast = useToastStore((s) => s.showToast);

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [capturing, setCapturing] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<LocalImageAsset | null>(null);

  const finishWithAsset = (asset: LocalImageAsset) => {
    setSelectedImage(asset);
    if (params.mode === 'replace' && params.returnTo) {
      router.back();
    } else {
      router.replace(
        params.familyProfileId
          ? { pathname: '/gift/add', params: { familyProfileId: params.familyProfileId } }
          : '/gift/add'
      );
    }
  };

  const handleCapturePhoto = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (photo?.uri) {
        setPreviewAsset({
          uri: photo.uri,
          name: `gift_${Date.now()}.jpg`,
          type: 'image/jpeg',
        });
      }
    } catch {
      showToast('Could not capture photo. Please try again.', 'error');
    } finally {
      setCapturing(false);
    }
  };

  const handlePickFromGallery = async () => {
    const mediaPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!mediaPerm.granted) {
      showToast('Gallery permission is needed to choose a photo.', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.9,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPreviewAsset({
        uri: asset.uri,
        name: asset.fileName || `gift_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  // Preview state after capture or gallery pick
  if (previewAsset) {
    return (
      <View style={[styles.darkContainer, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, Spacing.lg) }]}>
        <View style={styles.topBar}>
          <IconButton
            icon="close"
            accessibilityLabel="Cancel photo"
            onPress={() => router.back()}
          />
          <AppText variant="labelLg" color={BrandColors.onMedia}>
            Preview photo
          </AppText>
          <View style={{ width: 48 }} />
        </View>

        <View style={styles.previewFrame}>
          <Image
            source={{ uri: previewAsset.uri }}
            style={styles.previewImg}
            contentFit="contain"
          />
        </View>

        <View style={styles.previewActions}>
          <AppButton
            label="Retake"
            variant="secondary"
            icon="refresh"
            fullWidth={false}
            style={styles.flexBtn}
            onPress={() => setPreviewAsset(null)}
          />
          <AppButton
            label="Use photo"
            icon="check"
            fullWidth={false}
            style={styles.flexBtn}
            onPress={() => finishWithAsset(previewAsset)}
          />
        </View>
      </View>
    );
  }

  // Camera permission denied or not granted yet
  if (!permission || !permission.granted) {
    return (
      <View
        style={[
          styles.permissionScreen,
          {
            backgroundColor: theme.background,
            paddingTop: insets.top,
            paddingBottom: Math.max(insets.bottom, Spacing.lg),
          },
        ]}
      >
        <View style={styles.topBar}>
          <IconButton
            icon="close"
            accessibilityLabel="Close camera"
            onPress={() => router.back()}
          />
        </View>

        <View style={styles.permissionCenter}>
          <View style={[styles.permIcon, { backgroundColor: theme.softLavender }]}>
            <MaterialIcons name="photo-camera" size={38} color={theme.primaryAccent} />
          </View>
          <AppText variant="titleLg" style={styles.centered}>
            Snap your gift photo
          </AppText>
          <AppText
            variant="bodyMd"
            color={theme.onSurfaceVariant}
            style={styles.centered}
          >
            Allow camera access to capture a gift right away, or choose an existing photo from your gallery.
          </AppText>

          <View style={styles.permActions}>
            {permission?.canAskAgain !== false ? (
              <AppButton label="Allow camera access" onPress={requestPermission} />
            ) : (
              <AppButton
                label="Open app settings"
                onPress={() => void Linking.openSettings()}
              />
            )}
            <AppButton
              label="Choose from gallery"
              variant="secondary"
              icon="photo-library"
              onPress={handlePickFromGallery}
            />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.darkContainer, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, Spacing.lg) }]}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing={facing}
        flash={flash}
      />

      {/* Top Controls */}
      <View style={styles.topBar}>
        <IconButton
          icon="close"
          accessibilityLabel="Close camera"
          onPress={() => router.back()}
        />
        <IconButton
          icon={flash === 'on' ? 'flash-on' : 'flash-off'}
          accessibilityLabel="Toggle flash"
          onPress={() => setFlash((f) => (f === 'on' ? 'off' : 'on'))}
        />
      </View>

      {/* Bottom Camera Controls */}
      <View style={styles.cameraFooter}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose from gallery"
          onPress={handlePickFromGallery}
          style={styles.sideControl}
        >
          <MaterialIcons name="photo-library" size={26} color={BrandColors.onMedia} />
          <AppText variant="labelSm" color={BrandColors.onMedia}>
            Gallery
          </AppText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          disabled={capturing}
          onPress={handleCapturePhoto}
          style={({ pressed }) => [
            styles.shutterOuter,
            { opacity: pressed || capturing ? 0.7 : 1 },
          ]}
        >
          <View style={[styles.shutterInner, { backgroundColor: BrandColors.onMedia }]} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Switch camera"
          onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
          style={styles.sideControl}
        >
          <MaterialIcons name="flip-camera-android" size={26} color={BrandColors.onMedia} />
          <AppText variant="labelSm" color={BrandColors.onMedia}>
            Flip
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  darkContainer: {
    flex: 1,
    backgroundColor: BrandColors.cameraBackground,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.sm,
    zIndex: 10,
  },
  cameraFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
    zIndex: 10,
  },
  sideControl: {
    width: 64,
    alignItems: 'center',
    gap: 4,
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: Radius.full,
    borderWidth: 4,
    borderColor: BrandColors.onMedia,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
  },
  previewFrame: {
    flex: 1,
    padding: Spacing.pageMargin,
  },
  previewImg: {
    flex: 1,
    borderRadius: Radius.md,
  },
  previewActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.pageMargin,
  },
  flexBtn: {
    flex: 1,
  },
  permissionScreen: {
    flex: 1,
  },
  permissionCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  permIcon: {
    width: 80,
    height: 80,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  permActions: {
    width: '100%',
    gap: Spacing.md,
    paddingTop: Spacing.sm,
  },
});
