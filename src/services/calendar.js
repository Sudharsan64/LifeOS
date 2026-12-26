export const dayKey = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

export function validDate(value) {
  if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  return dayKey(date) === value;
}

// Older saved dates were annual by default.
export function occurrence(event, today = dayKey()) {
  if (!validDate(event.date)) return null;
  if (event.date >= today) return event.date;
  if (event.annual === false) return null;
  for (let year = Number(today.slice(0, 4)); year <= Number(today.slice(0, 4)) + 8; year++) {
    const candidate = year + event.date.slice(4);
    if (candidate >= today && validDate(candidate)) return candidate;
  }
  return null;
}

export function nextEvent(events = [], today = dayKey()) {
  return events
    .map((event) => ({ ...event, date: occurrence(event, today) }))
    .filter((event) => event.date)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}
