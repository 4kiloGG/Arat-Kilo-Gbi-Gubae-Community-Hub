import { toEthiopianDate } from './ethiopianDate.js';

const ALL = 'all';
const CALENDAR_TIME_ZONE = 'Africa/Addis_Ababa';
const calendarDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: CALENDAR_TIME_ZONE,
  calendar: 'gregory',
  numberingSystem: 'latn',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function addisAbabaDateParts(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date supplied');

  const parts = Object.fromEntries(
    calendarDateFormatter.formatToParts(date).map(({ type, value: partValue }) => [type, partValue]),
  );
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

function dateKey({ year, month, day }) {
  return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function dateForLocalCalendarHelper({ year, month, day }) {
  // The shared helper reads local Date fields. Build those fields from Addis Ababa
  // date parts so its result is independent of the machine's timezone.
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date;
}

/** Match event categories without coupling them to announcement post kinds. */
export function filterEvents(events, { category = ALL } = {}) {
  return events.filter((event) => category === ALL || event.category === category);
}

/** Filter announcements by their own kind and divisionId relationship. */
export function filterPosts(posts, { kind = ALL, divisionId = ALL } = {}) {
  return posts.filter((post) => (
    (kind === ALL || post.kind === kind)
    && (divisionId === ALL || post.divisionId === divisionId)
  ));
}

/** Events on the reference calendar date are upcoming, regardless of time. */
export function partitionEventsByDate(events, referenceDate = new Date()) {
  const referenceKey = dateKey(addisAbabaDateParts(referenceDate));
  const upcoming = [];
  const past = [];

  for (const event of events) {
    const eventKey = dateKey(addisAbabaDateParts(event.startsAt));
    (eventKey >= referenceKey ? upcoming : past).push(event);
  }

  return { upcoming, past };
}

/** Format an API timestamp as an Ethiopian date in the Addis Ababa timezone. */
export function formatEventEthiopianDate(startsAt) {
  return toEthiopianDate(dateForLocalCalendarHelper(addisAbabaDateParts(startsAt))).formatted;
}

/** Resolve a post's division using the contract's divisionId relationship. */
export function getPostDivision(post, divisions) {
  return divisions.find((division) => division.id === post.divisionId) ?? null;
}
