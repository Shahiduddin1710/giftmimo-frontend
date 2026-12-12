import React, { useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

interface StaggerEntranceProps {
  /** Zero-based stagger index for headers/cards/sections (capped at 4 to avoid sluggishness). */
  index?: number;
  /** Vertical offset in px (6–10px range; defaults to 8px). */
  offsetY?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

const ENTRY_EASING = Easing.out(Easing.cubic);
const ENTRY_DURATION_MS = 240;
const STAGGER_STEP_MS = 35;

/**
 * One-shot UI-thread staggered fade + subtle upward slide for screen headers,
 * summary cards, and section blocks. Never replays on re-renders or scroll.
 */
export function StaggerEntrance({
  index = 0,
  offsetY = 8,
  style,
  children,
}: StaggerEntranceProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      progress.value = 1;
      return;
    }
    const clampedIndex = Math.min(Math.max(index, 0), 4);
    const delayMs = clampedIndex * STAGGER_STEP_MS;
    progress.value = withDelay(
      delayMs,
      withTiming(1, { duration: ENTRY_DURATION_MS, easing: ENTRY_EASING })
    );
    // Run once on initial screen mount so pull-to-refresh/filter re-renders never replay
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }
    return {
      opacity: progress.value,
      transform: [{ translateY: (1 - progress.value) * offsetY }],
    };
  }, [offsetY, reducedMotion]);

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
