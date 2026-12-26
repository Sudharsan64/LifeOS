// src/navigation/stacks/WealthStack.js
// Wealth workspace handles snapshots, transactions, budgets, and goals.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from '../../constants/routes';
import WealthDashboardScreen from '../../screens/Wealth/WealthDashboardScreen';

const Stack = createNativeStackNavigator();

const WealthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={ROUTES.WEALTH_DASHBOARD} component={WealthDashboardScreen} />
  </Stack.Navigator>
);

export default WealthStack;
