import { Platform } from 'react-native';

export const colors = {
  // Unified Brand Palette
  red: '#E51E2A',
  darkRed: '#C31621',
  deepRed: '#9E1019',
  lightRed: '#FFF0F1',
  redBorder: '#F9CDD0',

  // Dark Navy & Neutrals
  navy: '#101D3A',
  navyDeep: '#071329',
  navySoft: '#1E2D4F',
  saffron: '#FF9F1C',
  saffronSoft: '#FFF5E6',
  white: '#FFFFFF',
  background: '#F4F6FB',
  surfaceAlt: '#EEF1F6',
  text: '#101D3A',
  muted: '#64748B',
  subtle: '#94A3B8',
  border: '#E5E9F2',

  // Semantic
  success: '#16A34A',
  successSoft: '#EAF8EF',
  successBorder: '#BCE8CB',
  warning: '#F59E0B',
  warningSoft: '#FEF6E6',
  warningBorder: '#FDE0A6',
  danger: '#DC2626',
  dangerSoft: '#FEECEC',
  dangerBorder: '#FAC7C7',

  // Legacy aliases kept mapped cleanly to brand palette
  blue: '#14213D',
  blueSoft: '#EEF2FA',
  orange: '#F59E0B',
  orangeSoft: '#FEF6E6',
  purple: '#C31621',
};

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 999,
};

export const shadow = Platform.select({
  ios: {
    shadowColor: '#14213D',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  android: {
    elevation: 2,
  },
  default: {
    shadowColor: '#14213D',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
});

export const redShadow = Platform.select({
  ios: {
    shadowColor: '#E51E2A',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  android: {
    elevation: 4,
  },
  default: {
    shadowColor: '#E51E2A',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
});
