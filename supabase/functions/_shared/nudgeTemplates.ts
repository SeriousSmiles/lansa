import { bullets, C, esc, p, renderEmail, small } from './emailLayout.ts';


const APP_URL = 'https://lansa.online';

export interface MissingStep {
  key: string;
  label: string;
  cta_route?: string;
}

export interface NudgeContext {
  firstName?: string | null;
  missingSteps: MissingStep[];
  score: number;
}

function shell(title: string, bodyHtml: string, ctaLabel: string, ctaUrl: string): string {
  return renderEmail({
    preheader: title, banner: 'progress', eyebrow: 'Your profile', title, body: bodyHtml,
    cta: { label: ctaLabel, url: ctaUrl },
    footer: 'You signed up for Lansa with this email. These reminders stop on their own after a few messages.',
  });
}

function missingList(steps: MissingStep[]): string {
  const top = steps.slice(0, 3).map((s) => s.label).filter(Boolean);
  if (!top.length) return '';
  return `<p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:12px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:${C.muted}">Still missing</p>${bullets(top)}`;
}

const greeting = (name?: string | null) => (name ? `Hi ${esc(name)},` : 'Hi there,');

export interface NudgeTemplate {
  subject: string;
  html: string;
}

export function buildNudge(step: number, ctx: NudgeContext): NudgeTemplate {
  const url = `${APP_URL}/profile`;
  const name = ctx.firstName?.trim() || null;

  switch (step) {
    case 1:
      return {
        subject: 'Your Lansa profile is waiting',
        html: shell(`You started, let's finish it`, p(`${greeting(name)} you signed up for Lansa but your profile is only <strong>${ctx.score}% ready</strong>. A few minutes is all it takes to get matched with real opportunities.`) + missingList(ctx.missingSteps) + small('Takes 2–3 minutes. No CV needed.'), 'Finish my profile', url),
      };
    case 2:
      return {
        subject: `You're ${ctx.score}% there, here's what's left`,
        html: shell(`3 things between you and getting found`, p(`${greeting(name)} employers can't match you with roles yet because your profile is incomplete. Here's exactly what's blocking you:`) + missingList(ctx.missingSteps), 'Fix it now', url),
      };
    case 3:
      return {
        subject: 'Candidates who finish get 4× more views',
        html: shell(`Complete profiles get found`, p(`${greeting(name)} candidates with a finished profile receive significantly more views from employers on Lansa. Yours is at <strong>${ctx.score}%</strong>.`) + missingList(ctx.missingSteps), 'Complete my profile', url),
      };
    case 4:
      return {
        subject: 'Last push, your Lansa profile',
        html: shell(`We'll stop emailing soon`, p(`${greeting(name)} this is one of the last nudges we'll send. If you still want a shot at the roles on Lansa, take 3 minutes to finish your profile.`) + missingList(ctx.missingSteps), 'Finish now', url),
      };
    case 5:
    default:
      return {
        subject: 'Final email, your Lansa profile',
        html: shell(`We won't email again`, p(`${greeting(name)} this is our final nudge. Your profile is still waiting if you change your mind. After this we'll stop emailing about onboarding.`), 'Open Lansa', url),
      };
  }
}

export const STEP_DELAYS_HOURS: Record<number, number> = {
  1: 24,
  2: 72,
  3: 24 * 7,
  4: 24 * 14,
  5: 24 * 30,
};

export const STEP_TEMPLATE_KEY: Record<number, string> = {
  1: 'nudge_day1_welcome_back',
  2: 'nudge_day3_what_youre_missing',
  3: 'nudge_day7_social_proof',
  4: 'nudge_day14_last_push',
  5: 'nudge_day30_goodbye',
};