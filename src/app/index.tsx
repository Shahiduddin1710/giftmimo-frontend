import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandColors, FontFamilies } from '@/theme/tokens';

const SPLASH_LOGO = require('../../assets/images/splash-icon.png');

export default function SplashRoute() {
  const insets = useSafeAreaInsets();
  const [footerOpacity] = useState(() => new Animated.Value(0));
  const nativeSplashHiddenRef = useRef(false);

  useEffect(() => {
    const anim = Animated.timing(footerOpacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [footerOpacity]);

  const handleLayout = useCallback(() => {
    if (nativeSplashHiddenRef.current) return;
    nativeSplashHiddenRef.current = true;
    requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch(() => {});
    });
  }, []);

  return (
    <View
      style={styles.container}
      onLayout={handleLayout}
      accessibilityLabel="Loading GiftMimo"
    >
      <Image
        source={SPLASH_LOGO}
        style={styles.logo}
        resizeMode="contain"
        fadeDuration={0}
      />

      <Animated.View
        style={[
          styles.footer,
          {
            bottom: Math.max(insets.bottom, 16) + 24,
            opacity: footerOpacity,
          },
        ]}
      >
        <Text style={styles.from}>from</Text>
        <Text style={styles.name}>Shaho</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BrandColors.splashBackground,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logo: {
    width: 180,
    height: 180,
  },
  footer: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
  },
  from: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    color: BrandColors.onPrimarySubtle,
    letterSpacing: 0.5,
  },
  name: {
    fontFamily: FontFamilies.bold,
    fontSize: 18,
    color: BrandColors.onPrimary,
    letterSpacing: 2,
  },
});
