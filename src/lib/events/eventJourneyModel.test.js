import { describe, expect, it } from 'vitest';
import { buildBusinessJourney, buildSeekerJourney, journeyTrack, seekerExplore, shouldInvite } from './eventJourneyModel';

const seeker = { hasBasics: false, isStudent: true, hasEvidence: false, hasExport: false, isPublic: false, certified: false };

describe('eventJourneyModel', () => {
  it('uses the account type, never the RSVP role', () => {
    expect(journeyTrack('employer', true)).toBe('business');
    expect(journeyTrack('job_seeker', true)).toBe('seeker');
    expect(journeyTrack('employer', false)).toBe('setup');
  });
  it('starts a new seeker at the CV win', () => {
    expect(buildSeekerJourney(seeker).next.key).toBe('win');
  });
  it('counts a CV export as the seeker first win', () => {
    const j = buildSeekerJourney({ ...seeker, hasBasics: true, hasEvidence: true, hasExport: true });
    expect(j.firstWin).toBe(true);
    expect(j.next.key).toBe('explore');
  });
  it('suggests profile sharing, then certification, then jobs', () => {
    expect(seekerExplore(seeker).to).toContain('profile');
    expect(seekerExplore({ ...seeker, isPublic: true }).to).toBe('/certification');
    expect(seekerExplore({ ...seeker, isPublic: true, certified: true }).to).toBe('/jobs');
  });
  it('asks a business to confirm its company before drafting a role', () => {
    const j = buildBusinessJourney({ connections: 2, hasCompany: false, jobs: 0, applicants: 0 });
    expect(j.next.key).toBe('company');
    expect(j.firstWin).toBe(false);
  });
  it('hides the invitation after Later or when everything is done', () => {
    const j = buildBusinessJourney({ connections: 1, hasCompany: true, jobs: 1, applicants: 1 });
    expect(shouldInvite(j, null)).toBe(false);
    expect(shouldInvite(buildSeekerJourney(seeker), '2026-12-04')).toBe(false);
    expect(shouldInvite(buildSeekerJourney(seeker), null)).toBe(true);
  });
});
