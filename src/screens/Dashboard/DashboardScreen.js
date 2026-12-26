import {useCloud} from '../../hooks/useCloud';
import Premium from '../../components/Premium';
import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/Feather';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeProvider';
import { ROUTES as R } from '../../constants/routes';
import { nextEvent } from '../../services/calendar';
import { weeklySummary } from '../../services/insights';
import { updatePreferences } from '../../redux/slices/authSlice';
import Crystal from '../../components/Crystal';
import { AppModal, Button } from '../../components/common';

export default function DashboardScreen({ navigation }) {
  const cloud=useCloud();
  const { colors: c } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { user, preferences: p } = useSelector((s) => s.auth);
  const health = useSelector((s) => s.health);
  const wealth = useSelector((s) => s.wealth);
  const people = useSelector((s) => s.relationship);
  const event = nextEvent(people.upcomingEvents);
  const [open, setOpen] = useState(false);
  const [turn, setTurn] = useState(0);
  const { steps, expenses, checkIns } = weeklySummary(health, wealth, people);
  const money = (n) =>
    p.privateMode
      ? '••••••'
      : '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const go = (tab, screen) =>
    navigation.navigate(tab, screen ? { screen, params: { quick: true } } : undefined);
  const items = [
    [
      'Health',
      'activity',
      c.accentHealth,
      R.TAB_HEALTH,
      health.dashboard.healthScore == null ? 'Log today' : health.dashboard.healthScore + '/100',
      'Daily score',
    ],
    [
      'Wealth',
      'credit-card',
      c.accentWealth,
      R.TAB_WEALTH,
      money(wealth.dashboard.netWorth),
      'Net worth',
    ],
    [
      'People',
      'heart',
      c.accentRelationship,
      R.TAB_RELATIONSHIP,
      event?.title || 'Plan a date',
      event?.date || 'Upcoming dates',
    ],
  ];
  const actions = [
    ['Log health', 'plus-circle', R.TAB_HEALTH, R.HEALTH_DASHBOARD],
    ['Add expense', 'minus-circle', R.TAB_WEALTH, R.WEALTH_DASHBOARD],
    ['Plan a date', 'calendar', R.TAB_RELATIONSHIP, R.RELATIONSHIP_DASHBOARD],
    ['Ask guide', 'message-circle', R.TAB_AI],
  ];
  const left = Math.max(0, 2200 - (health.dashboard.waterIntakeMl || 0));
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: insets.top + 18,
        paddingBottom: 28,
        gap: 14,
      }}
    >
      <View style={s.row}>
        <View style={{ flex: 1 }}>
          <Text style={[s.kicker, { color: c.primary }]}>
            {new Date()
              .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
              .toUpperCase()}
          </Text>
          <Text
            accessibilityRole="header"
            style={{ fontSize: 27, fontWeight: '800', color: c.textPrimary }}
          >
            Hello, {user?.displayName?.split(' ')[0] || 'there'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel="Private mode"
          accessibilityState={{ checked: !!p.privateMode }}
          onPress={() => dispatch(updatePreferences({ privateMode: !p.privateMode }))}
          style={[s.icon, { backgroundColor: c.surface }]}
        >
          <Icon name={p.privateMode ? 'eye-off' : 'eye'} color={c.textPrimary} size={21} />
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Open your weekly review"
        onPress={() => {
          setOpen(true);
          setTurn((v) => v + 1);
        }}
      >
        <LinearGradient
          colors={['#25204E', '#423493', '#5146AF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[s.row, { borderRadius: 24, padding: 18 }]}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.kicker, { color: '#D8D2FF' }]}>
              {cloud.premium ? 'PREMIUM' : 'TODAY’S FOCUS'}
            </Text>
            <Text style={{ color: 'white', fontSize: 20, fontWeight: '700' }}>
              {left ? left + ' ml to your water goal' : 'Water goal reached'}
            </Text>
            <Text style={{ color: '#DDE3FF', fontWeight: '600', marginTop: 4 }}>Weekly review →</Text>
          </View>
          <Crystal turn={turn} />
        </LinearGradient>
      </Pressable>
      <Text style={[s.heading, { color: c.textPrimary }]}>Overview</Text>
      <View style={{ backgroundColor: c.surface, borderRadius: 22, paddingHorizontal: 15 }}>
        {items.map(([title, icon, tint, tab, value, hint], i) => (
          <Pressable
            key={tab}
            accessibilityRole="button"
            onPress={() => go(tab)}
            style={({ pressed }) => [
              s.row,
              {
                paddingVertical: 14,
                borderTopWidth: i ? 1 : 0,
                borderColor: c.border,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <View style={[s.icon, { backgroundColor: tint + '19' }]}>
              <Icon name={icon} color={tint} size={20} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: c.textPrimary }]}>{title}</Text>
              <Text style={{ color: c.textSecondary, fontSize: 13 }}>{hint}</Text>
            </View>
            <Text
              style={[
                s.label,
                { color: c.textPrimary, flexShrink: 1, maxWidth: '43%', textAlign: 'right' },
              ]}
            >
              {value}
            </Text>
            <Icon name="chevron-right" size={16} color={c.textMuted} />
          </Pressable>
        ))}
      </View>
      <Text style={[s.heading, { color: c.textPrimary }]}>Quick actions</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {actions.map(([title, icon, tab, screen], i) => (
          <Pressable
            accessibilityRole="button"
            key={title}
            style={({ pressed }) => [
              s.row,
              {
                backgroundColor: pressed ? c.border : c.surface,
                borderRadius: 16,
                padding: 14,
                minHeight: 60,
                width: '48%',
              },
            ]}
            onPress={() => go(tab, screen)}
          >
            <Icon name={icon} color={items[i]?.[2] || c.primary} size={18} />
            <Text style={{ color: c.textPrimary, fontWeight: '600', flex: 1 }}>{title}</Text>
          </Pressable>
        ))}
      </View>
      <AppModal visible={open} onClose={() => setOpen(false)} title="Weekly review">
        {cloud.premium ? (
          <View style={{ gap: 14 }}>
            <Text style={{ color: c.textSecondary }}>
              Last seven days, including today · Your records
            </Text>
            <Text style={[s.heading, { color: c.textPrimary }]}>
              {steps.toLocaleString()} steps · {checkIns} check-ins
            </Text>
            <Text style={[s.label, { color: c.textPrimary }]}>Expenses by category</Text>
            {expenses.length ? (
              expenses.map(([category, amount]) => (
                <View key={category} style={{ gap: 6 }}>
                  <Text style={{ color: c.textPrimary }}>
                    {category} · {money(amount)}
                  </Text>
                  {!p.privateMode && (
                    <View
                      style={{
                        height: 7,
                        borderRadius: 8,
                        width: (amount / expenses[0][1]) * 100 + '%',
                        backgroundColor: c.accentWealth,
                      }}
                    />
                  )}
                </View>
              ))
            ) : (
              <Text style={{ color: c.textSecondary }}>Add an expense to see your breakdown.</Text>
            )}
            <Button
              title="Add expense"
              onPress={() => {
                setOpen(false);
                go(R.TAB_WEALTH, R.WEALTH_DASHBOARD);
              }}
            />
          </View>
        ) : (
          <Premium {...cloud}/>
        )}
      </AppModal>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  label: { fontSize: 15, fontWeight: '700' },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 4 },
});
