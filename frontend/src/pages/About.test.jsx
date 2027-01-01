import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import AboutPage from './About';

describe('About page', () => {
  it('marks unapproved history and leadership details as pending', () => {
    render(<AboutPage />);

    expect(screen.getByRole('heading', { name: 'Our History' })).toBeInTheDocument();
    expect(screen.getByText(/provided and approved by the Gibi Gubae/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Leadership' })).toBeInTheDocument();
    expect(screen.getAllByText('Awaiting approval')).toHaveLength(4);
  });

  it('shows the configured social and location links safely', () => {
    render(<AboutPage />);

    const links = within(screen.getByRole('region', { name: 'About the Gibi Gubae' }).parentElement)
      .getAllByRole('link');

    expect(links).toHaveLength(6);
    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.href).toMatch(/^https:\/\//);
    }
  });
});
