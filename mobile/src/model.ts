import type { Product } from './product';
export type Role = 'seeker' | 'employer';
export type Status = 'pending' | 'accepted' | 'declined' | 'withdrawn';
export type Direction = 'left' | 'right';
export type Art =
  | 'hospitality'
  | 'digital'
  | 'office'
  | 'kiara'
  | 'milan'
  | 'ayla'
  | 'team'
  | 'welcome'
  | 'willemstad';
export interface Person {
  id: string;
  name: string;
  title: string;
  location: string;
  about: string;
  skills: string[];
  photo?: string | null;
  art?: Art;
}
export interface Organization {
  id: string;
  name: string;
  role: string;
  logo?: string | null;
}
export interface Account {
  role: Role;
  person: Person;
  org?: Organization;
  memberships: Organization[];
}
export interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo?: string | null;
  location: string;
  kind: string;
  description: string;
  skills: string[];
  active: boolean;
  createdBy?: string | null;
  orgId?: string | null;
  image?: string | null;
  art?: Art;
}
export interface Application {
  id: string;
  jobId: string;
  title: string;
  company: string;
  applicant: Person;
  status: Status;
  note: string;
  date: string;
}
export interface Thread {
  id: string;
  name: string;
  subtitle: string;
  photo?: string | null;
  active: boolean;
}
export interface Message {
  id: string;
  mine: boolean;
  body: string;
  date: string;
}
export interface History {
  id: string;
  jobId: string;
  direction: Direction;
  date: string;
}
export interface Jobs {
  jobs: Job[];
  history: History[];
  applications: Application[];
  saved: Job[];
}
export interface Decision {
  id: string;
  match: boolean;
}

export interface Repository {
  product: Product;
  account: Account;
  isDemo: boolean;
  getJobs(): Promise<Jobs>;
  getCompanyJobs(): Promise<Job[]>;
  getApplicants(job: Job): Promise<Application[]>;
  getCandidates(): Promise<Person[]>;
  saveJob(job: Job, direction: Direction): Promise<void>;
  removeSave(jobId: string): Promise<void>;
  apply(job: Job, note: string): Promise<void>;
  review(application: Application, decision: 'accepted' | 'declined'): Promise<void>;
  decide(person: Person, direction: Direction): Promise<Decision>;
  undoPass(id: string): Promise<void>;
  getInbox(): Promise<Thread[]>;
  getMessages(threadId: string): Promise<Message[]>;
  send(threadId: string, body: string): Promise<void>;
}

export function discoveryOrder(data: Jobs, dismissed: Set<string>): Job[] {
  const applied = new Set(data.applications.map((row) => row.jobId));
  const history = new Map(data.history.map((row) => [row.jobId, row]));
  const visible = data.jobs.filter(
    (job) =>
      job.active &&
      !dismissed.has(job.id) &&
      !applied.has(job.id) &&
      history.get(job.id)?.direction !== 'right',
  );
  return visible.sort(
    (a, b) =>
      (Date.parse(history.get(a.id)?.date || '') || 0) -
      (Date.parse(history.get(b.id)?.date || '') || 0),
  );
}
export const canReview = (account: Account) =>
  ['owner', 'admin', 'manager'].includes(account.org?.role || '');
export const canViewApplicants = (account: Account) =>
  canReview(account) || account.org?.role === 'member';
export const dateLabel = (value: string) =>
  value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
export const statusLabel: Record<Status, string> = {
  pending: 'In review',
  accepted: 'Accepted',
  declined: 'Declined',
  withdrawn: 'Withdrawn',
};
export const profileLink = (person: Person) => {
  const slug =
    person.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '') || 'user';
  return 'https://lansa.online/profile/share/' + slug + '-' + person.id;
};
