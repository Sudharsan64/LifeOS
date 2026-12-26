import { migrate } from '../../redux/migrate';
import health, { startDay, updateHealthMetrics } from '../../redux/slices/healthSlice';
import wealth, { startMonth, addTransaction, removeTransaction } from '../../redux/slices/wealthSlice';
import relationship, { addCheckIn } from '../../redux/slices/relationshipSlice';
import { validDate, occurrence, nextEvent, dayKey } from '../calendar';
import { weeklySummary } from '../insights';
import { sendAssistantMessage } from '../api/aiService';

test('legacy records receive preferences and defaults without changing saved totals', async () => {
  const state = await migrate({
    auth: { isAuthenticated: true },
    health: { dashboard: { steps: 150 } },
    wealth: { dashboard: { savings: 24 } },
  });
  expect(state.auth).toMatchObject({
    authLoading: true,
    isAuthenticated: false,
    preferences: { privateMode: false, biometricLock: false },
  });
  expect(state.health.dashboard.steps).toBe(150);
  expect(state.wealth.dashboard.savings).toBe(24);
  expect(state.relationship.checkIns).toEqual([]);
});
test('legacy lock survives upgrade', async () => {
  const state = await migrate({ auth: { preferences: { biometricLock: true } } });
  expect(state.auth.preferences.biometricLock).toBe(true);
});
test('annual dates and leap days are ordered by the next real occurrence', () => {
  expect(validDate('2026-02-29')).toBe(false);
  expect(validDate('2026-04-31')).toBe(false);
  expect(occurrence({ date: '2024-02-29' }, '2026-12-24')).toBe('2028-02-29');
  expect(
    nextEvent(
      [{ date: '2026-01-01', annual: false }, { date: '2025-11-30' }, { date: '2020-04-12' }],
      '2026-12-24',
    ).date,
  ).toBe('2027-04-12');
});
test('day rollover archives once and preserves weight', () => {
  let s = health(undefined, startDay('2026-11-30'));
  s = health(s, updateHealthMetrics({ steps: 150, weight: 70, sleepHours: 8, waterIntakeMl: 400 }));
  s = health(s, startDay('2026-12-01'));
  expect(s.dashboard).toMatchObject({ steps: 0, weight: 70, sleepHours: null, waterIntakeMl: 0 });
  expect(health(s, startDay('2026-12-01')).history).toHaveLength(1);
});
test('an old expense reversal preserves this month’s spending', () => {
  let s = wealth(undefined, startMonth('2026-11'));
  s = wealth(s, addTransaction({ id: 'old', type: 'expense', amount: 40 }));
  s = wealth(s, startMonth('2026-12'));
  s = wealth(s, addTransaction({ id: 'new', type: 'expense', amount: 30 }));
  s = wealth(s, removeTransaction('old'));
  expect(s.dashboard).toMatchObject({ monthlyExpense: 30, netWorth: -30 });
});
test.each([-1, 0, Infinity, NaN])('rejects invalid transaction %s', (amount) => {
  expect(wealth(undefined, addTransaction({ amount, type: 'expense' })).transactions).toHaveLength(0);
});
test('a low check-in decreases the average', () => {
  let s = relationship(undefined, addCheckIn({ rating: 5 }));
  expect(relationship(s, addCheckIn({ rating: 1 })).relationshipScore).toBe(60);
});
test('weekly review includes seven local days and excludes income', () => {
  const now = new Date(2026, 11, 24, 12);
  const item = (day, amount, type = 'expense') => ({
    createdAt: new Date(2026, 11, day, 12).toISOString(),
    amount,
    type,
    category: 'Travel',
  });
  const result = weeklySummary(
    {
      dashboard: { steps: 5 },
      history: [
        { date: '2026-12-18', steps: 7 },
        { date: '2026-12-17', steps: 100 },
      ],
    },
    { transactions: [item(24, 12), item(18, 20), item(17, 15), item(24, 30, 'income')] },
    { checkIns: [] },
    now,
  );
  expect(result).toEqual({ steps: 12, checkIns: 0, expenses: [['Travel', 32]] });
});
test.each(['budget', 'summary'])('private guide hides %s totals', async (message) => {
  const text = await sendAssistantMessage(message, {
    wealth: { dashboard: { netWorth: 789 } },
    hidden: true,
  });
  expect(text).not.toMatch(/₹|789/);
});
test('guide counts pending sessions individually', async () => {
  const text = await sendAssistantMessage('medicine', {
    health: { medicines: [{ sessions: [{ takenOn: dayKey() }, {}, {}] }] },
  });
  expect(text).toContain('2 medicine reminders');
});
test('same-millisecond transactions reverse independently', () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(123);
  try {
    let state = wealth(undefined, addTransaction({ amount: 10, type: 'income' }));
    state = wealth(state, addTransaction({ amount: 2, type: 'expense' }));
    state = wealth(state, removeTransaction(state.transactions[0].id));
    expect(state.transactions).toHaveLength(1);
    expect(state.dashboard.netWorth).toBe(10);
  } finally {
    clock.mockRestore();
  }
});
