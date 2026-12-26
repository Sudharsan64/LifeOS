// src/theme/ThemeProvider.js
// App-wide theme context. Wraps the whole app in App.js so any screen
// can call useTheme() to get the active color palette + toggle function.

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightColors, darkColors } from './colors';

const THEME_STORAGE_KEY = '@lifeos_theme_mode';

const ThemeContext = createContext({
  mode: 'light',
  colors: lightColors,
  toggleTheme: () => {},
  setMode: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [mode, setModeState] = useState(Appearance.getColorScheme() || 'light');

  useEffect(() => {
    // Restore user's saved preference on app start, falling back to system setting
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'light' || saved === 'dark') {
          setModeState(saved);
        }
      } catch (err) {
        console.warn('ThemeProvider: failed to restore theme', err);
      }
    })();
  }, []);

  const setMode = React.useCallback(async (nextMode) => {
    setModeState(nextMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch (err) {
      console.warn('ThemeProvider: failed to persist theme', err);
    }
  }, []);

  const toggleTheme = React.useCallback(
    () => setMode(mode === 'light' ? 'dark' : 'light'),
    [mode, setMode],
  );

  const value = useMemo(
    () => ({
      mode,
      colors: mode === 'dark' ? darkColors : lightColors,
      toggleTheme,
      setMode,
    }),
    [mode, setMode, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
