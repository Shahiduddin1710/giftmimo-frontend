import React, { useEffect } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  Extrapolation,
  SharedValue,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { useAppTheme } from '@/theme/ThemeContext';
import { Radius, Shadows, Spacing } from '@/theme/tokens';

export const TAB_ROW_HEIGHT = 54;
export const TAB_FAB_SIZE = 48;

const ACTION_CIRCLE_SIZE = 56;
const LABEL_BLOCK_HEIGHT = 24;
const ITEM_BOX_WIDTH = 88;
const ARC_ANGLE_RAD = (48 * Math.PI) / 180;

export type RadialActionKey = 'gift' | 'money' | 'occasion';

interface RadialActionConfig {
  key: RadialActionKey;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  angleRad: number;
  openDelayMs: number;
  closeDelayMs: number;
}

const RADIAL_ACTIONS: RadialActionConfig[] = [
  {
    key: 'gift',
    label: 'Gifts',
    icon: 'card-giftcard',
    angleRad: -ARC_ANGLE_RAD,
    openDelayMs: 0,
    closeDelayMs: 40,
  },
  {
    key: 'money',
    label: 'Money',
    icon: 'currency-rupee',
    angleRad: 0,
    openDelayMs: 35,
    closeDelayMs: 20,
  },
  {
    key: 'occasion',
    label: 'Occasion',
    icon: 'celebration',
    angleRad: ARC_ANGLE_RAD,
    openDelayMs: 70,
    closeDelayMs: 0,
  },
];

const SPRING_OPEN_CONFIG = {
  damping: 20,
  stiffness: 250,
  mass: 0.8,
};

interface RadialActionItemProps {
  action: RadialActionConfig;
  progress: SharedValue<number>;
  radius: number;
  centerX: number;
  fabCenterBottom: number;
  onPress: (key: RadialActionKey) => void;
}

function RadialActionItem({
  action,
  progress,
  radius,
  centerX,
  fabCenterBottom,
  onPress,
}: RadialActionItemProps) {
  const theme = useAppTheme();
  const targetX = radius * Math.sin(action.angleRad);
  const targetY = -radius * Math.cos(action.angleRad);

  const wrapperStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      transform: [
        { translateX: p * targetX },
        { translateY: p * targetY },
        { scale: interpolate(p, [0, 1], [0.35, 1], Extrapolation.CLAMP) },
      ],
      opacity: interpolate(p, [0, 0.2, 1], [0, 1, 1], Extrapolation.CLAMP),
    };
  }, [targetX, targetY]);

  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.4, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const initialBottom = fabCenterBottom - (ACTION_CIRCLE_SIZE / 2 + LABEL_BLOCK_HEIGHT);

  return (
    <Animated.View
      style={[
        styles.actionItemWrap,
        {
          left: centerX - ITEM_BOX_WIDTH / 2,
          bottom: initialBottom,
          width: ITEM_BOX_WIDTH,
        },
        wrapperStyle,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${action.label}`}
        onPress={() => onPress(action.key)}
        style={({ pressed }) => [
          styles.actionCircle,
          Shadows.floatingButton,
          {
            backgroundColor: pressed ? theme.primaryDark : theme.primary,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        <MaterialIcons name={action.icon} size={24} color={theme.onPrimary} />
      </Pressable>

      <Animated.View style={[styles.labelWrap, labelStyle]}>
        <AppText
          variant="labelMd"
          color={theme.onPrimary}
          style={[styles.actionLabel, { textShadowColor: theme.textShadow }]}
          numberOfLines={1}
        >
          {action.label}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

interface RadialFabOverlayProps {
  isOpen: boolean;
  fabProgress: SharedValue<number>;
  onClose: () => void;
  onSelectAction: (key: RadialActionKey) => void;
}

export function RadialFabOverlay({
  isOpen,
  fabProgress,
  onClose,
  onSelectAction,
}: RadialFabOverlayProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const item0 = useSharedValue(0);
  const item1 = useSharedValue(0);
  const item2 = useSharedValue(0);
  const backdropOpacity = useSharedValue(0);

  const radius = Math.min(128, Math.max(106, width * 0.295));
  const centerX = width / 2;
  const bottomPadding = Math.max(insets.bottom, Spacing.xs);
  const fabCenterBottom = bottomPadding + TAB_ROW_HEIGHT / 2;

  useEffect(() => {
    const itemValues = [item0, item1, item2];
    if (isOpen) {
      backdropOpacity.value = withTiming(1, {
        duration: 190,
        easing: Easing.out(Easing.cubic),
      });
      RADIAL_ACTIONS.forEach((act, idx) => {
        itemValues[idx].value = withDelay(
          act.openDelayMs,
          withSpring(1, SPRING_OPEN_CONFIG)
        );
      });
    } else {
      backdropOpacity.value = withTiming(0, {
        duration: 160,
        easing: Easing.in(Easing.cubic),
      });
      RADIAL_ACTIONS.forEach((act, idx) => {
        itemValues[idx].value = withDelay(
          act.closeDelayMs,
          withTiming(0, {
            duration: 165,
            easing: Easing.in(Easing.cubic),
          })
        );
      });
    }
  }, [isOpen, backdropOpacity, item0, item1, item2]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [isOpen, onClose]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const anchorButtonStyle = useAnimatedStyle(() => ({
    opacity: fabProgress.value > 0.02 ? 1 : 0,
    transform: [{ rotate: `${fabProgress.value * 45}deg` }],
  }));

  const handleActionPress = (key: RadialActionKey) => {
    void Haptics.selectionAsync().catch(() => {});
    onSelectAction(key);
  };

  const progressArray = [item0, item1, item2];

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={isOpen ? 'auto' : 'none'}
    >
      {/* Dimmed Backdrop */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: theme.backdrop,
          },
          backdropStyle,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close quick add menu"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>

      {/* Three Radial Arc Buttons */}
      {RADIAL_ACTIONS.map((action, idx) => (
        <RadialActionItem
          key={action.key}
          action={action}
          progress={progressArray[idx]}
          radius={radius}
          centerX={centerX}
          fabCenterBottom={fabCenterBottom}
          onPress={handleActionPress}
        />
      ))}

      {/* Active Center Close Button Mirror Above Backdrop */}
      <Animated.View
        pointerEvents={isOpen ? 'auto' : 'none'}
        style={[
          styles.anchorWrap,
          {
            left: centerX - TAB_FAB_SIZE / 2,
            bottom: fabCenterBottom - TAB_FAB_SIZE / 2,
          },
          anchorButtonStyle,
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close quick add menu"
          onPress={onClose}
          style={({ pressed }) => [
            styles.anchorCircle,
            Shadows.floatingButton,
            {
              backgroundColor: pressed ? theme.primaryDark : theme.primary,
            },
          ]}
        >
          <MaterialIcons name="add" size={26} color={theme.onPrimary} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionItemWrap: {
    position: 'absolute',
    alignItems: 'center',
  },
  actionCircle: {
    width: ACTION_CIRCLE_SIZE,
    height: ACTION_CIRCLE_SIZE,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    height: LABEL_BLOCK_HEIGHT,
    justifyContent: 'center',
    paddingTop: 6,
  },
  actionLabel: {
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  anchorWrap: {
    position: 'absolute',
    width: TAB_FAB_SIZE,
    height: TAB_FAB_SIZE,
  },
  anchorCircle: {
    width: TAB_FAB_SIZE,
    height: TAB_FAB_SIZE,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
