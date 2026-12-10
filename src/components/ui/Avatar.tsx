import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius } from '@/theme/tokens';
import { AppText } from './AppText';

interface AvatarProps {
  name?: string;
  imageUrl?: string | null;
  size?: number;
  editable?: boolean;
  onPress?: () => void;
}

export function Avatar({
  name,
  imageUrl,
  size = 48,
  editable = false,
  onPress,
}: AvatarProps) {
  const theme = useAppTheme();
  const initial = (name?.trim()[0] || 'G').toUpperCase();

  const content = (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: Radius.full,
          backgroundColor: theme.softLavender,
          borderColor: editable ? theme.surface : theme.border,
          borderWidth: editable ? 2 : 1,
        },
      ]}
    >
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={{ width: size, height: size, borderRadius: Radius.full }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
        />
      ) : (
        <AppText
          variant={size >= 72 ? 'headlineMd' : 'labelLg'}
          color={theme.primaryAccent}
        >
          {initial}
        </AppText>
      )}

      {editable ? (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: theme.primary,
              borderColor: theme.background,
            },
          ]}
        >
          <MaterialIcons name="photo-camera" size={16} color={theme.onPrimary} />
        </View>
      ) : null}
    </View>
  );

  if (!onPress) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={editable ? 'Change profile photo' : 'Open profile'}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
