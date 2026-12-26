// LifeOS works without sending personal data to a third-party AI service.
// This local guide answers common questions directly from the user's saved
// records. A cloud provider can be added later behind an explicit opt-in.

import { dayKey, nextEvent, occurrence } from '../calendar';
const delay = (ms = 280) => new Promise((resolve) => setTimeout(resolve, ms));

const money = (amount) =>
  `₹${(Number(amount) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const localReply = (message, context = {}) => {
  const question = message.toLowerCase().trim();
  const health = context.health || {};
  const wealth = context.wealth || {};
  const relationship = context.relationship || {};
  const dashboard = health.dashboard || {};
  const wealthDashboard = wealth.dashboard || {};

  if (/^(hi|hello|hey|help)\b/.test(question)) {
    return 'I can summarize your saved health, spending, goals, and relationship plans. Try “How is my health today?”, “What is my budget status?”, or “What is my next important date?”.';
  }

  if (/appointment/.test(question)) {
    const appointment = (health.appointments || [])
      .filter((item) => item.date >= dayKey())
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    return appointment
      ? 'Your next appointment is ' + appointment.title + ' on ' + appointment.date + '.'
      : 'No upcoming appointments. Add one in Health.';
  }
  if (/(health|water|sleep|step|bmi|weight|medicine|appointment)/.test(question)) {
    const items = [];
    if (/weight/.test(question) && dashboard.weight != null)
      items.push('your saved weight is ' + dashboard.weight + ' kg');
    if (/bmi/.test(question) && dashboard.bmi != null) items.push('your saved BMI is ' + dashboard.bmi);
    if (dashboard.healthScore != null) items.push(`your health score is ${dashboard.healthScore}/100`);
    if (dashboard.waterIntakeMl != null)
      items.push(`you have logged ${dashboard.waterIntakeMl} ml of water`);
    if (dashboard.steps != null) items.push(`${dashboard.steps.toLocaleString()} steps`);
    if (dashboard.sleepHours != null) items.push(`${dashboard.sleepHours} hours of sleep`);
    const pendingMeds = (health.medicines || []).reduce(
      (count, m) =>
        count +
        (m.sessions?.length
          ? m.sessions.filter((session) => session.takenOn !== dayKey()).length
          : Number(!m.taken)),
      0,
    );
    if (pendingMeds)
      items.push(`${pendingMeds} medicine reminder${pendingMeds === 1 ? '' : 's'} still open`);
    if (!items.length)
      return 'There is no health data saved yet. Add today’s weight, water, sleep, or steps from the Health tab.';
    return `Today, ${items.join(', ')}. Keep this as a wellbeing trend, not medical advice; contact a qualified clinician for medical concerns.`;
  }

  if (/(wealth|money|budget|spend|expense|income|saving|net worth|finance)/.test(question)) {
    if (context.hidden) return 'Private mode is on. Turn it off on Home to see your financial summary.';
    const budget = Number(wealth.monthlyBudget) || 0;
    const spent = Number(wealthDashboard.monthlyExpense) || 0;
    const budgetText = budget
      ? `You have used ${Math.round((spent / budget) * 100)}% of your ${money(budget)} monthly budget.`
      : 'Set a monthly budget in Wealth to track spending progress.';
    return `Your net worth is ${money(wealthDashboard.netWorth)}, savings are ${money(wealthDashboard.savings)}, and this month’s income and spending are ${money(wealthDashboard.monthlyIncome)} and ${money(spent)}. ${budgetText}`;
  }

  if (/(relationship|partner|date|birthday|anniversary|gift|event)/.test(question)) {
    const event = nextEvent(relationship.upcomingEvents);
    const partner = relationship.partner?.name ? `with ${relationship.partner.name}` : '';
    if (event)
      return `Your connection score ${partner} is ${relationship.relationshipScore ?? 'not set'}/100. The next important date is ${event.title} on ${event.date}. ${relationship.giftIdeas?.length ? `You also have ${relationship.giftIdeas.length} saved idea${relationship.giftIdeas.length === 1 ? '' : 's'}.` : 'Add an idea or a quick check-in from the Relationship tab.'}`;
    return `You have no upcoming relationship dates saved yet. Add a birthday, anniversary, or a plan from the Relationship tab.`;
  }

  if (/(summary|overview|today|status)/.test(question)) {
    const count = (relationship.upcomingEvents || []).filter((event) => occurrence(event)).length;
    return `Here is your LifeOS snapshot: health ${dashboard.healthScore ?? '—'}/100, net worth ${context.hidden ? 'hidden' : money(wealthDashboard.netWorth)}, and ${count} upcoming relationship date${count === 1 ? '' : 's'}.`;
  }

  return 'I can help with the records you save in LifeOS. Ask about your health, water, sleep, budget, expenses, savings, partner, or upcoming dates.';
};

export const sendAssistantMessage = async (message, context) => {
  await delay();
  return localReply(message, context);
};
