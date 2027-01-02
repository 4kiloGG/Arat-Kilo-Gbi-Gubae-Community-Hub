import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockOpportunities } = vi.hoisted(() => ({ mockOpportunities: [] }));

vi.mock('../data/volunteerOpportunities', () => ({
  getVolunteerOpportunitiesPage: vi.fn(async (page, pageSize) => {
    const openOpportunities = mockOpportunities.filter((opportunity) => opportunity.status === 'open');
    const start = (page - 1) * pageSize;
    return {
      items: openOpportunities.slice(start, start + pageSize),
      page,
      pageSize,
      total: openOpportunities.length,
    };
  }),
}));

import VolunteeringPage from './VolunteeringPage';

const fixtures = [
  {
    id: 'fixture-1',
    title: 'Serve a community meal',
    description: 'Prepare and serve lunch after the gathering.',
    startsAt: '2027-01-10T08:30:00+03:00',
    location: 'Community hall',
    capacity: 4,
    urgent: true,
    status: 'open',
  },
  {
    id: 'fixture-2',
    title: 'Welcome visitors',
    description: 'Help visitors find their way around.',
    startsAt: '2027-01-17T09:00:00+03:00',
    location: 'Main entrance',
    capacity: 3,
    urgent: false,
    status: 'open',
  },
  {
    id: 'fixture-3',
    title: 'Sort donations',
    description: 'Organize donated essentials for local families.',
    startsAt: null,
    location: 'Community hall',
    capacity: 6,
    urgent: false,
    status: 'open',
  },
  {
    id: 'fixture-4',
    title: 'Garden clean-up',
    description: 'Tidy the community garden.',
    startsAt: null,
    location: 'Church garden',
    capacity: 5,
    urgent: false,
    status: 'open',
  },
  {
    id: 'fixture-5',
    title: 'Prepare youth supplies',
    description: 'Get materials ready for the next youth gathering.',
    startsAt: null,
    location: 'Youth room',
    capacity: 5,
    urgent: false,
    status: 'open',
  },
];

beforeEach(() => {
  mockOpportunities.splice(0, mockOpportunities.length, ...fixtures);
});

describe('VolunteeringPage', () => {
  it('renders loaded open opportunities and lets the visitor change pages', async () => {
    const user = userEvent.setup();
    render(<VolunteeringPage />);

    expect(await screen.findByRole('heading', { name: 'Serve a community meal' })).toBeInTheDocument();
    expect(screen.getByText('5', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText(/Urgent/)).toBeInTheDocument();
    const firstCard = screen.getByRole('heading', { name: 'Serve a community meal' }).closest('.opportunity-card');
    expect(firstCard.querySelector('.opportunity-card-top')).toContainElement(firstCard.querySelector('.open-label'));
    expect(within(firstCard).getByRole('button', { name: 'Take Part' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Prepare youth supplies' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(await screen.findByRole('heading', { name: 'Prepare youth supplies' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Serve a community meal' })).not.toBeInTheDocument();
  });

  it('keeps Show all available when changing to a page with no urgent opportunities', async () => {
    const user = userEvent.setup();
    render(<VolunteeringPage />);

    expect(await screen.findByRole('heading', { name: 'Serve a community meal' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /See urgent/ }));

    await user.click(screen.getByRole('button', { name: 'Page 2' }));

    expect(await screen.findByRole('heading', { name: 'No urgent opportunities on this page' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: '0 urgent opportunities' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Show all/ }));

    expect(await screen.findByRole('heading', { name: 'Prepare youth supplies' })).toBeInTheDocument();
  });

  it('renders the empty state when there are no open opportunities', async () => {
    mockOpportunities.splice(0);
    render(<VolunteeringPage />);

    expect(await screen.findByRole('heading', { name: 'No open opportunities right now' })).toBeInTheDocument();
    expect(screen.getByText('0', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Volunteer opportunity pages' })).not.toBeInTheDocument();
  });
});
