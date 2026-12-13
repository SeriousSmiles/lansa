import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRehearsal } from '../src/demo.ts';
import { discoveryOrder } from '../src/model.ts';

test('an application is shared between roles, is idempotent, and returns a decision to the seeker', async () => {
  const scene = createRehearsal();
  const seeker = scene.repository('seeker');
  const employer = scene.repository('employer');
  const job = (await seeker.getJobs()).jobs[0];
  await Promise.all([seeker.apply(job, 'Bon dia!'), seeker.apply(job, 'Bon dia!')]);
  const applicants = await employer.getApplicants(job);
  assert.equal(applicants.length, 1);
  assert.equal(applicants[0].applicant.name, seeker.account.person.name);
  await employer.review(applicants[0], 'accepted');
  assert.equal((await seeker.getJobs()).applications[0].status, 'accepted');
  assert.ok(!discoveryOrder(await seeker.getJobs(), new Set()).some((item) => item.id === job.id));
  assert.equal((await createRehearsal().repository('seeker').getJobs()).applications.length, 0);
});
test('saving is private, passed jobs resurface, and undo restores the exact employer decision', async () => {
  const scene = createRehearsal(),
    s = scene.repository('seeker'),
    e = scene.repository('employer');
  const [a, b] = (await s.getJobs()).jobs;
  await s.saveJob(a, 'right');
  await s.saveJob(b, 'left');
  assert.equal((await e.getApplicants(a)).length, 0);
  const feed = await s.getJobs();
  assert.deepEqual(
    feed.saved.map((j) => j.id),
    [a.id],
  );
  assert.equal(discoveryOrder(feed, new Set()).at(-1)?.id, b.id);
  const [c, d] = await e.getCandidates();
  const pass = await e.decide(c, 'left');
  await e.decide(d, 'right');
  await e.undoPass(pass.id);
  const fresh = await e.getCandidates();
  assert.ok(fresh.some((p) => p.id === c.id));
  assert.ok(!fresh.some((p) => p.id === d.id));
});
test('messages preserve sender identity across the two demo workspaces', async () => {
  const demo = createRehearsal(),
    s = demo.repository('seeker'),
    e = demo.repository('employer');
  const [thread] = await s.getInbox();
  await s.send(thread.id, 'See you there.');
  assert.equal((await s.getMessages(thread.id)).at(-1)?.mine, true);
  assert.equal((await e.getMessages(thread.id)).at(-1)?.mine, false);
  assert.equal((await e.getInbox())[0].subtitle, 'See you there.');
});
