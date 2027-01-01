import test from 'node:test';
import assert from 'node:assert/strict';
import { filterAnnouncements, filterEvents, getCalendarDate } from './eventFilters.js';

const today = '2027-01-10';
const events = [
  { id: 'past', startsAt: '2027-01-09T23:59:00+03:00', category: 'prayer' },
  { id: 'today-early', startsAt: '2027-01-10T00:00:00+03:00', category: 'prayer' },
  { id: 'today-late', startsAt: '2027-01-10T23:59:00+03:00', category: 'course' },
  { id: 'future', startsAt: '2027-01-11T00:00:00+03:00', category: 'course' },
];

const announcements = [
  { id: 'education-course', divisionId: 'division-education', kind: 'course_ad' },
  { id: 'education-call', divisionId: 'division-education', kind: 'volunteer_call' },
  { id: 'media-course', divisionId: 'division-media', kind: 'course_ad' },
];

test('upcoming events include today and future calendar dates', () => {
  assert.deepEqual(
    filterEvents(events, { period: 'upcoming', today }).map(({ id }) => id),
    ['today-early', 'today-late', 'future'],
  );
});

test('past events include only dates before today', () => {
  assert.deepEqual(
    filterEvents(events, { period: 'past', today }).map(({ id }) => id),
    ['past'],
  );
});

test('events at both ends of today remain upcoming by calendar date', () => {
  const todayEvents = events.filter(({ id }) => id.startsWith('today-'));

  assert.deepEqual(
    filterEvents(todayEvents, { period: 'upcoming', today }).map(({ id }) => id),
    ['today-early', 'today-late'],
  );
  assert.deepEqual(filterEvents(todayEvents, { period: 'past', today }), []);
});

test('event category filter narrows the selected period', () => {
  assert.deepEqual(
    filterEvents(events, { period: 'upcoming', category: 'course', today }).map(({ id }) => id),
    ['today-late', 'future'],
  );
});

test('calendar dates use the Addis Ababa date boundary', () => {
  assert.equal(getCalendarDate('2027-01-09T21:00:00Z'), '2027-01-10');
});

test('announcement division filter matches division id', () => {
  assert.deepEqual(
    filterAnnouncements(announcements, { division: 'division-education' }).map(({ id }) => id),
    ['education-course', 'education-call'],
  );
});

test('announcement kind filter matches post kind', () => {
  assert.deepEqual(
    filterAnnouncements(announcements, { kind: 'course_ad' }).map(({ id }) => id),
    ['education-course', 'media-course'],
  );
});

test('announcement division and kind filters combine', () => {
  assert.deepEqual(
    filterAnnouncements(announcements, {
      division: 'division-education',
      kind: 'course_ad',
    }).map(({ id }) => id),
    ['education-course'],
  );
});
