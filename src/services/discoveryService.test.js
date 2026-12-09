import { test, expect, mock } from 'bun:test';
// Eligibility (certified + verified, already-decided, blank names, skills, limit) is enforced by the
// discover_candidates database search and covered by supabase/tests/discover_candidates_test.sql.
// These tests cover what the app does with it: the request it sends, the seals it shows, and errors.
let rows = [];
let failure = null;
let calls = [];
let tableReads = 0;
mock.module('../integrations/supabase/client', () => ({
  supabase: {
    rpc: async (name, args) => { calls.push({ name, args }); return { data: failure ? null : rows, error: failure }; },
    from: () => { tableReads += 1; throw new Error('discovery must not read tables in the browser'); },
  },
}));
const { discoveryService } = await import('./discoveryService');
const row = (id, extra = {}) => ({ user_id: id, name: id, title: 'Professional', skills: ['Guest relations'], is_certified: true, cert_sectors: [], ...extra });
const reset = () => { rows = []; failure = null; calls = []; tableReads = 0; };

test('one database search carries the certified-only rule, context, skills and limit', async () => {
  reset(); rows = [row('qualified')];
  const result = await discoveryService.getDiscoveryProfiles('employer', 'employee', { skills: ['account'] }, 20, true, true);
  expect(calls).toEqual([{ name: 'discover_candidates', args: { p_context: 'employee', p_skills: ['account'], p_limit: 20, p_certified_only: true } }]);
  expect(tableReads).toBe(0);
  expect(result.map(p => p.user_id)).toEqual(['qualified']);
  expect(result[0].isCertified).toBe(true);
});
test('seals come from passed exams, and only for certified people', async () => {
  reset(); rows = [row('a', { cert_sectors: ['digital', 'service'] }), row('b', { is_certified: false, cert_sectors: ['office'] })];
  const result = await discoveryService.getDiscoveryProfiles('employer', 'employee', {}, 20, false, true);
  expect([...result[0].certSectors].sort()).toEqual(['digital', 'service']);
  expect(result[1].isCertified).toBe(false);
  expect(result[1].certSectors).toEqual([]);
});
test('the signed-in employer never appears in their own deck', async () => {
  reset(); rows = [row('employer'), row('qualified')];
  const result = await discoveryService.getDiscoveryProfiles('employer', 'employee', {}, 20, true, true);
  expect(result.map(p => p.user_id)).toEqual(['qualified']);
});
test('read failures are errors on strict screens, not an empty certified-talent pool', async () => {
  reset(); failure = new Error('read refused');
  await expect(discoveryService.getDiscoveryProfiles('employer', 'employee', {}, 20, true, true)).rejects.toThrow('read refused');
  expect(await discoveryService.getDiscoveryProfiles('employer', 'employee', {}, 20, true, false)).toEqual([]);
});
