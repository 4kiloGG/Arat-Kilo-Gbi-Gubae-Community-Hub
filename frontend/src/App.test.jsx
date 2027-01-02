import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppShell } from './App';
import { AuthProvider } from './context/AuthContext';
import { calculateBahreHasab, getEthiopianYear, toEthiopianDate } from './utils/ethiopianDate';

// Prevent API calls from failing tests noisily
vi.mock('./services/api', () => ({
  getReadingPlans: vi.fn().mockResolvedValue([]),
  getReadingPlanItems: vi.fn().mockResolvedValue([]),
  getVolunteerOpportunitiesPage: vi.fn().mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 12,
    total: 0,
    urgentTotal: 0,
  }),
  getSpiritualResources: vi.fn().mockResolvedValue([]),
  getAcademicResources: vi.fn().mockResolvedValue([]),
  submitContactForm: vi.fn().mockResolvedValue({ ok: true }),
}));

function renderAt(path, { initialUser = null } = {}) {
  return render(
    <AuthProvider initialUser={initialUser}>
      <MemoryRouter initialEntries={[path]}>
        <AppShell />
      </MemoryRouter>
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('Application shell routing', () => {
  it.each([
    ['/', /Welcome to Arat Kilo Gibi Gubae/i],
    ['/about', /About Us/i],
    ['/divisions', /የአገልግሎት ክፍላት/],
    ['/resources', /Resources/i],
    ['/events', /Events/i],
    ['/gallery', /Gallery/i],
    ['/bahre-hasab', /ባህረ ሐሳብ/],
    ['/volunteering', /Give your time/i],
    ['/hymns', /Hymns/i],
    ['/bible-study', /Bible Study/i],
    ['/contact', /Contact/i],
    ['/login', /Sign In to Your Account/i],
  ])('renders public route %s without authentication', async (path, headingPattern) => {
    renderAt(path);

    const heading = await screen.findByRole('heading', { level: 1, name: headingPattern }).catch(
      () => screen.getByRole('heading', { level: 2, name: headingPattern }),
    );
    expect(heading).toBeInTheDocument();
  });

  it('redirects unknown paths to home', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { name: /Welcome to Arat Kilo Gibi Gubae/i })).toBeInTheDocument();
  });
});

