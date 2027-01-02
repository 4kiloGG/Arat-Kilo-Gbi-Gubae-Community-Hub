import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import process from 'node:process';
import { mockDivisions, mockEvents, mockPosts } from '../data/events.js';
import { toEthiopianDate } from './ethiopianDate.js';
import {
  filterEvents,
  filterPosts,
  formatEventEthiopianDate,
  getPostDivision,
  partitionEventsByDate,
} from './events.js';

test('filters events by category only', () => {
  assert.deepEqual(filterEvents(mockEvents, { category: 'prayer' }).map(({ id }) => id),
    ['occurrence-prayer-01']);
});

test('filters posts by post kind and division relationship independently', () => {
  assert.deepEqual(filterPosts(mockPosts, { kind: 'announcement' }).map(({ id }) => id),
    ['post-announcement-01']);
  assert.deepEqual(filterPosts(mockPosts, { divisionId: 'division-community' }).map(({ id }) => id),
    ['post-announcement-01', 'post-volunteer-01']);
  assert.deepEqual(filterPosts(mockPosts, { kind: 'volunteer_call', divisionId: 'division-community' }),
    [mockPosts[2]]);
});

test('resolves a post division by id, not by display name or slug', () => {
  assert.equal(getPostDivision(mockPosts[0], mockDivisions), mockDivisions[2]);
  assert.equal(getPostDivision({ divisionId: 'community-service' }, mockDivisions), null);
});

test('every mock post resolves to an existing division', () => {
  for (const post of mockPosts) {
    assert.ok(getPostDivision(post, mockDivisions), `Missing division for ${post.id}`);
  }
});

test('classifies events on the Addis Ababa reference date as upcoming', () => {
  const events = [
    { id: 'yesterday', startsAt: '2027-01-01T23:59:00+03:00' },
    { id: 'today-earlier', startsAt: '2027-01-02T00:01:00+03:00' },
    { id: 'today-later', startsAt: '2027-01-02T23:59:00+03:00' },
    { id: 'tomorrow', startsAt: '2027-01-03T00:00:00+03:00' },
  ];
  const result = partitionEventsByDate(events, new Date('2027-01-02T18:00:00+03:00'));

  assert.deepEqual(result.past.map(({ id }) => id), ['yesterday']);
  assert.deepEqual(result.upcoming.map(({ id }) => id), [
    'today-earlier', 'today-later', 'tomorrow',
  ]);
});

test('keeps cancelled events in filtered results', () => {
  const cancelled = mockEvents.find(({ cancelled }) => cancelled);
  assert.ok(cancelled);
  assert.deepEqual(filterEvents(mockEvents, { category: cancelled.category }), [cancelled]);
});

test('applies combined post kind and division filters', () => {
  assert.deepEqual(
    filterPosts(mockPosts, { kind: 'volunteer_call', divisionId: 'division-education' }),
    [],
  );
  assert.deepEqual(
    filterPosts(mockPosts, { kind: 'course_ad', divisionId: 'division-education' }),
    [mockPosts[1]],
  );
});

test('rejects invalid reference dates, event timestamps, and formatted timestamps', () => {
  assert.throws(() => partitionEventsByDate([], new Date('invalid')), RangeError);
  assert.throws(() => partitionEventsByDate([{ startsAt: 'not-a-timestamp' }]), RangeError);
  assert.throws(() => formatEventEthiopianDate('not-a-timestamp'), RangeError);
});

test('formats an event date with the shared Ethiopian date helper', () => {
  assert.equal(formatEventEthiopianDate('2026-09-10T12:00:00+03:00'),
    toEthiopianDate(new Date(2026, 8, 10)).formatted);
});

test('classification and Ethiopian formatting are identical across runtime timezones', () => {
  const utilityUrl = new URL('./events.js', import.meta.url).href;
  const childScript = `
    const { partitionEventsByDate, formatEventEthiopianDate } = await import(${JSON.stringify(utilityUrl)});
    const events = [
      { id: 'previous', startsAt: '2027-01-01T23:59:00+03:00' },
      { id: 'same-day', startsAt: '2027-01-02T00:01:00+03:00' },
      { id: 'next', startsAt: '2027-01-03T00:00:00+03:00' },
    ];
    const { upcoming, past } = partitionEventsByDate(events, new Date('2027-01-02T18:00:00+03:00'));
    console.log(JSON.stringify({
      upcoming: upcoming.map(({ id }) => id),
      past: past.map(({ id }) => id),
      ethiopianDate: formatEventEthiopianDate('2026-09-10T00:30:00+03:00'),
    }));
  `;
  const results = ['UTC', 'America/Los_Angeles', 'Asia/Tokyo'].map((timezone) => {
    const child = spawnSync(process.execPath, ['--input-type=module', '--eval', childScript], {
      encoding: 'utf8',
      env: { ...process.env, TZ: timezone },
    });
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout.trim());
  });

  assert.deepEqual(results[1], results[0]);
  assert.deepEqual(results[2], results[0]);
  assert.deepEqual(results[0].past, ['previous']);
  assert.deepEqual(results[0].upcoming, ['same-day', 'next']);
  assert.equal(results[0].ethiopianDate, toEthiopianDate(new Date(2026, 8, 10)).formatted);
});
