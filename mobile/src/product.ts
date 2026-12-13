import type { FeedFilter, PostDraft } from '../../src/components/feed/careerFeedModel';
import type { SeekerStats } from '../../src/components/dashboard/portal/seekerHomeModel';
import type { Job, Person } from './model';

export type { FeedFilter, PostDraft, SeekerStats };
export interface Story {
  id: string;
  author: string;
  authorId: string;
  title: string | null;
  body: string;
  category: string;
  date: string;
  caption?: string | null;
  portrait?: string | null;
  image?: string | null;
  workUrl?: string | null;
  saved: boolean;
}
export interface Activity {
  id: string;
  title: string;
  detail: string;
  date: string;
}
export type Basics = Pick<Person, 'name' | 'title' | 'location' | 'about'>;
export interface Progress {
  stats: SeekerStats;
  score: number | null;
  certified: boolean | null;
  profileStep?: { label?: string; route?: string };
}
export interface Hiring {
  open: number | null;
  total: number | null;
  matches: number | null;
  pending: number | null;
  attention: { job: Job; count: number }[];
}
export interface Product {
  progress(): Promise<Progress>;
  hiring(): Promise<Hiring>;
  stories(filter: FeedFilter): Promise<Story[]>;
  publish(draft: PostDraft): Promise<void>;
  bookmark(id: string, save: boolean): Promise<void>;
  activity(): Promise<Activity[]>;
  profile(): Promise<Person>;
  updateBasics(input: Basics): Promise<void>;
  saveSampleJob?: (
    input: Pick<Job, 'title' | 'description' | 'location' | 'kind' | 'active'>,
    id?: string,
  ) => Promise<void>;
}
