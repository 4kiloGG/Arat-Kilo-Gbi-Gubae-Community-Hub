import { useEffect, useState } from 'react';
import bibleStudyQuote from '../assets/bible-study.png';
import { getReadingPlanItems, getReadingPlans } from '../services/api';
import { downloadCurriculumExcel, getReadingForDate, openCurriculumPdf, safeExternalUrl } from '../utils/curriculumExport';
import { updateExpandedPlans } from '../utils/curriculumState';

const telegramChannels = {
    old: 'https://t.me/gibi_gubae_bible',
    new: 'https://t.me/gibi_gubae_bible',
};

function groupByWeek(items) {
    const weeks = new Map();
    for (const item of items) {
        if (!weeks.has(item.weekNumber)) weeks.set(item.weekNumber, []);
        weeks.get(item.weekNumber).push(item);
    }
    return [...weeks.entries()];
}

function localDateIso() {
    const today = new Date();
    return [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
}

export default function BibleStudyPage() {
    const [plans, setPlans] = useState([]);
    const [itemsByPlan, setItemsByPlan] = useState({});
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [expandedPlanIds, setExpandedPlanIds] = useState([]);
    const [exportError, setExportError] = useState('');
    const [today, setToday] = useState(localDateIso);

    useEffect(() => {
        const dateRefresh = window.setInterval(() => setToday(localDateIso()), 60_000);
        return () => window.clearInterval(dateRefresh);
    }, []);

    useEffect(() => {
        let cancelled = false;
        async function loadCurricula() {
            try {
                const availablePlans = await getReadingPlans();
                const itemLists = await Promise.all(
                    availablePlans.map(async (plan) => [plan.id, await getReadingPlanItems(plan.id)]),
                );
                if (!cancelled) {
                    setPlans(availablePlans);
                    setItemsByPlan(Object.fromEntries(itemLists));
                }
            } catch {
                if (!cancelled) setLoadError('Reading schedules could not be loaded. Please try again later.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        loadCurricula();
        return () => { cancelled = true; };
    }, []);

    function setPlanExpanded(planId, isExpanded) {
        setExpandedPlanIds((current) => updateExpandedPlans(current, planId, isExpanded));
    }

    function savePdf(plan, items) {
        const opened = openCurriculumPdf(plan, items);
        setExportError(opened ? '' : 'Allow pop-ups to print or save the curriculum as a PDF.');
    }

    async function saveExcel(plan, items) {
        try {
            await downloadCurriculumExcel(plan, items);
            setExportError('');
        } catch {
            setExportError('The Excel download could not be created. Please try again.');
        }
    }

    return (
        <>
            <header>
                <div className="container">
                    <h1>Bible Study Curriculum</h1>
                    <p className="subtitle">Structured spiritual growth through the Holy Scriptures and Church tradition</p>
                </div>
            </header>

            <main id="main" className="container bible-study-page">
                <figure className="bible-study-quote">
                    <img src={bibleStudyQuote} alt="Saint Jerome writing with the quote: Ignorance of Scripture is ignorance of Christ." />
                </figure>

                <section className="daily-reading-section" aria-labelledby="daily-reading-title">
                    <h2 id="daily-reading-title">Today’s reading</h2>
                    <p className="reading-status">Current place in each Testament curriculum</p>
                    {loading && <p className="reading-status">Loading today’s readings…</p>}
                    {loadError && <p className="reading-status" role="alert">{loadError}</p>}
                    {!loading && !loadError && plans.length === 0 && (
                        <p className="reading-status">No reading schedules are available yet.</p>
                    )}
                    <div className="daily-reading-grid">
                        {plans.map((plan) => {
                            const reading = getReadingForDate(itemsByPlan[plan.id] || [], today);
                            const readingLink = safeExternalUrl(reading?.linkUrl);
                            return (
                                <article className="daily-reading-card feature-card" key={plan.testament}>
                                    <span className="year-label">
                                        {plan.testament === 'old' ? 'Old Testament' : 'New Testament'}
                                    </span>
                                    {reading ? (
                                        <>
                                            <h3>
                                                {reading.isRestDay ? 'Rest / catch-up day' : readingLink ? (
                                                    <a href={readingLink} target="_blank" rel="noopener noreferrer">
                                                        {reading.passage}
                                                    </a>
                                                ) : reading.passage}
                                            </h3>
                                            {reading.isRestDay && <p className="daily-reading-passage">{reading.passage}</p>}
                                            <p className="reading-plan-meta">
                                                Week {reading.weekNumber}{reading.dayNumber ? ` · Day ${reading.dayNumber}` : ''}
                                                {!reading.isRestDay && reading.verseCount != null ? ` · ${reading.verseCount} verses` : ''}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="daily-reading-passage">
                                            {loading ? 'Loading today’s reading…' : 'No reading is scheduled for today.'}
                                        </p>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>

                <section className="reading-plans-section" aria-live="polite">
                    <h2>Reading schedules</h2>
                    {loading && <p className="reading-status">Loading reading schedules…</p>}
                    {loadError && <p className="reading-status" role="alert">{loadError}</p>}
                    {!loading && !loadError && plans.length === 0 && (
                        <p className="reading-status">No reading schedules are available yet.</p>
                    )}
                    {exportError && <p className="reading-status" role="alert">{exportError}</p>}
                    <div className="reading-plans-grid">
                        {plans.map((plan) => {
                            const items = itemsByPlan[plan.id] || [];
                            const weeks = groupByWeek(items);
                            const restDays = items.filter((item) => item.isRestDay).length;
                            const expanded = expandedPlanIds.includes(plan.id);
                            return (
                                <article key={plan.id} className="reading-plan-card feature-card">
                                    <header className="reading-plan-header">
                                        <span className="year-label">
                                            {plan.testament === 'old' ? 'Old Testament' : 'New Testament'}
                                        </span>
                                        <h2 className="curriculum-title">{plan.title}</h2>
                                        <p className="reading-plan-meta">
                                            {items.length} schedule days · {weeks.length} weeks
                                            {restDays > 0 ? ` · ${restDays} rest and catch-up days` : ''}
                                        </p>
                                        <div className="reading-plan-actions">
                                            <button type="button" onClick={() => saveExcel(plan, items)} disabled={!items.length}>
                                                Download Excel
                                            </button>
                                            <button type="button" onClick={() => savePdf(plan, items)} disabled={!items.length}>
                                                Save as PDF
                                            </button>
                                            <a
                                                className="telegram-curriculum-link"
                                                href={telegramChannels[plan.testament]}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                Join {plan.testament === 'old' ? 'Old' : 'New'} Testament on Telegram
                                            </a>
                                            {!expanded && (
                                                <button
                                                    type="button"
                                                    className="view-schedule-button"
                                                    aria-expanded="false"
                                                    aria-controls={`reading-schedule-${plan.id}`}
                                                    onClick={() => setPlanExpanded(plan.id, true)}
                                                >
                                                    View schedule
                                                </button>
                                            )}
                                            {expanded && (
                                                <button
                                                    type="button"
                                                    className="view-schedule-button"
                                                    aria-expanded="true"
                                                    aria-controls={`reading-schedule-${plan.id}`}
                                                    onClick={() => setPlanExpanded(plan.id, false)}
                                                >
                                                    Hide schedule
                                                </button>
                                            )}
                                        </div>
                                    </header>
                                    {expanded && (
                                        <div className="reading-weeks" id={`reading-schedule-${plan.id}`}>
                                            {weeks.map(([weekNumber, weekItems]) => (
                                                <details key={weekNumber} className="reading-week">
                                                    <summary>Week {weekNumber}</summary>
                                                    <ol>
                                                        {weekItems.map((item) => (
                                                            <li key={item.id} className={item.isRestDay ? 'reading-rest-day' : ''}>
                                                                <span className="reading-day-label">
                                                                    {item.isRestDay ? 'Rest / catch-up' : `Day ${item.dayNumber}`}
                                                                </span>
                                                                <time className="reading-date" dateTime={item.date || undefined}>{item.date || '—'}</time>
                                                                <span className="reading-weekday">{item.weekday}</span>
                                                                <span className="reading-passage">
                                                                    {safeExternalUrl(item.linkUrl) ? (
                                                                        <a href={safeExternalUrl(item.linkUrl)} target="_blank" rel="noopener noreferrer">
                                                                            {item.passage}
                                                                        </a>
                                                                    ) : item.passage}
                                                                </span>
                                                                {!item.isRestDay && item.verseCount != null && (
                                                                    <span className="reading-verse-count">{item.verseCount} verses</span>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ol>
                                                </details>
                                            ))}
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>

                <style>{`
                    .bible-study-quote { max-width: 960px; margin: 2rem auto; }
                    .bible-study-quote img { display: block; width: 100%; height: auto; border-radius: 16px; }
                    .daily-reading-section, .reading-plans-section { margin: 2rem 0 3rem; }
                    .daily-reading-section > h2, .reading-plans-section > h2 { color: var(--primary-light); }
                    .daily-reading-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; margin-top: 1.25rem; }
                    .daily-reading-card, .reading-plan-card { padding: 1.5rem 2rem; }
                    .daily-reading-card h3 { margin: 0.5rem 0; color: var(--primary-light); font-size: 1.5rem; }
                    .daily-reading-card h3 a, .reading-passage a { color: inherit; }
                    .daily-reading-passage { font-size: 1.1rem; }
                    .reading-status, .reading-plan-meta { color: var(--text-dim); }
                    .reading-plans-grid { display: grid; grid-template-columns: 1fr; gap: 1.5rem; margin-top: 1.5rem; }
                    .reading-plan-header > h2 { margin: 0.5rem 0; }
                    .reading-plan-actions { display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 1rem; }
                    .reading-plan-actions button { border: 1px solid var(--primary); border-radius: 8px; padding: 0.55rem 0.8rem; color: var(--primary-light); background: rgba(193, 155, 74, 0.08); cursor: pointer; font: inherit; }
                    .telegram-curriculum-link { display: inline-flex; align-items: center; border: 1px solid #329ed1; border-radius: 8px; padding: 0.55rem 0.8rem; color: #9bdcff; background: rgba(50, 158, 209, 0.1); text-decoration: none; font: inherit; }
                    .telegram-curriculum-link:hover { background: rgba(50, 158, 209, 0.2); }
                    .reading-plan-actions button:hover:not(:disabled) { background: rgba(193, 155, 74, 0.2); }
                    .reading-plan-actions button:disabled { opacity: 0.5; cursor: not-allowed; }
                    .reading-plan-actions .view-schedule-button { color: #fff; background: var(--primary); }
                    .reading-weeks { margin-top: 1.5rem; border-top: 1px solid rgba(193, 155, 74, 0.25); }
                    .reading-week { padding: 1rem 0; border-bottom: 1px solid rgba(193, 155, 74, 0.18); }
                    .reading-week > summary { cursor: pointer; color: var(--primary-light); font-weight: 700; }
                    .reading-week ol { list-style: none; padding: 0; margin: 0.8rem 0 0; }
                    .reading-week li { display: grid; grid-template-columns: 6rem 7rem 6rem 1fr auto; gap: 0.75rem; padding: 0.65rem 0; border-top: 1px solid rgba(255,255,255,0.06); }
                    .reading-day-label { font-weight: 700; }
                    .reading-weekday, .reading-verse-count { color: var(--text-dim); }
                    .reading-rest-day .reading-passage { color: var(--text-dim); font-style: italic; }
                    @media (min-width: 992px) { .reading-plans-grid { grid-template-columns: repeat(2, 1fr); } }
                    @media (max-width: 640px) {
                        .daily-reading-grid { grid-template-columns: 1fr; }
                        .daily-reading-card, .reading-plan-card { padding: 1.25rem; }
                        .reading-week li { grid-template-columns: 1fr auto; gap: 0.35rem 0.75rem; }
                        .reading-weekday { grid-column: 1; }
                        .reading-date { grid-column: 2; grid-row: 1 / span 2; }
                        .reading-passage { grid-column: 1 / -1; }
                        .reading-verse-count { grid-column: 2; grid-row: 1 / span 2; }
                    }
                `}</style>
            </main>
        </>
    );
}
