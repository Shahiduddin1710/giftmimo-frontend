import React, { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAppTheme } from '@/theme/ThemeContext';
import { ComponentDimensions, Radius, Spacing, Typography } from '@/theme/tokens';
import { AppText } from './AppText';

export interface AppInputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  errorText?: string;
  containerStyle?: StyleProp<ViewStyle>;
  rightElement?: React.ReactNode;
  leftIcon?: keyof typeof MaterialIcons.glyphMap;
}

type TextInputHandle = React.ComponentRef<typeof TextInput>;

export const AppInput = forwardRef<TextInputHandle, AppInputProps>(
  (
    {
      label,
      helperText,
      errorText,
      containerStyle,
      rightElement,
      leftIcon,
      style,
      multiline,
      onFocus,
      onBlur,
      ...rest
    },
    ref
  ) => {
    const theme = useAppTheme();
    const [focused, setFocused] = useState(false);

    const borderColor = errorText
      ? theme.error
      : focused
        ? theme.primary
        : theme.border;

    return (
      <View style={[styles.wrapper, containerStyle]}>
        {label ? (
          <AppText variant="labelMd" color={theme.onSurface}>
            {label}
          </AppText>
        ) : null}

        <View
          style={[
            styles.inputShell,
            {
              backgroundColor: theme.surface,
              borderColor,
              minHeight: multiline ? 96 : ComponentDimensions.inputHeight,
              alignItems: multiline ? 'flex-start' : 'center',
            },
          ]}
        >
          {leftIcon ? (
            <MaterialIcons
              name={leftIcon}
              size={20}
              color={theme.onSurfaceVariant}
              style={{ marginLeft: Spacing.md }}
            />
          ) : null}

          <TextInput
            ref={ref}
            placeholderTextColor={theme.onSurfaceVariant}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : 'center'}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[
              Typography.bodyLg,
              styles.input,
              {
                color: theme.onSurface,
                paddingLeft: leftIcon ? Spacing.sm : Spacing.lg,
                paddingRight: rightElement ? Spacing.xs : Spacing.lg,
                paddingVertical: multiline ? Spacing.md : Spacing.sm,
              },
              style,
            ]}
            {...rest}
          />

          {rightElement ? <View style={styles.rightSlot}>{rightElement}</View> : null}
        </View>

        {errorText ? (
          <AppText variant="labelSm" color={theme.error}>
            {errorText}
          </AppText>
        ) : helperText ? (
          <AppText variant="labelSm" color={theme.onSurfaceVariant}>
            {helperText}
          </AppText>
        ) : null}
      </View>
    );
  }
);

AppInput.displayName = 'AppInput';

export const PasswordInput = forwardRef<
  TextInputHandle,
  Omit<AppInputProps, 'secureTextEntry' | 'rightElement'>
>(
  (props, ref) => {
    const theme = useAppTheme();
    const [visible, setVisible] = useState(false);

    return (
      <AppInput
        ref={ref}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={!visible}
        rightElement={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            hitSlop={8}
            // Keep focus on the password input instead of dismissing the keyboard
            onPress={() => setVisible((prev) => !prev)}
            style={styles.eyeButton}
          >
            <MaterialIcons
              name={visible ? 'visibility-off' : 'visibility'}
              size={20}
              color={theme.onSurfaceVariant}
            />
          </Pressable>
        }
        {...props}
      />
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.xs,
  },
  inputShell: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.default,
  },
  input: {
    flex: 1,
    minHeight: ComponentDimensions.inputHeight,
  },
  rightSlot: {
    justifyContent: 'center',
    paddingRight: Spacing.xs,
  },
  eyeButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
