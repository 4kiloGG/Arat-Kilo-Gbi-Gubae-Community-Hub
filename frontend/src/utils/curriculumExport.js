export function curriculumRows(items) {
    return items.map((item) => ({
        'Schedule #': item.scheduleNumber,
        Date: item.date ?? '',
        Week: item.weekNumber,
        'Reading day': item.dayNumber ?? '',
        Weekday: item.weekday,
        Passage: item.passage,
        'Verse count': item.isRestDay ? '' : (item.verseCount ?? ''),
        'Rest / catch-up day': item.isRestDay ? 'Yes' : 'No',
    }));
}

export function getReadingForDate(items, targetDate) {
    return items.find((item) => item.date === targetDate) || null;
}

export function safeExternalUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' ? url.href : null;
    } catch {
        return null;
    }
}

function fileStem(plan) {
    return `${plan.testament}-testament-curriculum`;
}

export async function downloadCurriculumExcel(plan, items) {
    const XLSX = await import('xlsx');
    const workbook = await buildCurriculumWorkbook(plan, items, XLSX);
    XLSX.writeFile(workbook, `${fileStem(plan)}.xlsx`);
}

export async function buildCurriculumWorkbook(plan, items, providedXlsx) {
    const XLSX = providedXlsx || await import('xlsx');
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(curriculumRows(items));
    sheet['!cols'] = [
        { wch: 13 }, { wch: 14 }, { wch: 9 }, { wch: 14 },
        { wch: 18 }, { wch: 42 }, { wch: 12 }, { wch: 22 },
    ];
    items.forEach((item, index) => {
        const target = safeExternalUrl(item.linkUrl);
        const passageCell = sheet[XLSX.utils.encode_cell({ r: index + 1, c: 5 })];
        if (target && passageCell) passageCell.l = { Target: target, Tooltip: 'Open reading' };
    });
    XLSX.utils.book_append_sheet(workbook, sheet, plan.testament === 'old' ? 'Old Testament' : 'New Testament');
    return workbook;
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[character]);
}

export function buildCurriculumPrintHtml(plan, items) {
    const testament = plan.testament === 'old' ? 'Old Testament' : 'New Testament';
    const rows = curriculumRows(items).map((row, index) => {
        const item = items[index];
        const href = safeExternalUrl(item.linkUrl);
        const passage = href
            ? `<a href="${escapeHtml(href)}">${escapeHtml(item.passage)}</a>`
            : escapeHtml(item.passage);
        return `
        <tr class="${item.isRestDay ? 'rest-day' : ''}">
            <td>${escapeHtml(row['Schedule #'])}</td>
            <td>${escapeHtml(row.Date || '—')}</td>
            <td>${escapeHtml(row.Week)}</td>
            <td>${escapeHtml(row['Reading day'] || '—')}</td>
            <td>${escapeHtml(row.Weekday)}</td>
            <td>${passage}</td>
            <td>${escapeHtml(row['Verse count'] || '—')}</td>
            <td>${escapeHtml(row['Rest / catch-up day'])}</td>
        </tr>`;
    }).join('');

    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(testament)} curriculum</title>
<style>
    @page { size: A4 landscape; margin: 12mm; }
    body { color: #202020; font-family: "Nyala", "Noto Sans Ethiopic", "Abyssinica SIL", sans-serif; }
    h1 { margin-bottom: 0.2rem; font-size: 22pt; }
    p { margin-top: 0; color: #555; }
    table { width: 100%; border-collapse: collapse; font-size: 9pt; }
    th, td { border: 1px solid #888; padding: 5px 7px; text-align: left; }
    th { background: #eee; }
    a { color: #145da0; }
    .rest-day { color: #555; font-style: italic; }
    tr { break-inside: avoid; }
</style></head><body>
<h1>${escapeHtml(testament)} curriculum — ${escapeHtml(plan.title)}</h1>
<p>Complete reading schedule, including rest and catch-up days.</p>
<table><thead><tr><th>Schedule #</th><th>Date</th><th>Week</th><th>Reading day</th><th>Weekday</th><th>Passage</th><th>Verses</th><th>Rest / catch-up</th></tr></thead>
<tbody>${rows}</tbody></table></body></html>`;
}

export function openCurriculumPdf(plan, items) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return false;
    printWindow.addEventListener('load', () => {
        printWindow.focus();
        printWindow.print();
    }, { once: true });
    printWindow.document.open();
    printWindow.document.write(buildCurriculumPrintHtml(plan, items));
    printWindow.document.close();
    return true;
}
