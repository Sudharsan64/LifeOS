// src/components/common/Button/Button.js
import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useTheme } from '../../../theme/ThemeProvider';
import { radius, spacing } from '../../../theme/spacing';
import { fontSize } from '../../../theme/typography';

/**
 * Primary reusable button used across every module.
 *
 * variant: 'primary' | 'secondary' | 'outline' | 'ghost'
 * size:    'sm' | 'md' | 'lg'
 */
const Button = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon = null,
  style,
  textStyle,
}) => {
  const { colors } = useTheme();
  const styles = getStyles(colors, size);

  const isDisabled = disabled || loading;

  const variantStyle = {
    primary: { backgroundColor: colors.primary, borderColor: colors.primary },
    secondary: { backgroundColor: colors.secondary, borderColor: colors.secondary },
    outline: { backgroundColor: 'transparent', borderColor: colors.primary },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  }[variant];

  const textColor = {
    primary: colors.onPrimary,
    secondary: colors.onPrimary,
    outline: colors.primary,
    ghost: colors.primary,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[styles.text, { color: textColor }, textStyle]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

const getStyles = (colors, size) => {
  const sizing = {
    sm: { paddingVertical: spacing.sm, fontSize: fontSize.sm },
    md: { paddingVertical: spacing.md, fontSize: fontSize.base },
    lg: { paddingVertical: spacing.lg, fontSize: fontSize.lg },
  }[size];

  return StyleSheet.create({
    base: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
      borderWidth: 1.5,
      borderRadius: radius.md,
      paddingVertical: sizing.paddingVertical,
      paddingHorizontal: spacing.xl,
    },
    text: { flexShrink: 1, textAlign: 'center', fontSize: sizing.fontSize, fontWeight: '600' },
    disabled: {
      opacity: 0.5,
    },
    pressed: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
  });
};

export default Button;
