import { useEffect, useState } from 'react';
import { mockAnnouncements, mockEvents } from '../data/events';
import { filterAnnouncements, filterEvents, getCalendarDate } from '../utils/eventFilters';

const eventCategories = [
  'prayer',
  'liturgy',
  'course',
  'tsiwa',
  'abnet',
  'journey',
  'graduation',
  'other',
];
const postKinds = ['announcement', 'course_ad', 'volunteer_call', 'incident', 'abnet'];

const dateTimeFormatter = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Africa/Addis_Ababa',
});

const dateFormatter = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeZone: 'Africa/Addis_Ababa',
});

const divisionNames = {
  'division-community-service': 'Community Service',
  'division-education': 'Education',
  'division-media': 'Media',
  'division-abnet': 'Abnet',
};
const announcementDivisions = [...new Set(mockAnnouncements.map(({ divisionId }) => divisionId))];

function formatDate(value, formatter) {
  if (!value) return 'Date to be announced';

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date to be announced' : formatter.format(date);
}

function formatLabel(value) {
  return value.replaceAll('_', ' ');
}

function getDivisionName(divisionId) {
  return divisionNames[divisionId] || formatLabel(divisionId.replace(/^division-/, ''));
}

export default function EventsPage() {
  const [eventPeriod, setEventPeriod] = useState('upcoming');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDivision, setSelectedDivision] = useState('all');
  const [selectedKind, setSelectedKind] = useState('all');
  const [eventsStatus, setEventsStatus] = useState('loading');
  const [announcementsStatus, setAnnouncementsStatus] = useState('loading');
  const [eventsLoadAttempt, setEventsLoadAttempt] = useState(0);
  const [announcementsLoadAttempt, setAnnouncementsLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    Promise.resolve()
      .then(() => {
        if (!Array.isArray(mockEvents)) throw new Error('Events fixture is unavailable.');
      })
      .then(() => {
        if (isCurrent) setEventsStatus('success');
      })
      .catch(() => {
        if (isCurrent) setEventsStatus('error');
      });

    return () => { isCurrent = false; };
  }, [eventsLoadAttempt]);

  useEffect(() => {
    let isCurrent = true;
    Promise.resolve()
      .then(() => {
        if (!Array.isArray(mockAnnouncements)) {
          throw new Error('Announcements fixture is unavailable.');
        }
      })
      .then(() => {
        if (isCurrent) setAnnouncementsStatus('success');
      })
      .catch(() => {
        if (isCurrent) setAnnouncementsStatus('error');
      });

    return () => { isCurrent = false; };
  }, [announcementsLoadAttempt]);

  const today = getCalendarDate(new Date().toISOString());
  const filteredEvents = filterEvents(mockEvents, {
    period: eventPeriod,
    category: selectedCategory,
    today,
  });
  const filteredAnnouncements = filterAnnouncements(mockAnnouncements, {
    division: selectedDivision,
    kind: selectedKind,
  });

  function retryEvents() {
    setEventsStatus('loading');
    setEventsLoadAttempt((attempt) => attempt + 1);
  }

  function retryAnnouncements() {
    setAnnouncementsStatus('loading');
    setAnnouncementsLoadAttempt((attempt) => attempt + 1);
  }

  return (
    <>
      <header className="events-page-header">
        <div className="container">
          <h1>Events and Announcements</h1>
          <p className="subtitle">Community gatherings, courses, and updates</p>
        </div>
      </header>

      <main id="main" className="container events-page">
        <section className="upcoming-section" aria-labelledby="events-title">
          <h2 id="events-title">Community Events</h2>
          <div
            className="tab-navigation events-filter-controls"
            role="group"
            aria-label="Filter events"
          >
            <button
              type="button"
              className={`tab-btn ${eventPeriod === 'upcoming' ? 'active' : ''}`}
              aria-pressed={eventPeriod === 'upcoming'}
              onClick={() => setEventPeriod('upcoming')}
            >
              Upcoming
            </button>
            <button
              type="button"
              className={`tab-btn ${eventPeriod === 'past' ? 'active' : ''}`}
              aria-pressed={eventPeriod === 'past'}
              onClick={() => setEventPeriod('past')}
            >
              Past
            </button>
            <label
              htmlFor="event-category"
              className="events-filter-field"
            >
              <span>Category</span>
              <select
                id="event-category"
                className="events-filter-select"
                value={selectedCategory}
                onChange={(event) => setSelectedCategory(event.target.value)}
              >
                <option value="all">All categories</option>
                {eventCategories.map((category) => (
                  <option value={category} key={category}>
                    {formatLabel(category)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="tab-btn"
              onClick={() => setSelectedCategory('all')}
              disabled={selectedCategory === 'all'}
            >
              Reset category
            </button>
          </div>

          {eventsStatus === 'loading' ? (
            <p className="reading-status" role="status">Loading events…</p>
          ) : eventsStatus === 'error' ? (
            <div className="reading-status" role="alert">
              <p>Events could not be loaded. Please try again.</p>
              <button type="button" className="tab-btn" onClick={retryEvents}>
                Retry events
              </button>
            </div>
          ) : mockEvents.length === 0 ? (
            <p className="reading-status" role="status">No events are available right now.</p>
          ) : filteredEvents.length > 0 ? (
            <div className="events-grid">
              {filteredEvents.map((event) => (
                <article className="event-card" key={event.id}>
                  <div className="event-content">
                    <p className="event-date">{formatDate(event.startsAt, dateTimeFormatter)}</p>
                    <h3>{event.title}</h3>
                    <p className="event-description">
                      Category: {formatLabel(event.category)}
                    </p>
                    <p className="event-description">
                      Location: {event.location || 'Location to be announced'}
                    </p>
                    <span
                      className="status-badge"
                      style={event.cancelled ? {
                        background: 'rgba(239, 68, 68, 0.12)',
                        color: '#fca5a5',
                        borderColor: 'rgba(239, 68, 68, 0.3)',
                      } : undefined}
                    >
                      {event.cancelled ? 'Cancelled' : 'Scheduled'}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="reading-status" role="status">
              No {eventPeriod} events match the selected filters. Try another category or reset the filter.
            </p>
          )}
        </section>

        <section className="upcoming-section" aria-labelledby="announcements-title">
          <h2 id="announcements-title">Announcements</h2>
          <div
            className="tab-navigation events-filter-controls"
            role="group"
            aria-label="Filter announcements"
          >
            <label
              htmlFor="announcement-division"
              className="events-filter-field"
            >
              <span>Division</span>
              <select
                id="announcement-division"
                className="events-filter-select"
                value={selectedDivision}
                onChange={(event) => setSelectedDivision(event.target.value)}
              >
                <option value="all">All divisions</option>
                {announcementDivisions.map((divisionId) => (
                  <option value={divisionId} key={divisionId}>
                    {getDivisionName(divisionId)}
                  </option>
                ))}
              </select>
            </label>
            <label
              htmlFor="announcement-kind"
              className="events-filter-field"
            >
              <span>Announcement type</span>
              <select
                id="announcement-kind"
                className="events-filter-select"
                value={selectedKind}
                onChange={(event) => setSelectedKind(event.target.value)}
              >
                <option value="all">All types</option>
                {postKinds.map((kind) => (
                  <option value={kind} key={kind}>
                    {formatLabel(kind)}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="tab-btn"
              onClick={() => {
                setSelectedDivision('all');
                setSelectedKind('all');
              }}
              disabled={selectedDivision === 'all' && selectedKind === 'all'}
            >
              Reset announcement filters
            </button>
          </div>

          {announcementsStatus === 'loading' ? (
            <p className="reading-status" role="status">Loading announcements…</p>
          ) : announcementsStatus === 'error' ? (
            <div className="reading-status" role="alert">
              <p>Announcements could not be loaded. Please try again.</p>
              <button type="button" className="tab-btn" onClick={retryAnnouncements}>
                Retry announcements
              </button>
            </div>
          ) : mockAnnouncements.length === 0 ? (
            <p className="reading-status" role="status">No announcements are available right now.</p>
          ) : filteredAnnouncements.length > 0 ? (
            <div className="events-grid">
              {filteredAnnouncements.map((announcement) => (
                <article className="event-card" key={announcement.id}>
                  <div className="event-content">
                    <p className="event-date">
                      Published {formatDate(announcement.publishedAt, dateFormatter)}
                    </p>
                    <h3>{announcement.title}</h3>
                    <p className="event-description">
                      Kind: {formatLabel(announcement.kind)}
                    </p>
                    <p className="event-description">
                      Division: {getDivisionName(announcement.divisionId)}
                    </p>
                    {announcement.body && (
                      <p className="event-description">{announcement.body}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="reading-status" role="status">
              No announcements match the selected filters. Try another division or type, or reset the filters.
            </p>
          )}
        </section>
      </main>
    </>
  );
}
