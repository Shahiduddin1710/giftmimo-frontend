import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkPalette, LightPalette, ThemePalette } from './tokens';

export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_PREFERENCE_STORAGE_KEY = 'giftmimo_theme_preference';

export interface ThemePreferenceContextValue {
  preference: ThemePreference;
  resolvedMode: 'light' | 'dark';
  systemMode: 'light' | 'dark';
  isHydrated: boolean;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemePalette>(LightPalette);

const ThemePreferenceContext = createContext<ThemePreferenceContextValue>({
  preference: 'system',
  resolvedMode: 'light',
  systemMode: 'light',
  isHydrated: false,
  setPreference: () => {},
});

function isValidThemePreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function applyNativeColorScheme(preference: ThemePreference): void {
  try {
    if (typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  } catch {
    // Ignore on platforms/environments that do not support overriding color scheme
  }
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    const hydrateThemePreference = async () => {
      try {
        const stored = await AsyncStorage.getItem(THEME_PREFERENCE_STORAGE_KEY);
        if (!active) return;

        if (isValidThemePreference(stored)) {
          if (stored !== 'system') {
            applyNativeColorScheme(stored);
          }
          setPreferenceState(stored);
        }
      } catch {
        // Fall back to System Default if AsyncStorage read fails
      } finally {
        if (active) {
          setIsHydrated(true);
        }
      }
    };

    void hydrateThemePreference();

    return () => {
      active = false;
    };
  }, []);

  const setPreference = useCallback((nextPreference: ThemePreference) => {
    applyNativeColorScheme(nextPreference);
    setPreferenceState(nextPreference);
    void AsyncStorage.setItem(THEME_PREFERENCE_STORAGE_KEY, nextPreference).catch(() => {});
  }, []);

  const systemMode: 'light' | 'dark' = systemColorScheme === 'dark' ? 'dark' : 'light';

  const resolvedMode: 'light' | 'dark' =
    preference === 'system' ? systemMode : preference;

  const palette = useMemo(
    () => (resolvedMode === 'dark' ? DarkPalette : LightPalette),
    [resolvedMode]
  );

  const preferenceValue = useMemo<ThemePreferenceContextValue>(
    () => ({
      preference,
      resolvedMode,
      systemMode,
      isHydrated,
      setPreference,
    }),
    [preference, resolvedMode, systemMode, isHydrated, setPreference]
  );

  return (
    <ThemePreferenceContext.Provider value={preferenceValue}>
      <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>
    </ThemePreferenceContext.Provider>
  );
}

export function useAppTheme(): ThemePalette {
  return useContext(ThemeContext);
}

export function useThemePreference(): ThemePreferenceContextValue {
  return useContext(ThemePreferenceContext);
}
