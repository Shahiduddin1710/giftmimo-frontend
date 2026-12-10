import { TextStyle } from 'react-native';

export const BrandColors = {
  primary: '#7955D9',
  onPrimary: '#FFFFFF',
  onPrimaryMuted: 'rgba(255, 255, 255, 0.85)',
  onPrimarySubtle: 'rgba(255, 255, 255, 0.78)',
  primaryDark: '#6242B8',
  onPrimaryDark: '#FFFFFF',
  splashBackground: '#7856D8',
  softLavender: '#EDE5FF',
  onSoftLavender: '#242038',
  warmAccent: '#FFF8F1',
  onWarmAccent: '#242038',
  success: '#25855A',
  onSuccess: '#FFFFFF',
  error: '#DC3545',
  errorDark: '#B92B3A',
  onError: '#FFFFFF',
  mediaBackground: '#0D0C10',
  cameraBackground: '#111015',
  onMedia: '#FFFFFF',
  textShadow: 'rgba(0, 0, 0, 0.45)',
} as const;

export interface ThemePalette {
  mode: 'light' | 'dark';
  primary: string;
  onPrimary: string;
  onPrimaryMuted: string;
  onPrimarySubtle: string;
  primaryDark: string;
  primaryAccent: string;
  onPrimaryDark: string;
  softLavender: string;
  onSoftLavender: string;
  warmAccent: string;
  onWarmAccent: string;
  success: string;
  onSuccess: string;
  error: string;
  errorDark: string;
  onError: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  border: string;
  backdrop: string;
  mediaBackground: string;
  cameraBackground: string;
  onMedia: string;
  textShadow: string;
}

export const LightPalette: ThemePalette = {
  mode: 'light',
  ...BrandColors,
  primaryAccent: '#6242B8',
  background: '#FAF9FC',
  onBackground: '#242038',
  surface: '#FFFFFF',
  onSurface: '#242038',
  surfaceVariant: '#F5EEFA',
  onSurfaceVariant: '#6F6C7A',
  border: '#E8E5ED',
  backdrop: 'rgba(22, 20, 28, 0.45)',
};

export const DarkPalette: ThemePalette = {
  mode: 'dark',
  ...BrandColors,
  primaryAccent: '#A98DF7',
  softLavender: '#2E2547',
  onSoftLavender: '#F5F3FA',
  warmAccent: '#29231E',
  onWarmAccent: '#F5F3FA',
  background: '#16141C',
  onBackground: '#F5F3FA',
  surface: '#1F1C27',
  onSurface: '#F5F3FA',
  surfaceVariant: '#2B2735',
  onSurfaceVariant: '#B8B3C4',
  border: '#322E3C',
  backdrop: 'rgba(10, 9, 14, 0.68)',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  section: 24,
  pageMargin: 16,
} as const;

export const Radius = {
  sm: 8,
  default: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

export const IconSize = {
  xs: 16,
  sm: 18,
  md: 20,
  lg: 22,
  xl: 24,
  xxl: 36,
  hero: 42,
} as const;

export const ComponentDimensions = {
  touchTargetMin: 48,
  chipHeight: 40,
  inputHeight: 48,
  buttonHeight: 48,
  tabBarContentHeight: 60,
  fabSize: 44,
  headerIconSize: 48,
} as const;

export const Motion = {
  stateChangeMs: 120,
  surfaceEnterMs: 240,
  surfaceExitMs: 160,
} as const;

export const FontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Typography: Record<
  | 'headlineLg'
  | 'headlineMd'
  | 'titleLg'
  | 'titleMd'
  | 'bodyLg'
  | 'bodyMd'
  | 'labelLg'
  | 'labelMd'
  | 'labelSm',
  TextStyle
> = {
  headlineLg: {
    fontFamily: FontFamilies.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
  },
  headlineMd: {
    fontFamily: FontFamilies.semibold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  titleLg: {
    fontFamily: FontFamilies.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
  },
  titleMd: {
    fontFamily: FontFamilies.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  bodyLg: {
    fontFamily: FontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0,
  },
  bodyMd: {
    fontFamily: FontFamilies.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  labelLg: {
    fontFamily: FontFamilies.semibold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0,
  },
  labelMd: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  labelSm: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.2,
  },
};

export const Shadows = {
  floatingNav: {
    shadowColor: '#242038',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 6,
  },
  floatingButton: {
    shadowColor: '#242038',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  modal: {
    shadowColor: '#242038',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 10,
  },
} as const;
