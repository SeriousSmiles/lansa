import { describe, expect, test } from 'bun:test';
import { eventAppAction } from './eventAppAction.ts';

describe('event exit follows the career account, not the RSVP role', () => {
  test('an event-only guest continues setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: false }).to).toBe('/onboarding');
  });
  test('an unfinished seeker continues setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: false, userType: 'job_seeker' }).to).toBe('/onboarding');
  });
  test('a finished seeker opens their app without repeating setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: true, userType: 'job_seeker' }).to).toBe('/dashboard');
  });
  test('a finished employer never opens the seeker editor', () => {
    expect(eventAppAction({ hasCompletedOnboarding: true, userType: 'employer' }).to).toBe('/employer-dashboard');
  });
  test('an unfinished employer continues company setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: false, userType: 'employer' }).to).toBe('/onboarding');
  });
  test('an event-only organization guest is invited to set up their company, still through account setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: false, rsvpRole: 'company' })).toEqual({ to: '/onboarding', label: 'Set up my company on LANSA' });
  });
  test('an unfinished mentor continues mentor setup', () => {
    expect(eventAppAction({ hasCompletedOnboarding: false, userType: 'mentor', rsvpRole: 'company' })).toEqual({ to: '/onboarding', label: 'Continue mentor setup' });
  });
  test('a finished account ignores the RSVP role', () => {
    expect(eventAppAction({ hasCompletedOnboarding: true, userType: 'job_seeker', rsvpRole: 'company' }).to).toBe('/dashboard');
  });
  test('a finished mentor opens their own app', () => {
    expect(eventAppAction({ hasCompletedOnboarding: true, userType: 'mentor' }).to).toBe('/mentor-dashboard');
  });
});