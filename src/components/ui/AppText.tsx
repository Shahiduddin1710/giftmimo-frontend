import React from 'react';
import { Text, TextProps } from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { Typography } from '@/theme/tokens';

export type TextVariant = keyof typeof Typography;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  tabularNums?: boolean;
}

export function AppText({
  variant = 'bodyMd',
  color,
  tabularNums = false,
  style,
  children,
  ...rest
}: AppTextProps) {
  const theme = useAppTheme();

  return (
    <Text
      style={[
        Typography[variant],
        { color: color ?? theme.onBackground },
        tabularNums ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
