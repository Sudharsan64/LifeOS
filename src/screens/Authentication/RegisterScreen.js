// src/screens/Authentication/RegisterScreen.js
import {emulator} from '../../services/firebase/client';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Input } from '../../components/common';
import { spacing } from '../../theme/spacing';
import { setUser } from '../../redux/slices/authSlice';
import { registerWithEmail } from '../../services/firebase/authService';

const RegisterScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const styles = getStyles(colors);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { name: '', email: '', password: '', confirmPassword: '' } });

  const onSubmit = async ({ name, email, password }) => {
    setFormError(null);
    setLoading(true);
    try {
      const user = await registerWithEmail(name, email, password);
      dispatch(setUser(user));
    } catch (err) {
      setFormError(err?.message ?? 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>{emulator?'Local Firebase emulators only. Use test credentials and test records.':'Your health, finances, dates and selected photos will sync with Firebase for this account.'}</Text>

        <Controller
          control={control}
          name="name"
          rules={{ required: 'Name is required' }}
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Full name"
              placeholder="Jane Doe"
              leftIcon="user"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.name?.message}
            />
          )}
        />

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

        <Controller
          control={control}
          name="password"
          rules={{ required: 'Password is required', minLength: { value: 6, message: 'Min 6 characters' } }}
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              placeholder="••••••••"
              leftIcon="lock"
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          rules={{
            required: 'Please confirm your password',
            validate: (val) => val === watch('password') || 'Passwords do not match',
          }}
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Confirm password"
              placeholder="••••••••"
              leftIcon="lock"
              secureTextEntry
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
            />
          )}
        />

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <Button title="Create Account" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account?</Text>
          <Button title="Sign In" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const getStyles = (colors) =>
  StyleSheet.create({
    flex: { flex: 1, backgroundColor: colors.background },
    container: { padding: spacing['2xl'], paddingTop: spacing['3xl'] * 1.5 },
    title: { fontSize: 28, fontWeight: '800', color: colors.textPrimary },
    subtitle: { fontSize: 15, color: colors.textSecondary, marginTop: spacing.xs, marginBottom: spacing.xl },
    formError: { color: colors.danger, marginBottom: spacing.md, fontSize: 13 },
    footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg },
    footerText: { color: colors.textSecondary, fontSize: 14 },
  });

export default RegisterScreen;
