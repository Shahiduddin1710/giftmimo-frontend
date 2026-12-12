import React from 'react';
import { Stack } from 'expo-router';
import { useStackTransitionOptions } from '@/theme/navigation';

export default function AuthLayout() {
  const { stackScreenOptions } = useStackTransitionOptions();

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="login" />
      <Stack.Screen name="signup" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
      <Stack.Screen name="email-verification" />
      <Stack.Screen name="initial-setup" />
    </Stack>
  );
}
