import { describe, expect, it } from 'vitest';
import { AUDIENCE_LABEL, NEW_LOOK, NEW_LOOK_UPDATES } from '../../../supabase/functions/_shared/newLookContent.ts';
import { generateNewLookEmail, NEW_LOOK_IMAGES } from '../../../supabase/functions/_shared/newLookEmail.ts';

describe('Lansa got a new look newsletter', () => {
  const { subject, html } = generateNewLookEmail('John', 'https://lansa.online/unsubscribe?token=t');

  it('every update says who it is for', () => {
    for (const u of NEW_LOOK_UPDATES) {
      expect(u.audiences.length, u.id).toBeGreaterThan(0);
      for (const a of u.audiences) expect(AUDIENCE_LABEL[a], u.id).toBeTruthy();
    }
  });

  it('includes every update, with its audience badge', () => {
    expect(subject).toBe('Lansa got a new look');
    for (const u of NEW_LOOK_UPDATES) {
      const at = html.indexOf(u.title.replace(/&/g, '&amp;'));
      expect(at, u.id).toBeGreaterThan(-1);
      const before = html.slice(Math.max(0, at - 1200), at);
      expect(before, u.id).toContain(AUDIENCE_LABEL[u.audiences[0]]);
    }
  });

  it('covers the updates the owner named', () => {
    const ids = NEW_LOOK_UPDATES.map((u) => u.id);
    for (const id of ['events', 'learning', 'swipe', 'coach']) expect(ids).toContain(id);
  });

  it('has the button to see all the changes', () => {
    expect(html).toContain(`href="https://lansa.online${NEW_LOOK.allChangesPath}"`);
    expect(html).toContain(NEW_LOOK.allChangesLabel);
  });

  it('gives every big and two-column update its own picture, never the same twice', () => {
    const withPicture = NEW_LOOK_UPDATES.filter((u) => u.layout !== 'tile');
    for (const u of withPicture) expect(html, u.id).toContain(NEW_LOOK_IMAGES[u.id].src);
    const srcs = Object.values(NEW_LOOK_IMAGES).map((i) => i.src);
    expect(new Set(srcs).size).toBe(srcs.length);
  });

  it('greets by first name and falls back when there is none', () => {
    expect(html).toContain('Hi John,');
    expect(generateNewLookEmail(null, 'https://lansa.online/unsubscribe?token=t').html).toContain('Hi there,');
  });
});
