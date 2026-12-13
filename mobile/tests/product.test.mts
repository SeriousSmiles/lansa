import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRehearsal } from '../src/demo.ts';
import { firstParty, workflowURL } from '../src/workflows/origin.ts';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

test('event progress, feed bookmarks and profile edits belong to the signed-in role', async () => {
  const session = createRehearsal(async () => ({ eventsAttended: 0, connections: 1 })),
    seeker = session.repository('seeker'),
    employer = session.repository('employer');
  await seeker.product.updateBasics({
    name: 'Ayla',
    title: 'Host',
    location: 'Curaçao',
    about: 'I welcome event guests.',
  });
  await seeker.product.publish({ category: 'milestone', body: 'My first event.' });
  const [story] = await seeker.product.stories('milestone');
  assert.equal(story.author, 'Ayla');
  await seeker.product.bookmark(story.id, true);
  assert.equal((await seeker.product.stories('saved')).length, 1);
  assert.equal((await employer.product.stories('saved')).length, 0);
  assert.equal((await seeker.product.progress()).stats.connections, 1);
  await assert.rejects(seeker.product.publish({ category: 'work_sample', body: 'A photo shoot.' }));
  assert.equal((await session.repository('seeker').product.profile()).title, 'Host');
});
test('publishing, changing and closing a rehearsal job updates the same employer and seeker listing', async () => {
  const scene = createRehearsal(),
    e = scene.repository('employer'),
    s = scene.repository('seeker');
  const data = {
    title: 'Event host',
    description: 'Welcome guests',
    location: 'Willemstad',
    kind: 'Part-time',
    active: true,
  };
  await e.product.saveSampleJob!(data);
  const item = (await s.getJobs()).jobs.find((j) => j.title === data.title)!;
  await s.apply(item, 'Bon dia!');
  assert.equal((await e.product.hiring()).pending, 1);
  await e.product.saveSampleJob!({ ...data, active: false }, item.id);
  assert.equal((await s.getJobs()).jobs.find((j) => j.id === item.id)?.active, false);
  assert.equal((await e.getCompanyJobs()).filter((j) => j.id === item.id).length, 1);
  assert.ok(
    !(await createRehearsal().repository('seeker').getJobs()).jobs.some(
      (j) => j.title === data.title,
    ),
  );
});
test('workflows accept only the LANSA origin and relative internal paths', () => {
  assert.equal(workflowURL('/profile/resume-editor'), 'https://lansa.online/profile/resume-editor');
  for (const url of [
    'https://lansa.online.example.com',
    'https://user@lansa.online',
    'http://lansa.online',
    'https://lansa.online:8443',
    'about:blank',
  ])
    assert.equal(firstParty(url), false);
  for (const path of ['//example.com', '/\\example.com', 'javascript:alert(1)'])
    assert.throws(() => workflowURL(path));
});
test('the packaged phone views contain the original event, authentication and accessibility styles', () => {
  const encoded = JSON.parse(
    readFileSync(new URL('../src/reference/document.json', import.meta.url), 'utf8'),
  );
  const html = gunzipSync(Buffer.from(encoded, 'base64')).toString('utf8');
  for (const key of [
    'cx-backface',
    'ev-pass-qr',
    'lx-loader-hop',
    'Show contact QR',
    '<!--LANSA_CONTEXT-->',
    'prefers-reduced-motion',
  ]) {
    assert.ok(html.includes(key), key);
  }
  assert.ok(!html.includes('cdn.builder.io/api/v1/image/assets'));
});
