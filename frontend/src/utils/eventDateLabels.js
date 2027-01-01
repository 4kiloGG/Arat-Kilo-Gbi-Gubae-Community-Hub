import { getCalendarDate } from './eventFilters.js';
import { formatEthiopianDate } from './ethiopianDate.js';

const addisTimeFormatter = new Intl.DateTimeFormat('en', {
  timeStyle: 'short',
  timeZone: 'Africa/Addis_Ababa',
});

function getEthiopianAddisDate(value) {
  if (!value) return null;

  const timestamp = new Date(value);
  if (Number.isNaN(timestamp.getTime())) return null;

  const calendarDate = getCalendarDate(timestamp);
  if (!calendarDate) return null;

  const [year, month, day] = calendarDate.split('-').map(Number);
  return {
    label: formatEthiopianDate(new Date(year, month - 1, day)),
    timestamp,
  };
}

export function formatEventDateLabel(value) {
  const formatted = getEthiopianAddisDate(value);
  if (!formatted) return 'Date to be announced';

  return `${formatted.label} · ${addisTimeFormatter.format(formatted.timestamp)}`;
}

export function formatAnnouncementDateLabel(value) {
  return getEthiopianAddisDate(value)?.label ?? 'Date to be announced';
}
