import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DivisionsPage from './DivisionsPage';
import { divisions } from '../data/divisions';

describe('DivisionsPage', () => {
  it('shows the twelve divisions and their sub-divisions', async () => {
    render(<DivisionsPage />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading divisions');
    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings).toHaveLength(12);
    const batch = headings[2].closest('article');
    expect(within(batch).getByText(/ሚዲያ ክፍል/)).toBeInTheDocument();
    expect(within(batch).getByText(/ቦታ ዝግጅት ክፍል/)).toBeInTheDocument();
  });

  it('shows the short description and expands the long description', async () => {
    render(<DivisionsPage />);
    const first = divisions[0];
    const heading = await screen.findByRole('heading', { name: first.name });
    const card = within(heading.closest('article'));
    expect(card.getByText(first.summary)).toBeVisible();
    const details = card.getByText(first.details);
    expect(details).not.toBeVisible();
    await userEvent.click(card.getByText('ተጨማሪ ያንብቡ'));
    expect(details).toBeVisible();
  });

  it('shows an empty state', async () => {
    render(<DivisionsPage loadDivisions={async () => []} />);
    expect(await screen.findByText('No divisions are available yet.')).toBeInTheDocument();
  });

  it('can retry a failed load', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValueOnce([{ id: '1', name: 'Division', sortOrder: 1 }]);
    render(<DivisionsPage loadDivisions={load} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Divisions could not be loaded.');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Division' })).toBeInTheDocument();
  });

  it('orders parents and children by sortOrder', async () => {
    const load = async () => [
      { id: 'b', name: 'Second', sortOrder: 2 },
      { id: 'a', name: 'First', sortOrder: 1 },
      { id: 'a2', parentId: 'a', name: 'Child two', sortOrder: 2 },
      { id: 'a1', parentId: 'a', name: 'Child one', sortOrder: 1 },
    ];
    render(<DivisionsPage loadDivisions={load} />);
    const headings = await screen.findAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(['First', 'Second']);
    expect(screen.getAllByRole('listitem').map((item) => item.querySelector('summary').textContent.replace('›', '')))
      .toEqual(['Child one', 'Child two']);
  });
});
