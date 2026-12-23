import { describe, it, expect } from 'bun:test';
import { resumeStep, progressFor, isSwipeable, shouldAutoCompleteLegacy, sanitizeDraft, validateSeekerIdentity, validateSkills, validateCompanyName, validateWebsite, seekerVisibilitySummary, validateProfilePhoto, addSkill, FLOW_VERSION, companyNameCheck, canContinueWithName, normalizeCompanyName, seekerBackgroundAction } from './onboardingFlowModel';

describe('onboarding flow rules', () => {
  it('an accepted CV enables Continue without a duplicate manual entry, even with no imported background', () => {
    expect(seekerBackgroundAction('', false, true)).toBe('continue');
  });
  it('saved experience or education enables Continue on revisiting the step', () => {
    expect(seekerBackgroundAction('  ', true, false)).toBe('continue');
  });
  it('uploading or skipping without accepting a CV does not count as saved background', () => {
    expect(seekerBackgroundAction('', false, false)).toBe('blocked');
  });
  it('a new manual entry is still saved after a CV import', () => {
    expect(seekerBackgroundAction('Hotel internship', true, true)).toBe('add');
    expect(seekerBackgroundAction('University course', false, false)).toBe('add');
  });
  it('open v2 seeker draft is not auto-completed from career_path alone', () => {
    expect(shouldAutoCompleteLegacy({ flow_version: FLOW_VERSION, user_intent: 'job_seeker' }, 'student')).toBe(false);
    expect(shouldAutoCompleteLegacy({ user_intent: 'job_seeker' }, 'student')).toBe(true);
    expect(shouldAutoCompleteLegacy({ user_intent: 'job_seeker' }, null)).toBe(false);
  });
  it('created company resumes at logo, never re-creates', () => {
    expect(resumeStep('create_org', 'review', { orgCreated: true })).toBe('logo');
    expect(resumeStep('create_org', 'announce', { orgCreated: true })).toBe('announce');
    expect(resumeStep('create_org', 'announce', {})).toBe('review');
    expect(resumeStep('create_org', 'logo', {})).toBe('review');
  });
  it('sent join request resumes at pending done', () => {
    expect(resumeStep('join_org', 'confirm', { requestSent: true })).toBe('done');
  });
  it('unknown step resumes at intro; seeker done resumes at last real step', () => {
    expect(resumeStep('job_seeker', 'bogus')).toBe('intro');
    expect(resumeStep('job_seeker', 'done')).toBe('visibility');
  });
  it('progress counts real steps only', () => {
    expect(progressFor('job_seeker', 'stage')).toEqual({ index: 1, total: 6 });
    expect(progressFor('create_org', 'logo')).toEqual({ index: 6, total: 7 });
    expect(progressFor('create_org', 'announce')).toEqual({ index: 7, total: 7 });
    expect(progressFor('join_org', 'confirm')).toEqual({ index: 2, total: 2 });
  });
  it('only intro is swipeable', () => {
    expect(isSwipeable('intro')).toBe(true);
    expect(isSwipeable('identity')).toBe(false);
    expect(isSwipeable('skills')).toBe(false);
  });
  it('drafts drop credential-like keys', () => {
    expect(sanitizeDraft({ a: 1, password: 'x', nested: { otpCode: '1', b: 2 } })).toEqual({ a: 1, nested: { b: 2 } });
  });
  it('identity requires names and a headline under 80 chars', () => {
    expect(Object.keys(validateSeekerIdentity({ firstName: '', lastName: '', title: '' }))).toEqual(['firstName', 'lastName', 'title']);
    expect(validateSeekerIdentity({ firstName: 'A', lastName: 'B', title: 'x'.repeat(81) }).title).toBeTruthy();
    expect(validateSeekerIdentity({ firstName: 'A', lastName: 'B', title: 'Barista' })).toEqual({});
  });
  it('skills need 1 to 15, deduplicated', () => {
    expect(validateSkills([]).skills).toBeTruthy();
    expect(addSkill(['Excel'], ' excel ')).toEqual(['Excel']);
    expect(addSkill(Array.from({ length: 15 }, (_, i) => 's' + i), 'new')).toHaveLength(15);
  });
  it('company name and website rules', () => {
    expect(validateCompanyName(' ').name).toBeTruthy();
    expect(validateCompanyName('Acme')).toEqual({});
    expect(validateWebsite('ftp://x').website).toBeTruthy();
    expect(validateWebsite('')).toEqual({});
  });
  it('visibility summary covers all four combinations truthfully', () => {
    expect(seekerVisibilitySummary(false, false).line).toMatch(/Only you/);
    const link = seekerVisibilitySummary(true, false);
    expect(link.line).toMatch(/share link to can view/); expect(link.line).toMatch(/won’t appear in employer discovery/);
    const emp = seekerVisibilitySummary(false, true);
    expect(emp.line).toMatch(/once your profile is LANSA certified and verified/); expect(emp.line).not.toMatch(/can now find/);
    expect(seekerVisibilitySummary(true, true).line).toMatch(/share link.*certified and verified/);
  });
  it('profile photo must be a small image', () => {
    expect(validateProfilePhoto({ type: 'image/png', size: 1000 })).toBeNull();
    expect(validateProfilePhoto({ type: 'application/pdf', size: 1000 })).toBeTruthy();
    expect(validateProfilePhoto({ type: 'image/jpeg', size: 6 * 1024 * 1024 })).toBeTruthy();
  });
});

describe('company name must be free', () => {
  const lansa = { id: '1', name: 'Lansa' }, labs = { id: '2', name: 'Lansa Labs' };
  it('an exact match, ignoring capitals and extra spaces, is taken', () => {
    const r = companyNameCheck('  LANSA ', [labs, lansa]);
    expect(r.state).toBe('taken'); expect(r.taken).toBe(lansa); expect(r.similar).toEqual([labs]);
    expect(normalizeCompanyName('Blue   Bay  Hotel')).toBe('blue bay hotel');
  });
  it('near matches are shown but the name is still free', () => {
    expect(companyNameCheck('Lans', [lansa, labs]).state).toBe('similar');
    expect(companyNameCheck('Blue Bay Hotel', []).state).toBe('free');
    expect(companyNameCheck('L', [lansa]).state).toBe('empty');
  });
  it('the step cannot continue with a taken name or before the check for this name finished', () => {
    expect(canContinueWithName('Lansa', { for: 'lansa', state: 'taken' })).toBe(false);
    expect(canContinueWithName('Lansa', null)).toBe(false);
    expect(canContinueWithName('Lansa Two', { for: 'lansa', state: 'free' })).toBe(false);
    expect(canContinueWithName('Lansa Two', { for: 'lansa two', state: 'free' })).toBe(true);
    expect(canContinueWithName('Lansa Labs Curaçao', { for: 'lansa labs curaçao', state: 'similar' })).toBe(true);
    expect(canContinueWithName('', { for: '', state: 'free' })).toBe(false);
  });
});
