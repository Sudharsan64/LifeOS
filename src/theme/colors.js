// src/theme/colors.js
// Central color palette. Never hardcode hex values in screens/components —
// always import from here so Dark/Light mode stays consistent app-wide.

export const lightColors = {
  primary: '#5349CE',
  onPrimary: '#FFFFFF',
  secondary: '#007463',
  accentHealth: '#087650',
  accentWealth: '#945400',
  accentRelationship: '#B22268',

  background: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  textPrimary: '#0D0F14',
  textSecondary: '#5B616E',
  textMuted: '#626978',

  border: '#E7E9EE',
  divider: '#EEF0F4',

  success: '#087650',
  warning: '#945400',
  danger: '#BB2739',
  info: '#3B82F6',

  overlay: 'rgba(13,15,20,0.45)',
  glass: 'rgba(255,255,255,0.6)',
};

export const darkColors = {
  primary: '#ACA6FF',
  onPrimary: '#14142F',
  secondary: '#2FE1C7',
  accentHealth: '#34D399',
  accentWealth: '#FBBF24',
  accentRelationship: '#F472B6',

  background: '#0D0F14',
  surface: '#161A22',
  surfaceElevated: '#1E2330',

  textPrimary: '#F5F6FA',
  textSecondary: '#AEB4C0',
  textMuted: '#A1AABB',

  border: '#242A36',
  divider: '#1C212B',

  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
  info: '#60A5FA',

  overlay: 'rgba(0,0,0,0.6)',
  glass: 'rgba(22,26,34,0.6)',
};
