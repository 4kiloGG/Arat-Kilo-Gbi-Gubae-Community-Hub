import { useEffect, useState } from 'react';

import { getVolunteerOpportunitiesPage } from '../services/api';
import './VolunteeringPage.css';

const PAGE_SIZE = 12;

function formatDate(value) {
  if (!value) return null;
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function VolunteeringPage() {
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const urgentOnly = !showAll;
  const requestKey = `${page}:${urgentOnly}`;
  const [requestState, setRequestState] = useState(null);
  const loading = requestState?.key !== requestKey;
  const error = requestState?.key === requestKey ? requestState.error : '';
  const results = requestState?.key === requestKey ? requestState.results : null;

  useEffect(() => {
    let isCurrentRequest = true;

    getVolunteerOpportunitiesPage(page, PAGE_SIZE, urgentOnly)
      .then((response) => {
        if (isCurrentRequest) {
          setRequestState({ key: requestKey, results: response, error: '' });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequestState({
            key: requestKey,
            results: null,
            error: requestError instanceof Error
              ? requestError.message
              : 'Unable to load volunteer opportunities.',
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [page, requestKey, urgentOnly]);

  const opportunities = results?.items ?? [];
  const total = results?.total ?? 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);

  function toggleListing() {
    setPage(1);
    setShowAll((current) => !current);
  }

  return (
    <main id="main" className="container volunteering-page">
      <header className="volunteering-hero">
        <p className="volunteering-eyebrow">Serve the community</p>
        <h1>Give your time</h1>
        <p>
          Find a way to support the Gibi Gubae community. Urgent opportunities are shown
          first; choose to see all open opportunities whenever you like.
        </p>
        <button className="volunteering-toggle" type="button" onClick={toggleListing}>
          {showAll ? 'Show urgent only' : 'See all opportunities'}
        </button>
      </header>

      <section className="volunteering-results" aria-labelledby="volunteering-results-title">
        <div className="volunteering-results-heading">
          <div>
            <p className="volunteering-eyebrow">
              {showAll ? 'All open opportunities' : 'Priority opportunities'}
            </p>
            <h2 id="volunteering-results-title">
              {showAll ? 'All open opportunities' : 'Urgent opportunities'}
            </h2>
          </div>
          {!loading && !error && (
            <p className="volunteering-count" aria-live="polite">
              {total} {total === 1 ? 'opportunity' : 'opportunities'}
            </p>
          )}
        </div>

        {loading && <p className="volunteering-message" role="status">Loading opportunities…</p>}
        {error && <p className="volunteering-message volunteering-error" role="alert">{error}</p>}
        {!loading && !error && opportunities.length === 0 && (
          <p className="volunteering-message">
            {showAll
              ? 'There are no open volunteer opportunities right now.'
              : 'There are no urgent opportunities right now. You can see all open opportunities instead.'}
          </p>
        )}

        {!loading && !error && opportunities.length > 0 && (
          <div className="volunteering-grid">
            {opportunities.map((opportunity) => {
              const date = formatDate(opportunity.startsAt);
              return (
                <article className="volunteering-card" key={opportunity.id}>
                  <div className="volunteering-card-heading">
                    <h3>{opportunity.title}</h3>
                    {opportunity.urgent && <span className="volunteering-badge">Urgent</span>}
                  </div>
                  {opportunity.description && <p>{opportunity.description}</p>}
                  <dl>
                    {date && (
                      <div>
                        <dt>When</dt>
                        <dd><time dateTime={opportunity.startsAt}>{date}</time></dd>
                      </div>
                    )}
                    {opportunity.location && (
                      <div>
                        <dt>Where</dt>
                        <dd>{opportunity.location}</dd>
                      </div>
                    )}
                    {opportunity.capacity != null && (
                      <div>
                        <dt>Places</dt>
                        <dd>{opportunity.capacity}</dd>
                      </div>
                    )}
                  </dl>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && pageCount > 1 && (
          <nav className="volunteering-pagination" aria-label="Volunteer opportunities pages">
            <button
              type="button"
              className="volunteering-page-button"
              disabled={page === 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {pageCount}</span>
            <button
              type="button"
              className="volunteering-page-button"
              disabled={page >= pageCount}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </section>
    </main>
  );
}
