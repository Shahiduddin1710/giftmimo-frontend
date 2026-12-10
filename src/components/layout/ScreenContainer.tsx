import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { Edge, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeContext';

interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  backgroundColor?: string;
}

export function ScreenContainer({
  children,
  edges = ['top', 'bottom'],
  style,
  backgroundColor,
}: ScreenContainerProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const paddingStyle: ViewStyle = {
    paddingTop: edges.includes('top') ? insets.top : 0,
    paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
    paddingLeft: edges.includes('left') ? insets.left : 0,
    paddingRight: edges.includes('right') ? insets.right : 0,
  };

  return (
    <View
      style={[
        { flex: 1, backgroundColor: backgroundColor ?? theme.background },
        paddingStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function BottomSafeArea({ minPadding = 0 }: { minPadding?: number }) {
  const insets = useSafeAreaInsets();
  return <View style={{ height: Math.max(insets.bottom, minPadding) }} />;
}