describe('ProtectedRoute redirects and mock login', () => {
  it.each(['/family', '/dashboard/hawaryat', '/dashboard/media'])(
    'redirects unauthenticated visitors from %s to /login',
    (protectedPath) => {
      renderAt(protectedPath);

      expect(screen.getByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();
      expect(screen.getByText(protectedPath)).toBeInTheDocument();
    },
  );

  it('logs in via mock role form and redirects back to the requested protected route', async () => {
    const user = userEvent.setup();
    renderAt('/dashboard/hawaryat');

    expect(screen.getByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Display name/i), 'Dawit');
    await user.selectOptions(screen.getByLabelText(/Select role/i), 'hawarya');
    await user.click(screen.getByRole('button', { name: /Continue with Mock Session/i }));

    expect(await screen.findByRole('heading', { name: /Hawaryat Dashboard/i })).toBeInTheDocument();
    expect(screen.getByText('hawarya')).toBeInTheDocument();
  });

  it('redirects an authenticated member away from role-restricted dashboards', () => {
    renderAt('/dashboard/media', {
      initialUser: { id: 'u1', displayName: 'Test Member', role: 'member', isMock: true },
    });

    expect(screen.getByRole('heading', { name: /Family Allocation/i })).toBeInTheDocument();
  });

  it('allows media_team to access /dashboard/media and redirects them away from /dashboard/hawaryat', () => {
    const mediaUser = { id: 'u2', displayName: 'Media User', role: 'media_team', isMock: true };
    const { unmount } = renderAt('/dashboard/media', { initialUser: mediaUser });
    expect(screen.getByRole('heading', { name: /Media Dashboard/i })).toBeInTheDocument();
    unmount();

    renderAt('/dashboard/hawaryat', { initialUser: mediaUser });
    expect(screen.getByRole('heading', { name: /Media Dashboard/i })).toBeInTheDocument();
  });

  it('signs out from the header and redirects to /login without redirect notice', async () => {
    const user = userEvent.setup();
    renderAt('/family', {
      initialUser: { id: 'u3', displayName: 'Test User', role: 'member', isMock: true },
    });

    expect(screen.getByRole('heading', { name: /Family Allocation/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Logout' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Display name/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
    expect(screen.queryByText(/Sign in required to open/i)).not.toBeInTheDocument();
  });

  it('clears redirect notice when signing out on /login with stale state.from', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider
        initialUser={{ id: 'u5', displayName: 'Test User', role: 'member', isMock: true }}
      >
        <MemoryRouter
          initialEntries={[{ pathname: '/login', state: { from: { pathname: '/family' } } }]}
        >
          <AppShell />
        </MemoryRouter>
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByLabelText(/Display name/i)).toBeInTheDocument();
    expect(screen.queryByText(/Sign in required to open/i)).not.toBeInTheDocument();
  });

  it('redirects to /login when visiting a protected route after signing out on /login', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider
        initialUser={{ id: 'u4', displayName: 'Test User', role: 'member', isMock: true }}
      >
        <MemoryRouter initialEntries={['/login']}>
          <AppShell />
          <Link to="/family">Go to family</Link>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByLabelText(/Display name/i)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Go to family' }));
    expect(screen.getByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();
    expect(screen.getByText('/family')).toBeInTheDocument();
  });
});

describe('Navbar navigation', () => {
  it('renders desktop inline navigation with active link highlighting', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const desktopNav = screen.getByRole('navigation', { name: 'Desktop navigation' });
    expect(within(desktopNav).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(desktopNav).getByRole('link', { name: 'Divisions' }));
    expect(await screen.findByRole('heading', { level: 1, name: /የአገልግሎት ክፍላት/ })).toBeInTheDocument();
    expect(within(desktopNav).getByRole('link', { name: 'Divisions' })).toHaveAttribute('aria-current', 'page');
  });

  it('toggles the mobile dropdown menu and closes after selecting a route', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const toggle = screen.getByRole('button', { name: 'Main menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('navigation', { name: 'Main menu' });
    await user.click(within(menu).getByRole('link', { name: 'Divisions' }));
    expect(await screen.findByRole('heading', { level: 1, name: /የአገልግሎት ክፍላት/ })).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('routes the footer Join Us Today button to the mock login page', async () => {
    const user = userEvent.setup();
    renderAt('/');

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Join Us Today/i }));
    expect(await screen.findByRole('heading', { name: /Sign In to Your Account/i })).toBeInTheDocument();
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument();
  });
});

describe('Shared Ethiopian date helper', () => {
  it('converts Gregorian dates accurately across Ethiopian New Year', () => {
    expect(toEthiopianDate(new Date(2026, 8, 10))).toMatchObject({
      year: 2018,
      month: 13,
      monthName: 'ጳጉሜ',
      day: 5,
    });
    expect(toEthiopianDate(new Date(2026, 8, 11))).toMatchObject({
      year: 2019,
      month: 1,
      monthName: 'መስከረም',
      day: 1,
    });
    expect(getEthiopianYear(new Date(2026, 11, 30))).toBe(2019);
  });

  it('calculates Bahre Hasab evangelist and holidays for 2019 EC', () => {
    const result = calculateBahreHasab(2019);
    expect(result.evangelist).toBe('ሉቃስ');
    expect(result.holidays.some((h) => h.name === 'ትንሣኤ' && h.type === 'movable')).toBe(true);
    expect(result.holidays.some((h) => h.name === 'መስቀል' && h.type === 'fixed')).toBe(true);
  });
});
