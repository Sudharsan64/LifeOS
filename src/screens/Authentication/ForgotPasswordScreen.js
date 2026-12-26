// src/screens/Authentication/ForgotPasswordScreen.js
import {emulator} from '../../services/firebase/client';
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Input } from '../../components/common';
import { spacing } from '../../theme/spacing';
import { sendPasswordReset } from '../../services/firebase/authService';

const ForgotPasswordScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async ({ email }) => {
    setFormError(null);
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setFormError(err?.message ?? 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Reset your password</Text>
      <Text style={styles.subtitle}>
        Enter the email linked to your account and we'll send a reset link.
      </Text>

      {sent ? (
        <Text style={styles.success}>
          {emulator?'Check the local Firebase Auth emulator output for the reset link.':'If this account exists, check your inbox for a reset link.'}
        </Text>
      ) : (
        <>
          <Controller
            control={control}
            name="email"
            rules={{
              required: 'Email is required',
              pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Email"
                placeholder="you@example.com"
                leftIcon="mail"
                keyboardType="email-address"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.email?.message}
              />
            )}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <Button title="Send Reset Link" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" />
        </>
      )}

      <Button title="Back to Sign In" variant="ghost" onPress={() => navigation.goBack()} />
    </View>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, padding: spacing['2xl'], paddingTop: spacing['3xl'] * 1.5 },
    title: { fontSize: 26, fontWeight: '800', color: colors.textPrimary },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginTop: spacing.xs, marginBottom: spacing.xl },
    formError: { color: colors.danger, marginBottom: spacing.md, fontSize: 13 },
    success: { color: colors.success, marginBottom: spacing.xl, fontSize: 14, lineHeight: 20 },
  });

export default ForgotPasswordScreen;
