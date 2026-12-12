import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius } from '@/theme/tokens';

const BRAND_LOGO_IMAGE = require('@/assets/images/adaptive-icon.png');

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { box: 36, radius: Radius.sm },
  md: { box: 42, radius: Radius.sm },
  lg: { box: 80, radius: Radius.xl },
} as const;

export function BrandLogo({ size = 'md' }: BrandLogoProps) {
  const theme = useAppTheme();
  const dims = SIZE_MAP[size];

  return (
    <View
      style={[
        styles.container,
        {
          width: dims.box,
          height: dims.box,
          borderRadius: dims.radius,
          borderColor: theme.border,
          borderWidth: size === 'lg' ? 1 : 0,
        },
      ]}
    >
      <Image
        source={BRAND_LOGO_IMAGE}
        style={{ width: dims.box, height: dims.box }}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
