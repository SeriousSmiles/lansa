import { demoProductStore } from './demoProduct.ts';
import {
  canReview,
  type Account,
  type Application,
  type Direction,
  type History,
  type Job,
  type Message,
  type Person,
  type Repository,
  type Role,
} from './model.ts';

const kiara: Person = {
  id: 'demo-kiara',
  name: 'Kiara Martis',
  title: 'Hospitality student',
  location: 'Willemstad, Curaçao',
  art: 'kiara',
  about:
    'I grew up helping my aunt welcome guests at her guesthouse. I love showing visitors the side of Curaçao they might otherwise miss.',
  skills: ['Guest service', 'Papiamentu', 'English'],
};
const milan: Person = {
  id: 'demo-milan',
  name: 'Milan Pieters',
  title: 'Digital storyteller',
  location: 'Curaçao',
  art: 'milan',
  about: 'I create short films and social campaigns for island businesses.',
  skills: ['Video editing', 'Production', 'Dutch'],
};
const ayla: Person = {
  id: 'demo-ayla',
  name: 'Ayla Rosalia',
  title: 'Guest experience coordinator',
  location: 'Pietermaai, Curaçao',
  art: 'ayla',
  about: 'I bring local knowledge and a personal welcome to every guest experience.',
  skills: ['Hospitality', 'Planning', 'Spanish'],
};
const org = { id: 'demo-org', name: 'Kaya House', role: 'owner' };
const team: Person = {
  id: 'demo-employer',
  name: 'Nia Thomas',
  title: 'Hiring manager',
  location: 'Pietermaai, Curaçao',
  about: 'Building the guest experience team at Kaya House.',
  skills: ['Hiring'],
  art: 'team',
};
const seedJobs: Job[] = [
  {
    id: 'demo-host',
    title: 'Guest Experience Host',
    company: 'Kaya House',
    location: 'Pietermaai, Curaçao',
    kind: 'Part-time',
    active: true,
    orgId: org.id,
    art: 'hospitality',
    skills: ['Guest service', 'English', 'Papiamentu'],
    description:
      'Be the first person to welcome guests to our small waterfront hotel. You’ll help with arrivals, share your favourite places on the island, and work with the front desk to make each stay feel personal.',
  },
  {
    id: 'demo-studio',
    title: 'Junior Content Creator',
    company: 'Studio Seru',
    location: 'Otrobanda, Curaçao',
    kind: 'Internship',
    active: true,
    orgId: 'demo-studio-org',
    art: 'digital',
    skills: ['Storytelling', 'Editing', 'Social media'],
    description:
      'Join a small editorial team creating photo stories, short videos and social posts for local makers. Help shape each story from the first sketch to publication.',
  },
  {
    id: 'demo-coordinator',
    title: 'Events Coordinator',
    company: 'Kaya House',
    location: 'Pietermaai, Curaçao',
    kind: 'Full-time',
    active: true,
    orgId: org.id,
    art: 'office',
    skills: ['Planning', 'Teamwork', 'Dutch'],
    description:
      'Bring people together for courtyard dinners and community events. Coordinate suppliers, work with the hospitality team, and keep the details on track.',
  },
];
const today = () => new Date().toISOString();
export function createRehearsal(eventCounts = async () => ({ connections: 0, eventsAttended: 0 })) {
  const jobs = seedJobs.map((j) => ({ ...j }));
  const productStore = demoProductStore();
  let serial = 0;
  const id = () => 'demo-row-' + ++serial;
  const history = new Map<string, History>();
  const decisions = new Map<string, { id: string; direction: Direction }>();
  const applications: Application[] = [];
  const messages = [
    {
      id: id(),
      sender: 'demo-employer',
      body: 'Bon dia! Glad we connected at the hospitality meetup. You can reach me here.',
      date: today(),
    },
  ];
  let seekerPerson = { ...kiara },
    employerPerson = { ...team },
    company = { ...org };
  function complete(role: Role, name: string, detail: string) {
    if (role === 'seeker') seekerPerson = { ...seekerPerson, name, title: detail };
    else {
      employerPerson = { ...employerPerson, name };
      company = { ...org, name: detail };
    }
  }
  function repository(role: Role): Repository {
    const account: Account =
      role === 'seeker'
        ? { role, person: seekerPerson, memberships: [] }
        : { role, person: employerPerson, org: company, memberships: [company] };
    return {
      account,
      isDemo: true,
      product: productStore(account, jobs, applications, history, id, eventCounts),
      async getJobs() {
        return {
          jobs,
          history: [...history.values()],
          saved: jobs.filter((j) => history.get(j.id)?.direction === 'right'),
          applications: applications.filter((a) => a.applicant.id === kiara.id),
        };
      },
      async getCompanyJobs() {
        return jobs.filter((j) => j.orgId === org.id).map((j) => ({ ...j, company: company.name }));
      },
      async getApplicants(job) {
        return applications.filter((a) => a.jobId === job.id && job.orgId === org.id);
      },
      async getCandidates() {
        return [seekerPerson, milan, ayla].filter((p) => !decisions.has(p.id));
      },
      async saveJob(job, direction) {
        history.set(job.id, { id: id(), jobId: job.id, direction, date: today() });
      },
      async removeSave(jobId) {
        history.delete(jobId);
      },
      async apply(job, note) {
        if (!applications.some((a) => a.jobId === job.id && a.applicant.id === account.person.id)) {
          applications.unshift({
            id: id(),
            jobId: job.id,
            title: job.title,
            company: job.company,
            applicant: account.person,
            status: 'pending',
            date: today(),
            note,
          });
        }
      },
      async review(application, decision) {
        if (!canReview(account)) throw new Error('This role cannot review applications.');
        const row = applications.find((a) => a.id === application.id);
        if (row && row.status === 'pending') row.status = decision;
      },
      async decide(person, direction) {
        const row = { id: id(), direction };
        decisions.set(person.id, row);
        return { id: row.id, match: false };
      },
      async undoPass(rowId) {
        for (const [person, decision] of decisions)
          if (decision.id === rowId && decision.direction === 'left') decisions.delete(person);
      },
      async getInbox() {
        return [
          {
            id: 'demo-conversation',
            name: role === 'seeker' ? company.name : seekerPerson.name,
            subtitle: messages[messages.length - 1].body,
            active: true,
          },
        ];
      },
      async getMessages() {
        return messages.map(
          (m): Message => ({
            id: m.id,
            body: m.body,
            date: m.date,
            mine: m.sender === account.person.id,
          }),
        );
      },
      async send(_thread, body) {
        if (body.trim())
          messages.push({ id: id(), body: body.trim(), sender: account.person.id, date: today() });
      },
    };
  }
  return { repository, complete };
}
