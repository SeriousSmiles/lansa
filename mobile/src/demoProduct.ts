import { validatePost } from '../../src/components/feed/careerFeedModel.ts';
import type { Account, Application, History, Job } from './model';
import type { Activity, Product, Story } from './product';

export function demoProductStore() {
  const stories: Story[] = [
    {
      id: 'story-milan',
      author: 'Milan Pieters',
      authorId: 'demo-milan',
      caption: 'Digital storyteller · Studio Seru',
      category: 'work_sample',
      title: 'A portrait series from Otrobanda',
      body: 'This week I photographed three local makers in their studios. Getting them to tell their own story was my favourite part.',
      date: '2026-12-12T10:00:00Z',
      saved: false,
    },
    {
      id: 'story-ayla',
      author: 'Ayla Martina',
      authorId: 'demo-ayla',
      caption: 'Hospitality professional',
      category: 'milestone',
      title: 'My first shift as team lead',
      body: 'The best part was watching a new colleague welcome their first guests in Papiamentu.',
      date: '2026-12-11T16:00:00Z',
      saved: false,
    },
  ];
  const saved = new Map<string, Set<string>>();
  return (
    account: Account,
    jobs: Job[],
    applications: Application[],
    history: Map<string, History>,
    id: () => string,
    eventCounts: () => Promise<{ connections: number; eventsAttended: number }>,
  ): Product => {
    const person = account.person;
    const marks = saved.get(person.id) || new Set<string>();
    saved.set(person.id, marks);
    return {
      async progress() {
        const events = await eventCounts();
        return {
          stats: {
            applications: applications.filter(
              (a) => a.applicant.id === person.id && a.status !== 'withdrawn',
            ).length,
            saved: [...history.values()].filter((h) => h.direction === 'right').length,
            ...events,
          },
          score: Math.round(
            ([
              person.name,
              person.title,
              person.about,
              person.location,
              person.skills.length,
            ].filter(Boolean).length /
              6) *
              100,
          ),
          certified: false,
        };
      },
      async hiring() {
        const owned = jobs.filter((j) => j.orgId === account.org?.id);
        const apps = applications.filter((a) => owned.some((j) => j.id === a.jobId));
        const attention = owned.flatMap((job) => {
          const count = apps.filter((a) => a.jobId === job.id && a.status === 'pending').length;
          return count ? [{ job, count }] : [];
        });
        return {
          open: owned.filter((j) => j.active).length,
          total: apps.length,
          matches: 0,
          pending: apps.filter((a) => a.status === 'pending').length,
          attention,
        };
      },
      async stories(filter) {
        return stories
          .filter(
            (p) =>
              filter === 'all' || (filter === 'saved' ? marks.has(p.id) : p.category === filter),
          )
          .map((p) => ({ ...p, saved: marks.has(p.id) }));
      },
      async publish(input) {
        const valid = validatePost(input);
        if (!valid.ok) throw new Error(Object.values(valid.errors)[0]);
        const d = valid.value;
        stories.unshift({
          id: id(),
          author: person.name,
          authorId: person.id,
          caption: person.title,
          category: d.category,
          title: d.title || null,
          body: d.body,
          workUrl: d.work_url,
          date: new Date().toISOString(),
          saved: false,
        });
      },
      async bookmark(key, save) {
        if (save) marks.add(key);
        else marks.delete(key);
      },
      async activity() {
        return applications
          .filter((a) =>
            account.role === 'employer'
              ? jobs.some((j) => j.id === a.jobId && j.orgId === account.org?.id)
              : a.applicant.id === person.id,
          )
          .map(
            (a): Activity => ({
              id: a.id,
              title: a.title,
              detail:
                (account.role === 'employer' ? a.applicant.name : 'Your application') +
                ' · ' +
                a.status,
              date: a.date,
            }),
          )
          .reverse();
      },
      async profile() {
        return { ...person };
      },
      async updateBasics(input) {
        if (!input.name.trim()) throw new Error('Enter your name.');
        Object.assign(person, input);
      },
      async saveSampleJob(input, key) {
        if (!account.org || !input.title.trim() || !input.description.trim())
          throw new Error('Enter a job title and description.');
        if (key) {
          const job = jobs.find((j) => j.id === key && j.orgId === account.org?.id);
          if (!job) throw new Error('Vacancy unavailable.');
          Object.assign(job, input);
        } else
          jobs.unshift({
            ...input,
            id: id(),
            company: account.org.name,
            orgId: account.org.id,
            skills: [],
            art: 'office',
          });
      },
    };
  };
}
