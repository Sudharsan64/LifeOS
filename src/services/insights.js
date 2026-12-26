import { dayKey } from './calendar';

export function weeklySummary(health, wealth, relationship, now = new Date()) {
  const start = new Date(now);
  start.setDate(start.getDate() - 6);
  const within = (date) => date >= dayKey(start) && date <= dayKey(now);
  const records = [
    ...(health.history || []),
    { ...health.dashboard, date: health.day || dayKey(now) },
  ].filter((d) => within(d.date));
  const steps = records.reduce((sum, d) => sum + (d.steps || 0), 0);
  const checkIns = relationship.checkIns.filter((c) => within(dayKey(new Date(c.createdAt)))).length;
  const expenses = new Map();
  for (const t of wealth.transactions) {
    if (t.type !== 'expense' || !within(dayKey(new Date(t.createdAt)))) continue;
    expenses.set(t.category, (expenses.get(t.category) || 0) + t.amount);
  }
  return { steps, checkIns, expenses: [...expenses].sort((a, b) => b[1] - a[1]) };
}
