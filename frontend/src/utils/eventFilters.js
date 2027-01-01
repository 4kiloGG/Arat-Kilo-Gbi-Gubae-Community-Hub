const EVENT_TIME_ZONE = 'Africa/Addis_Ababa';

export function getCalendarDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: EVENT_TIME_ZONE,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value: partValue }) => [type, partValue]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function filterEvents(events, { period, category = 'all', today }) {
  return events.filter((event) => {
    const eventDate = getCalendarDate(event.startsAt);
    if (!eventDate || !today) return false;

    const matchesPeriod = period === 'upcoming' ? eventDate >= today : eventDate < today;
    const matchesCategory = category === 'all' || event.category === category;
    return matchesPeriod && matchesCategory;
  });
}

export function filterAnnouncements(announcements, { division = 'all', kind = 'all' }) {
  return announcements.filter((announcement) => {
    const matchesDivision = division === 'all' || announcement.divisionId === division;
    const matchesKind = kind === 'all' || announcement.kind === kind;
    return matchesDivision && matchesKind;
  });
}
