// src/components/common/Card/Card.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '../../../theme/ThemeProvider';
import { radius, spacing } from '../../../theme/spacing';

/**
 * Rounded surface card used for dashboard tiles, list items, etc.
 * `elevated` adds a soft shadow; keep it off for cards inside cards.
 */
const Card = ({ children, style, elevated = true, padded = true }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={[styles.base, elevated && styles.elevated, padded && styles.padded, style]}>
      {children}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    base: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    padded: {
      padding: spacing.lg,
    },
    elevated: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 3,
    },
  });

export default Card;
