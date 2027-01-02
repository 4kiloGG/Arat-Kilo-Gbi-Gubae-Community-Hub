import { afterEach, describe, expect, it, vi } from 'vitest';

import { getVolunteerOpportunitiesPage } from './api';

describe('volunteer opportunity API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('requests the selected page and urgent filter from the API', async () => {
    const responseBody = { items: [], page: 2, pageSize: 4, total: 8, urgentTotal: 3 };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => responseBody,
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await getVolunteerOpportunitiesPage(2, 4, true);

    expect(result).toEqual(responseBody);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/volunteer-opportunities?page=2&pageSize=4&urgentOnly=true',
      expect.objectContaining({ headers: expect.any(Headers) }),
    );
  });

  it('defaults to urgent opportunities, while allowing all open opportunities', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ items: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await getVolunteerOpportunitiesPage();
    await getVolunteerOpportunitiesPage(1, 20, false);

    expect(fetchMock.mock.calls[0][0]).toBe(
      '/api/v1/volunteer-opportunities?page=1&pageSize=20&urgentOnly=true',
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      '/api/v1/volunteer-opportunities?page=1&pageSize=20&urgentOnly=false',
    );
  });
});
