import React from 'react';
import {
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export interface AnimatedPressableProps extends PressableProps {
  /** Subtle target scale on press (default 0.96). Ignored when Reduce Motion is enabled. */
  pressScale?: number;
  /** Subtle target opacity on press (default 0.92). */
  pressOpacity?: number;
  /** Optional subtle haptic feedback on press-in ('selection' | 'light' | false). */
  haptic?: 'selection' | 'light' | false;
  /** Style applied to the outer Animated.View wrapper (useful for flex/width layout). */
  containerStyle?: StyleProp<ViewStyle>;
}

const PRESS_IN_EASING = Easing.out(Easing.cubic);
const PRESS_OUT_EASING = Easing.out(Easing.cubic);

/**
 * UI-thread Reanimated press wrapper providing subtle, responsive OxygenOS-style
 * scale and opacity feedback while honoring device Reduce Motion preferences.
 */
export function AnimatedPressable({
  pressScale = 0.96,
  pressOpacity = 0.92,
  haptic = false,
  containerStyle,
  disabled,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: AnimatedPressableProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => {
    const scale = reducedMotion ? 1 : 1 - progress.value * (1 - pressScale);
    const opacity = 1 - progress.value * (1 - pressOpacity);
    return {
      transform: [{ scale }],
      opacity,
    };
  }, [pressOpacity, pressScale, reducedMotion]);

  const handlePressIn = (e: GestureResponderEvent) => {
    if (!disabled) {
      progress.value = withTiming(1, { duration: 90, easing: PRESS_IN_EASING });
      if (haptic === 'selection') {
        void Haptics.selectionAsync().catch(() => {});
      } else if (haptic === 'light') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    }
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    progress.value = withTiming(0, { duration: 170, easing: PRESS_OUT_EASING });
    onPressOut?.(e);
  };

  return (
    <Animated.View style={[containerStyle, animatedStyle]}>
      <Pressable
        {...rest}
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
