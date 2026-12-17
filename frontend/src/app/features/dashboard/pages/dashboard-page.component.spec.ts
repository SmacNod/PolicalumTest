import { describe, expect, it } from 'vitest';
import { DASHBOARD_ROUTES } from './dashboard-page.component';

describe('Dashboard page route', () => {
  it('uses Dashboard for the route title and breadcrumb', () => {
    expect(DASHBOARD_ROUTES[0].title).toBe('Dashboard');
    expect(DASHBOARD_ROUTES[0].data?.['breadcrumb']).toBe('Dashboard');
  });
});
