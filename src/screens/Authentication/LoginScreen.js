// src/screens/Authentication/LoginScreen.js
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme/ThemeProvider';
import { Button, Input } from '../../components/common';
import { spacing } from '../../theme/spacing';
import {emulator} from '../../services/firebase/client';
import { ROUTES } from '../../constants/routes';
import { setUser } from '../../redux/slices/authSlice';
// Firebase auth service wired in Phase 3 / Phase 10 — signInWithEmail(email, password)
import { signInWithEmail } from '../../services/firebase/authService';

const LoginScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const styles = getStyles(colors);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '', password: '' } });

  const onSubmit = async ({ email, password }) => {
    setFormError(null);
    setLoading(true);
    try {
      const user = await signInWithEmail(email, password);
      dispatch(setUser(user));
    } catch (err) {
      setFormError(err.code==='auth/network-request-failed'?'Connection failed. Check your network and retry.':'Unable to sign in. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>{emulator?'Firebase Emulator Suite · Local testing only. Use a test email and password.':'Sign in to sync your LifeOS records.'}</Text>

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

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <Button title="Sign In" onPress={handleSubmit(onSubmit)} loading={loading} size="lg" />

        <Button
          title="Forgot password?"
          variant="ghost"
          onPress={() => navigation.navigate(ROUTES.FORGOT_PASSWORD)}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Don't have an account?</Text>
          <Button
            title="Sign Up"
            variant="ghost"
            onPress={() => navigation.navigate(ROUTES.REGISTER)}
          />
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

export default LoginScreen;
