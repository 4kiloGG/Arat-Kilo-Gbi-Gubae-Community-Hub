import test from 'node:test';
import assert from 'node:assert/strict';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import { formatAnnouncementDateLabel, formatEventDateLabel } from './eventDateLabels.js';

test('event labels use the Ethiopian date and Addis Ababa event time', () => {
  assert.equal(
    formatEventDateLabel('2027-01-09T21:05:00Z'),
    'ጥር 2፣ 2019 ዓ.ም · 12:05 AM',
  );
});

test('announcement labels use the Ethiopian publication date', () => {
  assert.equal(
    formatAnnouncementDateLabel('2027-01-09T21:00:00Z'),
    'ጥር 2፣ 2019 ዓ.ም',
  );
});

test('timestamps around Addis Ababa midnight receive their local Ethiopian dates', () => {
  assert.equal(
    formatAnnouncementDateLabel('2027-01-09T20:59:00Z'),
    'ጥር 1፣ 2019 ዓ.ም',
  );
  assert.equal(
    formatAnnouncementDateLabel('2027-01-09T21:00:00Z'),
    'ጥር 2፣ 2019 ዓ.ም',
  );
});

test('Ethiopian date and Addis time stay paired when the host timezone differs', () => {
  const result = spawnSync(process.execPath, [
    '--input-type=module',
    '-e',
    "import { formatEventDateLabel } from './src/utils/eventDateLabels.js'; console.log(formatEventDateLabel('2027-01-09T21:05:00Z'));",
  ], {
    encoding: 'utf8',
    env: { ...process.env, TZ: 'America/Los_Angeles' },
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), 'ጥር 2፣ 2019 ዓ.ም · 12:05 AM');
});
