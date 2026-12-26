// App.js
import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { prepareVault } from './src/services/vault';
import AccessGate from './src/components/AccessGate';
import { Text, View, Button } from 'react-native';
import { StatusBar } from 'react-native';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { store, persistor } from './src/redux/store';
import { ThemeProvider } from './src/theme/ThemeProvider';
import { useTheme } from './src/theme/ThemeProvider';
import RootNavigator from './src/navigation/RootNavigator';
import useAuthListener from './src/hooks/useAuthListener';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60 * 1000,
    },
  },
});

// Mounted inside <Provider> so it can dispatch to the auth slice.
const AuthBootstrap = ({ children }) => {
  useAuthListener();
  return children;
};

const ThemedStatusBar = () => {
  const { mode, colors } = useTheme();
  return (
    <StatusBar
      barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      backgroundColor={colors.background}
    />
  );
};

const App = () => {
  const [phase, setPhase] = useState('loading');
  useEffect(() => {
    if (phase === 'loading')
      prepareVault()
        .then(() => {
          persistor.persist();
          setPhase('ready');
        })
        .catch(() => setPhase('failed'));
  }, [phase]);
  if (phase !== 'ready')
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 32, backgroundColor: '#101423' }}>
        <Text style={{ color: 'white', marginBottom: 20 }}>
          {phase === 'loading'
            ? 'Opening LifeOS…'
            : 'Cannot open protected storage. Unlock your device and retry.'}
        </Text>
        {phase === 'failed' && <Button title="Retry" onPress={() => setPhase('loading')} />}
      </View>
    );

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <ThemeProvider>
              <AuthBootstrap>
                <ThemedStatusBar />
                <AccessGate>
                  <RootNavigator />
                </AccessGate>
              </AuthBootstrap>
            </ThemeProvider>
          </SafeAreaProvider>
        </QueryClientProvider>
      </PersistGate>
    </Provider>
  );
};

export default App;
