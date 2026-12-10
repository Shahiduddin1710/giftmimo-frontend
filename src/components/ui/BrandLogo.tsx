import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius } from '@/theme/tokens';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: { box: 36, icon: 22, radius: Radius.sm },
  md: { box: 42, icon: 24, radius: Radius.sm },
  lg: { box: 80, icon: 42, radius: Radius.xl },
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
          backgroundColor: theme.softLavender,
          borderColor: theme.border,
          borderWidth: size === 'lg' ? 1 : 0,
        },
      ]}
    >
      <Svg width={dims.icon} height={dims.icon} viewBox="0 0 42 42" fill="none">
        <Rect
          x={7}
          y={18}
          width={28}
          height={17}
          rx={3}
          stroke={theme.primaryAccent}
          strokeWidth={2.5}
        />
        <Rect
          x={5}
          y={13}
          width={32}
          height={5}
          rx={2}
          stroke={theme.primaryAccent}
          strokeWidth={2.5}
        />
        <Path
          d="M21 13V35"
          stroke={theme.primary}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <Path
          d="M21 13C21 13 15.5 12.5 14 9.5C12.8 7.2 15.2 5 17.5 6.2C19.5 7.2 21 10.5 21 13Z"
          stroke={theme.primary}
          strokeWidth={2.3}
          strokeLinejoin="round"
        />
        <Path
          d="M21 13C21 13 26.5 12.5 28 9.5C29.2 7.2 26.8 5 24.5 6.2C22.5 7.2 21 10.5 21 13Z"
          stroke={theme.primary}
          strokeWidth={2.3}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
