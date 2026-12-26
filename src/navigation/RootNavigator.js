// src/navigation/RootNavigator.js
import React from 'react';
import { useSelector } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ROUTES } from '../constants/routes';
import SplashScreen from '../screens/Splash/SplashScreen';
import OnboardingScreen from '../screens/Onboarding/OnboardingScreen';
import AuthStack from './AuthStack';
import CloudWorkspace from '../components/CloudWorkspace';

const Stack = createNativeStackNavigator();

/**
 * Top-level app flow, matching the spec:
 * Splash -> Onboarding -> Authentication -> Dashboard (bottom tabs)
 *
 * `authLoading` covers the brief window while Firebase auth's listener
 * resolves on cold start, so we don't flash the login screen for an
 * already-logged-in user.
 */
const RootNavigator = () => {
  const { isAuthenticated, isOnboarded, authLoading,user } = useSelector((state) => state.auth);

  if (authLoading) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name={ROUTES.SPLASH} component={SplashScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isOnboarded ? (
          <Stack.Screen name={ROUTES.ONBOARDING} component={OnboardingScreen} />
        ) : !isAuthenticated ? (
          <Stack.Screen name={ROUTES.AUTH_STACK} component={AuthStack} />
        ) : (
          <Stack.Screen name={ROUTES.MAIN_TABS} navigationKey={user?.uid} component={CloudWorkspace} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
