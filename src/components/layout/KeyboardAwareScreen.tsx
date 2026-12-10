import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme/ThemeContext';
import { Spacing } from '@/theme/tokens';

interface KeyboardAwareScreenProps {
  children: React.ReactNode;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  includeTopInset?: boolean;
  includeBottomInset?: boolean;
}

export function KeyboardAwareScreen({
  children,
  header,
  footer,
  contentContainerStyle,
  includeTopInset = true,
  includeBottomInset = true,
}: KeyboardAwareScreenProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView
      style={{
        flex: 1,
        backgroundColor: theme.background,
        paddingTop: includeTopInset ? insets.top : 0,
      }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          {
            flexGrow: 1,
            paddingHorizontal: Spacing.pageMargin,
            paddingTop: Spacing.lg,
            paddingBottom: includeBottomInset
              ? Math.max(insets.bottom, Spacing.lg) + Spacing.lg
              : Spacing.xl,
          },
          contentContainerStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  );
}
