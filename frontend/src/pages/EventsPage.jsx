import { useEffect, useMemo, useState } from 'react';
import { mockDivisions, mockEvents, mockPosts } from '../data/events.js';
import {
  filterEvents,
  filterPosts,
  formatEventEthiopianDate,
  getPostDivision,
  partitionEventsByDate,
} from '../utils/events.js';
import './EventsPage.css';

const ALL = 'all';

const eventCategoryLabels = {
  prayer: 'Prayer',
  liturgy: 'Liturgy',
  course: 'Course',
  tsiwa: 'Tsiwa',
  abnet: 'Abnet',
  journey: 'Journey',
  graduation: 'Graduation',
  other: 'Other',
};

const postKindLabels = {
  announcement: 'Announcement',
  course_ad: 'Course',
  volunteer_call: 'Volunteer call',
  incident: 'Incident',
  abnet: 'Abnet',
};

const addisAbabaGregorianDate = new Intl.DateTimeFormat('en', {
  timeZone: 'Africa/Addis_Ababa',
  dateStyle: 'long',
});

function formatGregorianDate(value) {
  return addisAbabaGregorianDate.format(new Date(value));
}

function EventCard({ event }) {
  return (
    <article className={`events-card${event.cancelled ? ' events-card-cancelled' : ''}`}>
      <div className="events-card-topline">
        <span className="events-tag">{eventCategoryLabels[event.category] ?? event.category}</span>
        {event.cancelled && <span className="events-cancelled-badge">Cancelled</span>}
      </div>
      <h4>{event.title}</h4>
      <dl className="events-details">
        <div>
          <dt>Gregorian date</dt>
          <dd>{formatGregorianDate(event.startsAt)}</dd>
        </div>
        <div>
          <dt>Ethiopian date</dt>
          <dd>{formatEventEthiopianDate(event.startsAt)}</dd>
        </div>
        {event.location && (
          <div>
            <dt>Location</dt>
            <dd>{event.location}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

function PostCard({ post }) {
  const division = getPostDivision(post, mockDivisions);
  const publishedAt = post.publishedAt ?? post.createdAt;

  return (
    <article className="events-card announcement-card">
      <div className="events-card-topline">
        <span className="events-tag">{postKindLabels[post.kind] ?? post.kind}</span>
        <span className="announcement-division">{division?.name ?? 'Division unavailable'}</span>
      </div>
      <h4>{post.title}</h4>
      {post.body && <p className="announcement-body">{post.body}</p>}
      <p className="announcement-date">
        Published <time dateTime={publishedAt}>{formatGregorianDate(publishedAt)}</time>
      </p>
    </article>
  );
}

function EventList({ title, events, emptyMessage }) {
  return (
    <section className="events-list-section" aria-label={title}>
      <div className="events-list-heading">
        <h3>{title}</h3>
        <span>{events.length}</span>
      </div>
      {events.length ? (
        <div className="events-card-grid">
          {events.map((event) => <EventCard event={event} key={event.id} />)}
        </div>
      ) : (
        <p className="events-empty">{emptyMessage}</p>
      )}
    </section>
  );
}

export default function EventsPage({ simulateError = false }) {
  const [eventCategory, setEventCategory] = useState(ALL);
  const [postKind, setPostKind] = useState(ALL);
  const [divisionId, setDivisionId] = useState(ALL);
  const [loadStatus, setLoadStatus] = useState('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const loadingTimer = window.setTimeout(() => {
      setLoadStatus(simulateError && loadAttempt === 0 ? 'error' : 'loaded');
    }, 300);

    return () => window.clearTimeout(loadingTimer);
  }, [loadAttempt, simulateError]);

  function retryLoading() {
    setLoadStatus('loading');
    setLoadAttempt((attempt) => attempt + 1);
  }

  const { upcoming, past } = useMemo(() => (
    partitionEventsByDate(filterEvents(mockEvents, { category: eventCategory }))
  ), [eventCategory]);

  const filteredPosts = useMemo(() => (
    filterPosts(mockPosts, { kind: postKind, divisionId })
  ), [postKind, divisionId]);

  const categories = [...new Set(mockEvents.map(({ category }) => category))];
  const postKinds = [...new Set(mockPosts.map(({ kind }) => kind))];
  const divisions = [...mockDivisions].sort((left, right) => left.sortOrder - right.sortOrder);

  return (
    <main id="main" className="container events-page">
      <header className="events-hero">
        <p className="events-eyebrow">Community calendar</p>
        <h1>Events &amp; Announcements</h1>
        <p>Find upcoming gatherings, look back at past events, and read the latest notices from our divisions.</p>
      </header>

      {loadStatus === 'loading' && (
        <p className="events-load-message" role="status">Loading events and announcements...</p>
      )}
      {loadStatus === 'error' && (
        <div className="events-load-error" role="alert">
          <p>Events and announcements could not be loaded. Please try again.</p>
          <button className="events-retry-button" type="button" onClick={retryLoading}>Retry</button>
        </div>
      )}

      {loadStatus === 'loaded' && <>
      <section className="events-section" aria-labelledby="events-section-title">
        <div className="events-section-heading">
          <div>
            <p className="events-eyebrow">Gather together</p>
            <h2 id="events-section-title">Events</h2>
          </div>
          <label className="events-filter">
            <span>Event category</span>
            <select value={eventCategory} onChange={(event) => setEventCategory(event.target.value)}>
              <option value={ALL}>All categories</option>
              {categories.map((category) => (
                <option value={category} key={category}>{eventCategoryLabels[category] ?? category}</option>
              ))}
            </select>
          </label>
        </div>

        <EventList title="Upcoming" events={upcoming} emptyMessage="No upcoming events match this category." />
        <EventList title="Past events" events={past} emptyMessage="No past events match this category." />
      </section>

      <section className="events-section announcements-section" aria-labelledby="announcements-section-title">
        <div className="events-section-heading">
          <div>
            <p className="events-eyebrow">From our divisions</p>
            <h2 id="announcements-section-title">Announcements</h2>
          </div>
          <div className="announcements-filters">
            <label className="events-filter">
              <span>Announcement type</span>
              <select value={postKind} onChange={(event) => setPostKind(event.target.value)}>
                <option value={ALL}>All types</option>
                {postKinds.map((kind) => (
                  <option value={kind} key={kind}>{postKindLabels[kind] ?? kind}</option>
                ))}
              </select>
            </label>
            <label className="events-filter">
              <span>Division</span>
              <select value={divisionId} onChange={(event) => setDivisionId(event.target.value)}>
                <option value={ALL}>All divisions</option>
                {divisions.map((division) => (
                  <option value={division.id} key={division.id}>{division.name}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filteredPosts.length ? (
          <div className="events-card-grid">
            {filteredPosts.map((post) => <PostCard post={post} key={post.id} />)}
          </div>
        ) : (
          <p className="events-empty">No announcements match these filters.</p>
        )}
      </section>
      </>}
    </main>
  );
}
