// src/navigation/stacks/RelationshipStack.js
// Relationship workspace keeps partner details, important dates, and ideas.
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ROUTES } from '../../constants/routes';
import RelationshipDashboardScreen from '../../screens/Relationship/RelationshipDashboardScreen';

const Stack = createNativeStackNavigator();

const RelationshipStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name={ROUTES.RELATIONSHIP_DASHBOARD} component={RelationshipDashboardScreen} />
  </Stack.Navigator>
);

export default RelationshipStack;
