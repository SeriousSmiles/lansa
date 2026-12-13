import type { Answers, EventQuestion, GuestRole } from '../../../src/lib/events/eventModel';
export type { Answers, EventQuestion, GuestRole };
export interface Campaign {
  id: string;
  slug: string;
  title: string;
  venue: string;
  when: string;
  photo?: string | null;
  sample?: boolean;
  open: boolean;
  labels: [string, string];
  studentQuestions: EventQuestion[];
  companyQuestions: EventQuestion[];
}
export interface Ticket {
  id: string;
  first: string;
  last: string;
  org: string;
  code: string;
  checked: boolean;
}
export interface EventCard {
  token: string;
  shared: boolean;
  headline: string;
  org: boolean;
  email?: string | null;
  phone?: string | null;
}
export interface Contact {
  name: string;
  headline: string;
  org: string;
  event: string;
  slug: string;
  photo?: string | null;
  token?: string | null;
  email?: string | null;
  phone?: string | null;
  connected?: boolean;
  createdAt?: string;
}
export interface RSVP {
  first: string;
  last: string;
  org: string;
  role: GuestRole;
  answers: Answers;
}
export interface Events {
  demo: boolean;
  list(): Promise<{ mine: Campaign[]; open: Campaign[] }>;
  invite(slug: string): Promise<Campaign>;
  ticket(c: Campaign): Promise<Ticket | null>;
  join(c: Campaign, form: RSVP): Promise<void>;
  card(t: Ticket): Promise<EventCard | null>;
  sharing(c: Campaign, t: Ticket, enabled: boolean): Promise<void>;
  preview(c: Campaign, token: string): Promise<Contact>;
  connect(c: Campaign, token: string, method: 'link' | 'scan'): Promise<void>;
  contacts(): Promise<Contact[]>;
}
export const sampleToken = 'LANSA_DEMO_CONTACT_00001';
export const ownSampleToken = 'LANSA_DEMO_CONTACT_00002';
export const sampleEvent: Campaign = {
  id: 'demo-event',
  slug: 'sample-event',
  title: 'Let’s Link',
  venue: 'University of Curaçao · outdoors',
  when: 'Fri, Jan 15, 2027 · Time to be confirmed',
  sample: true,
  open: true,
  labels: ['Individual', 'Organization'],
  studentQuestions: [],
  companyQuestions: [],
};
export function inviteSlug(value: string): string | null {
  const raw = value.trim();
  const slug = /^[a-z0-9-]+$/.test(raw)
    ? raw
    : /^https:\/\/(?:www\.)?lansa\.online\/e\/([a-z0-9-]+)\/?(?:[?#][^\s]*)?$/i.exec(raw)?.[1];
  return slug && /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug) ? slug : null;
}
export function rehearsalEvents(): Events {
  let owner: Ticket | null = null,
    enabled = false;
  const saved = new Map<string, Contact>();
  const sample: Contact = {
    name: 'Milan Pieters',
    headline: 'Digital storyteller',
    org: 'Studio Seru',
    event: sampleEvent.title,
    slug: sampleEvent.slug,
    token: sampleToken,
  };
  const preview = async (_event: Campaign, token: string) => {
    if (!owner) throw new Error('Get your event pass first.');
    if (token === ownSampleToken) throw new Error('This is your own contact card.');
    if (token !== sampleToken) throw new Error('Use the sample contact card in this rehearsal.');
    return { ...sample, connected: saved.has(token) };
  };
  return {
    demo: true,
    async list() {
      return { mine: owner ? [sampleEvent] : [], open: owner ? [] : [sampleEvent] };
    },
    async invite(slug) {
      if (slug !== sampleEvent.slug)
        throw new Error('That invitation is not part of the rehearsal.');
      return sampleEvent;
    },
    async ticket() {
      return owner;
    },
    async join(_event, f) {
      if (!owner)
        owner = {
          id: 'demo-registration',
          first: f.first,
          last: f.last,
          org: f.role === 'company' ? f.org : '',
          code: 'DEMO15JANUOC',
          checked: false,
        };
    },
    async card() {
      return owner
        ? { token: ownSampleToken, shared: enabled, headline: 'Let’s Link attendee', org: false }
        : null;
    },
    async sharing(_c, _t, on) {
      enabled = on;
    },
    preview,
    async connect(c, token) {
      const person = await preview(c, token);
      if (!saved.has(token))
        saved.set(token, { ...person, connected: true, createdAt: new Date().toISOString() });
    },
    async contacts() {
      return [...saved.values()];
    },
  };
}
