// src/navigation/MainTabs.js
import React, { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Feather';
import { dayKey } from '../services/calendar';
import { startDay } from '../redux/slices/healthSlice';
import { startMonth } from '../redux/slices/wealthSlice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';

import { ROUTES } from '../constants/routes';
import { useTheme } from '../theme/ThemeProvider';


import DashboardScreen from '../screens/Dashboard/DashboardScreen';
import HealthStack from './stacks/HealthStack';
import WealthStack from './stacks/WealthStack';
import RelationshipStack from './stacks/RelationshipStack';
import AIChatScreen from '../screens/AI/AIChatScreen';
import ProfileStack from './stacks/ProfileStack';
import { syncReminderNotifications } from '../services/notifications/reminderService';

const Tab = createBottomTabNavigator();

const ReminderManager = () => {
  const enabled = useSelector((state) => state.auth.preferences?.notifications === true);
  const medicines = useSelector((state) => state.health.medicines);
  const appointments = useSelector((state) => state.health.appointments);
  const events = useSelector((state) => state.relationship.upcomingEvents);
  const memories = useSelector((state) => state.relationship.memories);
  const partner = useSelector((state) => state.relationship.partner);
  const wealth = useSelector((state) => state.wealth);
  const sync = useCallback(() => {
    syncReminderNotifications({
      enabled,
      medicines,
      appointments,
      events,
      memories,
      partner,
      wealth,
    }).catch(() => console.warn('LifeOS reminders unavailable'));
  }, [enabled, medicines, appointments, events, memories, partner, wealth]);

  useEffect(() => {
    sync();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => subscription.remove();
  }, [sync]);

  return null;
};

const ICONS = {
  [ROUTES.TAB_DASHBOARD]: 'home',
  [ROUTES.TAB_HEALTH]: 'heart',
  [ROUTES.TAB_WEALTH]: 'trending-up',
  [ROUTES.TAB_RELATIONSHIP]: 'users',
  [ROUTES.TAB_AI]: 'message-circle',
  [ROUTES.TAB_PROFILE]: 'user',
};

const MainTabs = () => {
  const { colors } = useTheme();

  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const refresh = () => {
      const today = dayKey();
      dispatch(startDay(today));
      dispatch(startMonth(today.slice(0, 7)));
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [dispatch]);

  return (
    <>
      <ReminderManager />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 60 + insets.bottom,
            paddingBottom: 6 + insets.bottom,
            paddingTop: 6,
          },
          tabBarIcon: ({ color, size }) => (
            <Icon name={ICONS[route.name]} color={color} size={size ?? 22} />
          ),
        })}
      >
        <Tab.Screen
          name={ROUTES.TAB_DASHBOARD}
          component={DashboardScreen}
          options={{ title: 'Home' }}
        />
        <Tab.Screen name={ROUTES.TAB_HEALTH} component={HealthStack} options={{ title: 'Health' }} />
        <Tab.Screen name={ROUTES.TAB_WEALTH} component={WealthStack} options={{ title: 'Wealth' }} />
        <Tab.Screen
          name={ROUTES.TAB_RELATIONSHIP}
          component={RelationshipStack}
          options={{ title: 'People', tabBarAccessibilityLabel: 'Relationships' }}
        />
        <Tab.Screen name={ROUTES.TAB_AI} component={AIChatScreen} options={{ title: 'Guide' }} />
        <Tab.Screen name={ROUTES.TAB_PROFILE} component={ProfileStack} options={{ title: 'Profile' }} />
      </Tab.Navigator>
    </>
  );
};

export default MainTabs;
