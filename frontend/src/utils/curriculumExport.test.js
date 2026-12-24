import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { buildCurriculumPrintHtml, buildCurriculumWorkbook, curriculumRows, getReadingForDate, safeExternalUrl } from './curriculumExport.js';

const plan = { testament: 'new', title: 'ሐዲስ ኪዳን' };
const items = [
    {
        scheduleNumber: 34,
        date: '2026-12-24',
        weekNumber: 6,
        dayNumber: 34,
        weekday: 'አርብ',
        passage: 'ሉቃስ 1',
        linkUrl: 'https://example.org/luke-1',
        verseCount: 80,
        isRestDay: false,
    },
    {
        scheduleNumber: 35,
        date: '2026-12-25',
        weekNumber: 6,
        dayNumber: null,
        weekday: 'እሁድ',
        passage: 'የእረፍትና የማካካሻ ቀን',
        verseCount: 0,
        isRestDay: true,
    },
];

test('curriculum rows preserve reading metadata and rest days', () => {
    const rows = curriculumRows(items);

    assert.equal(rows[0].Passage, 'ሉቃስ 1');
    assert.equal(rows[0].Date, '2026-12-24');
    assert.equal(rows[0]['Verse count'], 80);
    assert.equal(rows[1]['Rest / catch-up day'], 'Yes');
    assert.equal(rows[1]['Reading day'], '');
    assert.equal(rows[1]['Verse count'], '');
});

test('daily reading selection advances by the assigned schedule date', () => {
    assert.equal(getReadingForDate(items, '2026-12-24').passage, 'ሉቃስ 1');
    assert.equal(getReadingForDate(items, '2026-12-25').isRestDay, true);
    assert.equal(getReadingForDate(items, '2026-12-26'), null);
});

test('only HTTPS reading URLs become external links', () => {
    assert.equal(safeExternalUrl('https://example.org/read'), 'https://example.org/read');
    assert.equal(safeExternalUrl('javascript:alert(1)'), null);
    assert.equal(safeExternalUrl(null), null);
});

test('print document escapes input and retains Amharic curriculum text', () => {
    const html = buildCurriculumPrintHtml({ ...plan, title: '<script>bad</script>' }, items);

    assert.match(html, /&lt;script&gt;bad&lt;\/script&gt;/);
    assert.match(html, /ሉቃስ 1/);
    assert.match(html, /href="https:\/\/example\.org\/luke-1"/);
    assert.match(html, /የእረፍትና የማካካሻ ቀን/);
    assert.match(html, /A4 landscape/);
});

test('Excel workbook contains a named sheet and the full Amharic schedule', async () => {
    const workbook = await buildCurriculumWorkbook(plan, items, XLSX);
    const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
    const savedWorkbook = XLSX.read(bytes, { type: 'buffer' });
    const rows = XLSX.utils.sheet_to_json(savedWorkbook.Sheets['New Testament']);

    assert.deepEqual(savedWorkbook.SheetNames, ['New Testament']);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].Passage, 'ሉቃስ 1');
    assert.equal(rows[1]['Rest / catch-up day'], 'Yes');
    const passageCell = savedWorkbook.Sheets['New Testament'].F2;
    assert.equal(passageCell.l.Target, 'https://example.org/luke-1');
});
