import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import EventsPage from './EventsPage';

describe('EventsPage', () => {
  it('shows a loading state before successfully displaying the mock data', async () => {
    render(<EventsPage />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading events and announcements');
    expect(await screen.findByText('Weekly Prayer Gathering')).toBeInTheDocument();
    expect(screen.getByText('Community Gathering Notice')).toBeInTheDocument();
  });

  it('shows event dates, cancellation status, announcement details, and division names', async () => {
    render(<EventsPage />);

    await screen.findByText('Weekly Prayer Gathering');
    expect(screen.getByRole('heading', { name: 'Events & Announcements' })).toBeInTheDocument();
    expect(screen.getByText('Weekly Prayer Gathering')).toBeInTheDocument();
    expect(screen.getAllByText('Gregorian date')).toHaveLength(3);
    expect(screen.getAllByText('Ethiopian date')).toHaveLength(3);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
    expect(screen.getByText('Community Gathering Notice')).toBeInTheDocument();
    expect(screen.getAllByText('Community Service')).toHaveLength(3);
  });

  it('keeps event category and announcement filters separate', async () => {
    render(<EventsPage />);

    await screen.findByText('Weekly Prayer Gathering');
    fireEvent.change(screen.getByLabelText('Event category'), { target: { value: 'prayer' } });
    expect(screen.getByText('Weekly Prayer Gathering')).toBeInTheDocument();
    expect(screen.queryByText('Scripture Study Session')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Announcement type'), { target: { value: 'course_ad' } });
    expect(screen.getByText('New Study Course')).toBeInTheDocument();
    expect(screen.queryByText('Community Gathering Notice')).not.toBeInTheDocument();
    expect(screen.getByText('Weekly Prayer Gathering')).toBeInTheDocument();
  });

  it('filters announcements by the selected division and shows an empty state', async () => {
    render(<EventsPage />);

    await screen.findByText('Community Gathering Notice');
    fireEvent.change(screen.getByLabelText('Division'), { target: { value: 'division-education' } });
    expect(screen.getByText('New Study Course')).toBeInTheDocument();
    expect(screen.queryByText('Community Gathering Notice')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Division'), { target: { value: 'division-spiritual' } });
    expect(screen.getByText('No announcements match these filters.')).toBeInTheDocument();
  });

  it('shows a clear error and retries loading the mock data', async () => {
    render(<EventsPage simulateError />);

    const error = await screen.findByRole('alert');
    expect(error).toHaveTextContent('Events and announcements could not be loaded. Please try again.');

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading events and announcements');
    expect(await screen.findByText('Weekly Prayer Gathering')).toBeInTheDocument();
  });
});
