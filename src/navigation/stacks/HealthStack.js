// src/navigation/stacks/HealthStack.js
// Health workspace keeps daily logs, medicine reminders, and appointments
// together in one local-first dashboard.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from '../../constants/routes';
import HealthDashboardScreen from '../../screens/Health/HealthDashboardScreen';

const Stack = createNativeStackNavigator();

const HealthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={ROUTES.HEALTH_DASHBOARD} component={HealthDashboardScreen} />
  </Stack.Navigator>
);

export default HealthStack;
