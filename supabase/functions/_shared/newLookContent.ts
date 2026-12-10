// The "Lansa got a new look" announcement: one list shared by the newsletter email and the /whats-new page.
// Plain data only (no imports), so both the email sender and the app can read it.

export type Audience = 'everyone' | 'job_seeker' | 'employer' | 'mentor';

export const AUDIENCE_LABEL: Record<Audience, string> = {
  everyone: 'Everyone',
  job_seeker: 'Job seekers',
  employer: 'Employers',
  mentor: 'Mentors',
};

export interface NewLookUpdate {
  id: string;
  /** feature = big single-column story, pair = two-column card with picture, tile = small three-column card. */
  layout: 'feature' | 'pair' | 'tile';
  title: string;
  text: string;
  points?: string[];
  /** Who the update is for; never empty. */
  audiences: Audience[];
  /** Where it lives in the app. */
  path: string;
  linkLabel: string;
}

export const NEW_LOOK = {
  campaign: 'new-look-2026-12',
  subject: 'Lansa got a new look',
  preheader: 'Events, a new swipe to match, your own career coach, a learning library and much more.',
  eyebrow: 'Big update',
  title: 'Lansa got a new look',
  intro: 'We rebuilt Lansa from the ground up: brighter, faster and easier to use on your phone. Here is everything that is new, and who each change is for.',
  allChangesPath: '/whats-new',
  allChangesLabel: 'See all the changes',
} as const;

export const NEW_LOOK_UPDATES: NewLookUpdate[] = [
  {
    id: 'events', layout: 'feature', audiences: ['everyone'], path: '/events', linkLabel: 'Explore events',
    title: 'Events are here',
    text: 'Find career and networking events, RSVP in a minute and get your pass by email.',
    points: [
      'Show your pass at the door to check in',
      'Swap contact cards by scanning a code, and keep everyone you met under Connections',
      'Businesses can host their own events and see who came',
    ],
  },
  {
    id: 'swipe', layout: 'feature', audiences: ['job_seeker', 'employer'], path: '/jobs', linkLabel: 'Start swiping',
    title: 'A new and improved swipe to match',
    text: 'Vacancies and candidates now come as cards. Swipe to show interest, and when both sides say yes, a private chat opens.',
    points: [
      'Job seekers: new vacancies first, Undo for a wrong swipe, and skipped vacancies come back later',
      'Employers: larger photos, clear certification seals and a match insight on each candidate',
    ],
  },
  {
    id: 'coach', layout: 'feature', audiences: ['job_seeker'], path: '/dashboard', linkLabel: 'Meet your coach',
    title: 'Meet your LANSA coach',
    text: 'A career coach in your pocket that knows your profile and helps you take the next step.',
    points: [
      'Sharpen your headline and About text, and save a suggestion with one tap',
      'Practise interview answers and get feedback on your own',
      'Build a step-by-step career plan',
      '15 coach replies every day',
    ],
  },
  {
    id: 'learning', layout: 'feature', audiences: ['job_seeker', 'mentor'], path: '/resources', linkLabel: 'Open the library',
    title: 'Learning content in one library',
    text: 'Guides, practice exercises, downloads and videos, all searchable in one place.',
    points: [
      'Filter by type, industry and your situation',
      'A "Recommended by LANSA" shelf and new hospitality guides',
      'Videos by topic, with saved and watched lists',
      'Mentors can share their own videos and documents',
    ],
  },
  {
    id: 'cert', layout: 'pair', audiences: ['job_seeker'], path: '/certification', linkLabel: 'Get certified',
    title: 'Certification, redesigned',
    text: 'Four sector exams with a new certificate, seals that show on your profile and a public page where employers can check it. Exams are free right now.',
  },
  {
    id: 'profile', layout: 'pair', audiences: ['job_seeker'], path: '/profile', linkLabel: 'Open your profile',
    title: 'A profile and CV worth sharing',
    text: 'A new CV builder, a profile with a large photo and your seals, and a code you can share so people open your profile on the spot.',
  },
  {
    id: 'employer', layout: 'pair', audiences: ['employer'], path: '/employer-dashboard', linkLabel: 'Open your workspace',
    title: 'A new hiring workspace',
    text: 'A clear side menu, posting a job in five guided steps with a live preview, easier vacancy editing and tidy company settings.',
  },
  {
    id: 'mentor', layout: 'pair', audiences: ['mentor'], path: '/mentor-dashboard', linkLabel: 'Open Mentor studio',
    title: 'Mentor studio',
    text: 'Mentors get their own home with a next step, videos, documents, profile and plan, starting on the Free plan.',
  },
  {
    id: 'look', layout: 'tile', audiences: ['everyone'], path: '/', linkLabel: 'Take a look',
    title: 'A fresh look everywhere',
    text: 'New colours, our own icons, cleaner buttons and the Lansa confetti across every screen.',
  },
  {
    id: 'home', layout: 'tile', audiences: ['job_seeker'], path: '/dashboard', linkLabel: 'Open Home',
    title: 'A Home that guides you',
    text: 'One clear next step, your progress as a journey, and everything else behind the centre button.',
  },
  {
    id: 'feed', layout: 'tile', audiences: ['job_seeker'], path: '/feed', linkLabel: 'Open the feed',
    title: 'A feed with photos',
    text: 'Share career moments with pictures and save posts you want to read again.',
  },
  {
    id: 'phone-hiring', layout: 'tile', audiences: ['employer'], path: '/employer-dashboard', linkLabel: 'Open on your phone',
    title: 'Hiring from your phone',
    text: 'Discover, Jobs, Inbox, Home and Company: five tabs that put hiring one thumb away.',
  },
  {
    id: 'notifications', layout: 'tile', audiences: ['everyone'], path: '/notifications', linkLabel: 'Open notifications',
    title: 'Clearer notifications',
    text: 'Grouped by day, with filters for activity, unread and updates.',
  },
  {
    id: 'emails', layout: 'tile', audiences: ['everyone'], path: '/dashboard', linkLabel: 'Open Lansa',
    title: 'Better emails',
    text: 'Every email from Lansa has the new look and tells you clearly who it is about.',
  },
  {
    id: 'speed', layout: 'tile', audiences: ['everyone'], path: '/dashboard', linkLabel: 'Try it',
    title: 'Much faster',
    text: 'Lansa opens quicker and uses less data, especially on your phone.',
  },
  {
    id: 'pricing', layout: 'tile', audiences: ['everyone'], path: '/pricing', linkLabel: 'See pricing',
    title: 'Pricing made simple',
    text: 'One clear page that shows what is free and what each plan includes.',
  },
  {
    id: 'insight', layout: 'tile', audiences: ['employer'], path: '/browse-candidates', linkLabel: 'Browse candidates',
    title: 'Smarter match insights',
    text: 'See at a glance why a certified candidate could fit the roles you are hiring for.',
  },
];
