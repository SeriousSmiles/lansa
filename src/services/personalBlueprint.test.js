import { expect, test } from 'bun:test';
import { blueprintInputs, createBlueprintLoader, isBlueprint, profileBlueprint } from './personalBlueprint';

const card = {
  identity_summary: 'Hospitality student', role: 'Student', aspiration: 'Find an entry-level hospitality role',
  challenges: [], focus_pillars: [{ title: 'Apply', description: 'Find suitable vacancies' }], prompt_version: 'v1',
};
function setup(overrides = {}) {
  const calls = { generate: 0, persist: [] };
  const loader = createBlueprintLoader({
    answers: async () => ({ identity: 'Student', onboarding_inputs: { flow_version: 2, step: 'skills' } }),
    profile: async () => ({ title: 'Hospitality student', professional_goal: 'Find an entry-level hospitality role' }),
    generate: async () => { calls.generate++; return card; },
    persist: async (id, value) => { calls.persist.push({ id, value }); },
    ...overrides,
  });
  return { loader, calls };
}

test('concurrent visits for the same owner share one generation and save', async () => {
  const { loader, calls } = setup();
  const [first, second] = await Promise.all([loader('owner'), loader('owner')]);
  expect(first).toBe(second);
  expect(calls.generate).toBe(1);
  expect(calls.persist).toEqual([{ id: 'owner', value: card }]);
});
test('stored valid card is read without generating or writing again', async () => {
  const { loader, calls } = setup({ answers: async () => ({ ai_onboarding_card: card }) });
  expect((await loader('owner')).card).toEqual(card);
  expect(calls.generate).toBe(0);
  expect(calls.persist).toEqual([]);
});
test('quota failure uses real profile goal without retrying or persisting a fake AI card', async () => {
  let requests = 0;
  const { loader, calls } = setup({ generate: async () => { requests++; throw new Error('insufficient_quota'); } });
  const result = await loader('owner');
  expect(requests).toBe(1);
  expect(result.source).toBe('profile');
  expect(result.saved).toBe(false);
  expect(result.card.role).toBe('Hospitality student');
  expect(result.card.aspiration).toBe('Find an entry-level hospitality role');
  expect(result.card.challenges).toEqual([]);
  expect(calls.persist).toEqual([]);
});
test('malformed generated or stored cards cannot be displayed as successful AI output', async () => {
  expect(isBlueprint({ identity_summary: 'Hello', focus_pillars: [null] })).toBe(false);
  const { loader, calls } = setup({ answers: async () => ({ ai_onboarding_card: {} }), generate: async () => undefined });
  expect((await loader('owner')).source).toBe('profile');
  expect(calls.persist).toEqual([]);
});
test('save failure retains generated content without replaying inference', async () => {
  const { loader, calls } = setup({ persist: async () => { throw new Error('write failed'); } });
  const result = await loader('owner');
  expect(result.card).toEqual(card);
  expect(result.source).toBe('ai');
  expect(result.saved).toBe(false);
  expect(calls.generate).toBe(1);
});
test('account switching never shares another owners in-flight card', async () => {
  const { loader } = setup({ profile: async id => ({ title: id }), generate: async inputs => ({ ...card, role: inputs.identity }) });
  const [a, b] = await Promise.all([loader('alice'), loader('bob')]);
  expect(a.card.role).toBe('alice');
  expect(b.card.role).toBe('bob');
});
test('carousel profile values take precedence over legacy defaults and draft remains unchanged', () => {
  const answers = { identity: 'Job-seeker', desired_outcome: 'Professional clarity', onboarding_inputs: { flow_version: 2, step: 'skills', aspiration_text: 'Old goal' } };
  const before = JSON.stringify(answers);
  const inputs = blueprintInputs(answers, { title: 'Hotel receptionist', professional_goal: 'Move into hotel management', biggest_challenge: 'Limited leadership experience' });
  expect(inputs.identity).toBe('Hotel receptionist');
  expect(inputs.aspiration_text).toBe('Move into hotel management');
  expect(profileBlueprint(inputs).challenges).toEqual(['Limited leadership experience']);
  expect(JSON.stringify(answers)).toBe(before);
});
test('missing profile values do not invent an identity or aspiration', () => {
  const plan = profileBlueprint(blueprintInputs(null, null));
  expect(plan.role).toBe('');
  expect(plan.aspiration).toBe('');
  expect(plan.challenges).toEqual([]);
});
test('profile read failures stay errors instead of fabricated empty plans', async () => {
  const { loader, calls } = setup({ profile: async () => { throw new Error('read denied'); } });
  await expect(loader('owner')).rejects.toThrow('read denied');
  expect(calls.generate).toBe(0);
});