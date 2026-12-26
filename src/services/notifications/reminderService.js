import { dayKey, occurrence } from '../calendar';
import notifee, { AndroidImportance, RepeatFrequency, TriggerType } from '@notifee/react-native';

const CHANNEL_ID = 'lifeos-reminders';
const REMINDER_PREFIX = 'lifeos-reminder-';
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseDate = (value) => {
  const match = DATE_PATTERN.exec(String(value || ''));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (
    date.getFullYear() !== Number(match[1]) ||
    date.getMonth() !== Number(match[2]) - 1 ||
    date.getDate() !== Number(match[3])
  ) {
    return null;
  }
  return date;
};

const nextAnnualDate = (value, annual = true) => {
  const now = new Date();
  if (now.getHours() >= 9) now.setDate(now.getDate() + 1);
  const date = parseDate(occurrence({ date: value, annual }, dayKey(now)));
  date?.setHours(9, 0, 0, 0);
  return date;
};

const dailyTrigger = (time) => {
  const match = TIME_PATTERN.exec(String(time || ''));
  if (!match) return null;
  const now = new Date();
  const date = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number(match[1]),
    Number(match[2]),
  );
  if (date <= now) date.setDate(date.getDate() + 1);
  return {
    type: TriggerType.TIMESTAMP,
    timestamp: date.getTime(),
    repeatFrequency: RepeatFrequency.DAILY,
  };
};

const oneTimeTrigger = (date) => {
  const timestamp = date?.getTime();
  return Number.isFinite(timestamp) && timestamp > Date.now()
    ? { type: TriggerType.TIMESTAMP, timestamp }
    : null;
};

const notification = (id, title, body, trigger) => ({
  id: `${REMINDER_PREFIX}${id}`,
  title: 'LifeOS reminder',
  body: 'Open LifeOS to review your schedule.',
  android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
  trigger,
});
const formatMoney = (amount) => `₹${Math.round(Number(amount) || 0).toLocaleString('en-IN')}`;

const synchronize = async ({
  enabled,
  medicines = [],
  appointments = [],
  events = [],
  memories = [],
  partner,
  wealth,
}) => {
  const existing = await notifee.getTriggerNotifications();
  const managedIds = existing
    .map(({ notification: item }) => item.id)
    .filter((id) => id?.startsWith(REMINDER_PREFIX));
  if (managedIds.length) await notifee.cancelTriggerNotifications(managedIds);
  if (!enabled) return;

  if ((await notifee.getNotificationSettings()).authorizationStatus < 1) return;
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'LifeOS reminders',
    importance: AndroidImportance.DEFAULT,
  });

  const scheduled = [];
  medicines.forEach((medicine) => {
    const sessions = medicine.sessions?.length
      ? medicine.sessions
      : medicine.time
        ? [{ id: 'dose', time: medicine.time }]
        : [];
    sessions.forEach((session) => {
      const trigger = dailyTrigger(session.time);
      if (trigger) {
        scheduled.push(
          notification(
            `${medicine.id}-${session.id}`,
            `Time for ${medicine.name}`,
            `Your scheduled dose is at ${session.time}.`,
            trigger,
          ),
        );
      }
    });
  });

  appointments.forEach((appointment) => {
    const date = parseDate(appointment.date);
    if (!date) return;
    date.setHours(9, 0, 0, 0);
    date.setDate(date.getDate() - 1);
    if (date <= new Date()) date.setDate(date.getDate() + 1);
    const trigger = oneTimeTrigger(date);
    if (trigger) {
      scheduled.push(
        notification(
          `appointment-${appointment.id}`,
          `Upcoming appointment: ${appointment.title}`,
          `Your appointment is tomorrow (${appointment.date}).`,
          trigger,
        ),
      );
    }
  });

  const addAnnualReminder = (id, title, body, dateString, annual) => {
    const trigger = oneTimeTrigger(nextAnnualDate(dateString, annual));
    if (trigger) scheduled.push(notification(id, title, body, trigger));
  };

  events.forEach((event, index) =>
    addAnnualReminder(
      `event-${event.id || index}`,
      `Coming up: ${event.title}`,
      `A date to remember is coming up on ${event.date}.`,
      event.date,
      event.annual,
    ),
  );
  memories.forEach((memory) =>
    addAnnualReminder(
      `memory-${memory.id}`,
      `Memory from this day: ${memory.title}`,
      memory.caption || `Revisit your memory from ${memory.date}.`,
      memory.date,
    ),
  );
  if (partner?.birthday) {
    addAnnualReminder(
      'partner-birthday',
      `${partner.name || 'Your partner'}'s birthday`,
      'A special day is coming up.',
      partner.birthday,
    );
  }
  if (partner?.anniversary) {
    addAnnualReminder(
      'partner-anniversary',
      'Your anniversary is coming up',
      'Make time to celebrate together.',
      partner.anniversary,
    );
  }

  const expense = Number(wealth?.dashboard?.monthlyExpense) || 0;
  const budget = Number(wealth?.monthlyBudget) || 0;
  if (budget > 0 && expense >= budget) {
    const trigger = dailyTrigger('09:00');
    if (trigger) {
      scheduled.push(
        notification(
          'wealth-budget',
          'Monthly spending budget reached',
          `You have spent ${formatMoney(expense)} of your ${formatMoney(budget)} budget. Net worth: ${formatMoney(wealth?.dashboard?.netWorth)}.`,
          trigger,
        ),
      );
    }
  }

  await Promise.all(
    scheduled.map(({ trigger, ...item }) => notifee.createTriggerNotification(item, trigger)),
  );
};

let pending = Promise.resolve();
export function syncReminderNotifications(options) {
  pending = pending.catch(() => {}).then(() => synchronize(options));
  return pending;
}
