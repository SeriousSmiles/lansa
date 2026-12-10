import { expect, test } from 'bun:test';
import { adminAccessDestination } from './adminAccessModel';

test('authenticated admin accounts can open the admin area', () => {
  expect(adminAccessDestination({ isAuthenticated: true, isAdmin: true, loading: false })).toBe('/admin');
});

test('accounts without admin access have no admin entry', () => {
  expect(adminAccessDestination({ isAuthenticated: true, isAdmin: false, loading: false })).toBeNull();
});

test('signed-out accounts have no admin entry even with stale admin state', () => {
  expect(adminAccessDestination({ isAuthenticated: false, isAdmin: true, loading: false })).toBeNull();
});

test('unresolved account checks do not show an admin entry', () => {
  expect(adminAccessDestination({ isAuthenticated: true, isAdmin: true, loading: true })).toBeNull();
});