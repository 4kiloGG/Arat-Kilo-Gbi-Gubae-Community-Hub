import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getVolunteerOpportunitiesPage } from '../services/api';
import VolunteeringPage from './VolunteeringPage';

vi.mock('../services/api', () => ({
  getVolunteerOpportunitiesPage: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  getVolunteerOpportunitiesPage.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 12,
    total: 0,
    urgentTotal: 0,
  });
});

describe('VolunteeringPage', () => {
  it('shows urgent opportunities by default and lets visitors see all open opportunities', async () => {
    const user = userEvent.setup();
    render(<VolunteeringPage />);

    expect(await screen.findByRole('heading', { name: 'Urgent opportunities' })).toBeInTheDocument();
    expect(getVolunteerOpportunitiesPage).toHaveBeenLastCalledWith(1, 12, true);

    await user.click(screen.getByRole('button', { name: 'See all opportunities' }));

    expect(await screen.findByRole('heading', { name: 'All open opportunities' })).toBeInTheDocument();
    expect(getVolunteerOpportunitiesPage).toHaveBeenLastCalledWith(1, 12, false);
    expect(screen.getByRole('button', { name: 'Show urgent only' })).toBeInTheDocument();
  });
});
