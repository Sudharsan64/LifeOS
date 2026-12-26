import { SheetHost } from './ProtectedSheet';
import LockContext from './LockContext';
import React, { useEffect, useState } from 'react';
import { AppState, View, Text, Alert } from 'react-native';
import ReactNativeBiometrics from 'react-native-biometrics';
import { useSelector } from 'react-redux';
import { vault } from '../services/vault';
import { Button } from './common';
import { useTheme } from '../theme/ThemeProvider';

const biometrics = new ReactNativeBiometrics({ allowDeviceCredentials: true });
export async function verifyOwner(promptMessage) {
  try {
    const { available } = await biometrics.isSensorAvailable();
    if (!available) {
      Alert.alert(
        'Set up device security',
        'Enable a screen lock on Android 11 or later, or enroll a supported biometric in device settings.',
      );
      return false;
    }
    return (await biometrics.simplePrompt({ promptMessage })).success;
  } catch {
    Alert.alert('Could not authenticate', 'Please try again using your device lock.');
    return false;
  }
}

export default function AccessGate({ children }) {
  const preferences = useSelector((s) => s.auth.preferences);
  const enabled = !!preferences?.biometricLock;
  const secure = enabled || !!preferences?.privateMode;
  const { colors } = useTheme();
  const [locked, setLocked] = useState(enabled);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    vault.secureScreen(secure);
  }, [secure]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (enabled && state === 'background') setLocked(true);
    });
    return () => listener.remove();
  }, [enabled]);
  const blocked = enabled && locked;
  return (
    <LockContext.Provider value={blocked}>
      <View
        style={{ flex: 1, display: blocked ? 'none' : 'flex' }}
        importantForAccessibility={blocked ? 'no-hide-descendants' : 'auto'}
      >
        <SheetHost>{children}</SheetHost>
      </View>
      {blocked && (
        <View
          style={{
            flex: 1,
            backgroundColor: colors.background,
            padding: 32,
            justifyContent: 'center',
            gap: 20,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ color: colors.textPrimary, fontSize: 26, fontWeight: '700' }}
          >
            LifeOS is locked
          </Text>
          <Button
            title="Unlock LifeOS"
            loading={busy}
            onPress={async () => {
              setBusy(true);
              if (await verifyOwner('Unlock LifeOS')) setLocked(false);
              setBusy(false);
            }}
          />
        </View>
      )}
    </LockContext.Provider>
  );
}
