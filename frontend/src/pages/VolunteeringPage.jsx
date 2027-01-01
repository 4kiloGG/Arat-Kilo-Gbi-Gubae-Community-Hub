import { useEffect, useState } from 'react';
import { getVolunteerOpportunitiesPage } from '../data/volunteerOpportunities';
import './VolunteeringPage.css';

const PAGE_SIZE = 4;

function formatDate(value) {
  if (!value) return 'Date to be announced';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date to be announced';

  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export default function VolunteeringPage() {
  const [filter, setFilter] = useState('all');
  const [opportunityPage, setOpportunityPage] = useState(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadOpportunities() {
      setIsLoading(true);
      setLoadError('');
      try {
        const result = await getVolunteerOpportunitiesPage(page, PAGE_SIZE);
        if (!cancelled) setOpportunityPage(result);
      } catch {
        if (!cancelled) setLoadError('Volunteer opportunities could not be loaded. Please try again later.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    loadOpportunities();
    return () => { cancelled = true; };
  }, [page]);

  const opportunities = opportunityPage?.items ?? [];
  const pageSize = opportunityPage?.pageSize ?? PAGE_SIZE;
  const total = opportunityPage?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);
  const openOpportunities = opportunities.filter((opportunity) => opportunity.status === 'open');
  const urgentCount = openOpportunities.filter((opportunity) => opportunity.urgent).length;
  const visibleOpportunities = filter === 'urgent'
    ? openOpportunities.filter((opportunity) => opportunity.urgent)
    : openOpportunities;

  return (
    <main id="main" className="volunteering-page">
      <section className="volunteering-intro">
        <p className="volunteering-eyebrow">Serve together · Grow together</p>
        <h1>Give your time.<br />Make a difference.</h1>
        <p className="volunteering-lede">
          Find a way to care for our community, support our neighbors, and put our faith into action.
        </p>
        <a className="volunteering-jump" href="#opportunities">Explore opportunities <span aria-hidden="true">↓</span></a>
        <div className="volunteering-verse" aria-label="Community service message">
          <span className="verse-mark" aria-hidden="true">“</span>
          <p>Small acts of service can bring hope and care to the people around us.</p>
          <span className="verse-rule" aria-hidden="true" />
          <span className="verse-caption">Our community, together</span>
        </div>
      </section>

      <section className="volunteering-list-section" id="opportunities">
        <div className="volunteering-section-heading">
          <div>
            <p className="volunteering-eyebrow">Find your place to help</p>
            <h2>Open opportunities</h2>
          </div>
          <p className="volunteering-count"><strong>{total}</strong> opportunities open</p>
        </div>

        {!isLoading && !loadError && urgentCount > 0 && (
          <aside className="urgent-notice" aria-label={`${urgentCount} urgent opportunities`}>
            <span className="urgent-icon" aria-hidden="true">!</span>
            <div><strong>Needed soon</strong><p>{urgentCount} opportunities need a few extra hands right away.</p></div>
            <button type="button" onClick={() => setFilter(filter === 'urgent' ? 'all' : 'urgent')}>
              {filter === 'urgent' ? 'Show all' : 'See urgent'} <span aria-hidden="true">→</span>
            </button>
          </aside>
        )}

        {isLoading ? (
          <div className="opportunity-state is-loading" role="status" aria-live="polite">
            <span className="loading-indicator" aria-hidden="true" />
            <div><h3>Finding ways to help</h3><p>Loading volunteer opportunities…</p></div>
          </div>
        ) : loadError ? (
          <div className="opportunity-state is-error" role="alert">
            <span className="state-symbol" aria-hidden="true">!</span>
            <div><h3>We couldn’t load opportunities</h3><p>{loadError}</p></div>
          </div>
        ) : openOpportunities.length === 0 ? (
          <div className="opportunity-state is-empty" role="status">
            <span className="state-symbol" aria-hidden="true">✳</span>
            <div><h3>No open opportunities right now</h3><p>Please check back soon for another way to serve.</p></div>
          </div>
        ) : visibleOpportunities.length === 0 ? (
          <div className="opportunity-state is-empty" role="status">
            <span className="state-symbol" aria-hidden="true">✳</span>
            <div><h3>No urgent opportunities on this page</h3><p>View all open opportunities to see other ways to help.</p></div>
          </div>
        ) : (
          <div className="opportunity-grid">
            {visibleOpportunities.map((opportunity, index) => (
              <article className={`opportunity-card${opportunity.urgent ? ' is-urgent' : ''}`} key={opportunity.id}>
                <div className="opportunity-card-top">
                  <span className="opportunity-number">0{index + 1}</span>
                  <div className="opportunity-card-badges">
                    {opportunity.urgent && <span className="opportunity-urgent"><span aria-hidden="true">✳</span> Urgent</span>}
                    <span className="open-label"><i /> Open</span>
                  </div>
                </div>
                <h3>{opportunity.title}</h3>
                <p className="opportunity-description">{opportunity.description || 'Join our community and lend a hand.'}</p>
                <div className="opportunity-details">
                  <p><span className="detail-icon" aria-hidden="true">◷</span><span>{formatDate(opportunity.startsAt)}</span></p>
                  {opportunity.location && <p><span className="detail-icon" aria-hidden="true">⌖</span><span>{opportunity.location}</span></p>}
                </div>
                <div className="opportunity-card-bottom">
                  {opportunity.capacity && <span>{opportunity.capacity} volunteer spots</span>}
                  <button className="opportunity-take-part" type="button">Take Part</button>
                </div>
              </article>
            ))}
          </div>
        )}
        {!isLoading && !loadError && totalPages > 1 && (
          <nav className="volunteering-pagination" aria-label="Volunteer opportunity pages">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                className={page === pageNumber ? 'is-current' : ''}
                aria-current={page === pageNumber ? 'page' : undefined}
                aria-label={`Page ${pageNumber}`}
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ))}
          </nav>
        )}
        <p className="volunteering-footnote">Interested in helping? Reach out to the community team after a gathering.</p>
      </section>
    </main>
  );
}
