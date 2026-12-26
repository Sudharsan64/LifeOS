// src/components/common/Input/Input.js
import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import { useTheme } from '../../../theme/ThemeProvider';
import { radius, spacing } from '../../../theme/spacing';
import { fontSize } from '../../../theme/typography';

/**
 * Controlled text input designed to be wired up with react-hook-form's
 * <Controller /> — pass `value`, `onChangeText`, `onBlur`, and `error`.
 */
const Input = ({
  label,
  value,
  onChangeText,
  onBlur,
  placeholder,
  error,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  leftIcon,
}) => {
  const { colors } = useTheme();
  const [isSecure, setIsSecure] = useState(secureTextEntry);
  const styles = getStyles(colors);

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputRow, error && styles.inputRowError]}>
        {leftIcon ? (
          <Icon name={leftIcon} size={18} color={colors.textMuted} style={styles.icon} />
        ) : null}
        <TextInput
          accessibilityLabel={label || placeholder}
          maxLength={500}
          autoCorrect={false}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          style={styles.input}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSecure ? 'Show password' : 'Hide password'}
            onPress={() => setIsSecure((s) => !s)}
            hitSlop={10}
          >
            <Icon name={isSecure ? 'eye-off' : 'eye'} size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    wrapper: { marginBottom: spacing.lg },
    label: {
      fontSize: fontSize.sm,
      fontWeight: '600',
      color: colors.textSecondary,
      marginBottom: spacing.xs,
    },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      backgroundColor: colors.surface,
    },
    inputRowError: {
      borderColor: colors.danger,
    },
    icon: { marginRight: 2 },
    input: {
      flex: 1,
      paddingVertical: spacing.md,
      fontSize: fontSize.base,
      color: colors.textPrimary,
    },
    errorText: {
      marginTop: spacing.xs,
      fontSize: fontSize.xs,
      color: colors.danger,
    },
  });

export default Input;
