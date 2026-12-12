import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';

const OTP_LENGTH = 6;

interface OtpInputGridProps {
  value: string;
  onChange: (nextOtp: string) => void;
  hasError?: boolean;
  disabled?: boolean;
  onComplete?: (otp: string) => void;
}

export function OtpInputGrid({
  value,
  onChange,
  hasError = false,
  disabled = false,
  onComplete,
}: OtpInputGridProps) {
  const theme = useAppTheme();
  const [focusedIndex, setFocusedIndex] = useState<number | null>(0);
  const inputRefs = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);

  const digits = Array.from({ length: OTP_LENGTH }, (_, i) => value[i] || '');

  const focusBox = (index: number) => {
    const clamped = Math.max(0, Math.min(OTP_LENGTH - 1, index));
    inputRefs.current[clamped]?.focus();
  };

  const commitValue = (nextDigits: string[], nextFocusIndex?: number) => {
    const joined = nextDigits.join('').slice(0, OTP_LENGTH);
    onChange(joined);
    if (joined.length === OTP_LENGTH) {
      onComplete?.(joined);
    } else if (nextFocusIndex !== undefined) {
      focusBox(nextFocusIndex);
    }
  };

  const handleChangeText = (index: number, rawText: string) => {
    const cleaned = rawText.replace(/\D/g, '');

    if (cleaned.length === 0) {
      const next = [...digits];
      next[index] = '';
      commitValue(next);
      return;
    }

    // Handle pasted full 6-digit OTP or OS autofill into any box
    if (cleaned.length > 1) {
      const normalized =
        digits[index] &&
        cleaned.length >= OTP_LENGTH + 1 &&
        cleaned.startsWith(digits[index])
          ? cleaned.slice(1)
          : cleaned;
      const next = [...digits];
      const startIndex = normalized.length >= OTP_LENGTH ? 0 : index;
      for (
        let offset = 0;
        offset < normalized.length && startIndex + offset < OTP_LENGTH;
        offset++
      ) {
        next[startIndex + offset] = normalized[offset];
      }
      const lastFilled = Math.min(OTP_LENGTH - 1, startIndex + normalized.length - 1);
      commitValue(next, lastFilled);
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    commitValue(next, index < OTP_LENGTH - 1 ? index + 1 : index);
  };

  const handleKeyPress = (
    index: number,
    e: Parameters<NonNullable<TextInputProps['onKeyPress']>>[0]
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      commitValue(next, index - 1);
    }
  };

  return (
    <View style={styles.row} accessibilityLabel="6-digit verification code input">
      {digits.map((digit, index) => {
        const isFocused = focusedIndex === index;
        const isFilled = digit.length === 1;

        const borderColor = hasError
          ? theme.error
          : isFocused
            ? theme.primary
            : isFilled
              ? theme.primaryAccent
              : theme.border;

        const backgroundColor = isFilled
          ? theme.softLavender
          : theme.surface;

        return (
          <Pressable
            key={index}
            onPress={() => focusBox(index)}
            style={[
              styles.box,
              {
                backgroundColor,
                borderColor,
                borderWidth: isFocused ? 2 : 1,
                opacity: disabled ? 0.6 : 1,
              },
            ]}
          >
            <TextInput
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              value={digit}
              editable={!disabled}
              autoFocus={index === 0}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete={index === 0 ? 'sms-otp' : 'off'}
              maxLength={16}
              selectTextOnFocus
              caretHidden={false}
              accessibilityLabel={`Digit ${index + 1} of 6`}
              onFocus={() => setFocusedIndex(index)}
              onBlur={() => setFocusedIndex((prev) => (prev === index ? null : prev))}
              onChangeText={(text) => handleChangeText(index, text)}
              onKeyPress={(e) => handleKeyPress(index, e)}
              style={[
                Typography.headlineMd,
                styles.input,
                {
                  color: isFilled ? theme.onSoftLavender : theme.onSurface,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    width: '100%',
  },
  box: {
    flex: 1,
    maxWidth: 52,
    height: 56,
    borderRadius: Radius.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
});
