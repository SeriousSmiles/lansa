import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  inviteSlug,
  rehearsalEvents,
  sampleEvent,
  sampleToken,
  ownSampleToken,
} from '../src/events/store.ts';
import { buildVCard, classifyScan } from '../src/events/codes.ts';
import { createRehearsal } from '../src/demo.ts';
test('a guest gets a pass, opts into card sharing, previews a person and saves the pair once', async () => {
  const s = rehearsalEvents();
  assert.equal(await s.ticket(sampleEvent), null);
  await assert.rejects(() => s.preview(sampleEvent, sampleToken));
  await s.join(sampleEvent, {
    first: 'Kiara',
    last: 'Martis',
    org: '',
    role: 'student',
    answers: {},
  });
  const t = await s.ticket(sampleEvent);
  assert.ok(t);
  assert.equal((await s.card(t))?.shared, false);
  await s.sharing(sampleEvent, t, true);
  const c = await s.card(t);
  assert.ok(c?.shared);
  assert.equal(
    classifyScan(buildVCard({ first: t.first, last: t.last, token: c.token })).kind,
    'contact',
  );
  assert.notEqual(classifyScan(t.code).kind, 'contact');
  assert.equal(classifyScan('AB12CD34EF56').kind, 'pass');
  await assert.rejects(() => s.preview(sampleEvent, ownSampleToken));
  assert.equal((await s.preview(sampleEvent, sampleToken)).connected, false);
  assert.equal((await s.contacts()).length, 0);
  await s.connect(sampleEvent, sampleToken, 'scan');
  await s.connect(sampleEvent, sampleToken, 'scan');
  assert.equal((await s.contacts()).length, 1);
  assert.ok((await s.preview(sampleEvent, sampleToken)).connected);
  await s.sharing(sampleEvent, t, false);
  assert.equal((await s.card(t))?.shared, false);
  assert.ok(await s.ticket(sampleEvent));
  assert.equal((await rehearsalEvents().contacts()).length, 0);
});
test('invites stay on LANSA, and career account types come from an explicit choice', () => {
  assert.equal(inviteSlug('https://lansa.online/e/hello-world?source=qr'), 'hello-world');
  assert.equal(inviteSlug('https://elsewhere.com/e/hello-world'), null);
  const s = createRehearsal();
  s.complete('seeker', 'Jamie Doe', 'Designer');
  assert.equal(s.repository('seeker').account.person.title, 'Designer');
  s.complete('employer', 'Jamie Doe', 'Kaya Studio');
  assert.equal(s.repository('employer').account.org?.name, 'Kaya Studio');
  assert.equal(s.repository('employer').account.person.name, 'Jamie Doe');
});
