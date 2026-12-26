// src/navigation/stacks/ProfileStack.js
// Profile settings are handled directly in the local-first profile workspace.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from '../../constants/routes';
import ProfileHomeScreen from '../../screens/Profile/ProfileHomeScreen';

const Stack = createNativeStackNavigator();

const ProfileStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={ROUTES.PROFILE_HOME} component={ProfileHomeScreen} />
  </Stack.Navigator>
);

export default ProfileStack;
