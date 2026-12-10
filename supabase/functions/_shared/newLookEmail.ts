// The "Lansa got a new look" newsletter: photo visuals, single-column stories, two- and three-column grids.
import { button, C, esc, FONT, link, p, renderEmail, SITE } from './emailLayout.ts';
import { AUDIENCE_LABEL, NEW_LOOK, NEW_LOOK_UPDATES, type Audience, type NewLookUpdate } from './newLookContent.ts';

const ASSET = `${SITE}/__l5e/assets-v1`;
/** Photo visuals with floating interface pieces (1200x800 JPG), one per illustrated update. */
export const NEW_LOOK_IMAGES: Record<string, { src: string; alt: string }> = {
  hero: { src: `${ASSET}/3170c189-caf8-4fe2-88de-73ce8634b09b/lansa-newlook-hero.jpg`, alt: 'A woman using the new Lansa on her phone' },
  events: { src: `${ASSET}/982052d2-54d6-408d-a707-72729a47ee9e/lansa-newlook-events.jpg`, alt: 'Two people connecting at an event with their Lansa pass' },
  swipe: { src: `${ASSET}/054922b7-582a-4e53-b39b-5d531c6f693d/lansa-newlook-swipe.jpg`, alt: 'Swiping a vacancy card to match' },
  coach: { src: `${ASSET}/b54c1ae2-5ced-4974-aa2e-ba9fec2effd4/lansa-newlook-coach.jpg`, alt: 'Chatting with the LANSA coach' },
  learning: { src: `${ASSET}/81ffb0d7-18b9-42da-a373-003acaeb58cd/lansa-newlook-learning.jpg`, alt: 'Learning with guides and videos' },
  cert: { src: `${ASSET}/ceb82484-ecd3-42f4-b114-e5568d1884fd/lansa-newlook-cert.jpg`, alt: 'A certified hospitality professional' },
  profile: { src: `${ASSET}/248884c6-220e-44b8-8999-1abf1c2437c3/lansa-newlook-profile.jpg`, alt: 'A new CV and shareable profile' },
  employer: { src: `${ASSET}/3675cad2-2d86-4caa-a7f2-95d5a30e0e89/lansa-newlook-employer.jpg`, alt: 'Two business owners reviewing candidates' },
  mentor: { src: `${ASSET}/743a8f02-53c0-4bbc-a1c0-e09a1b9a1e51/lansa-newlook-mentor.jpg`, alt: 'A mentor recording a lesson' },
};

const TONE: Record<Audience, { bg: string; fg: string }> = {
  everyone: { bg: '#e8eaf8', fg: C.navy },
  job_seeker: { bg: '#e3eefe', fg: '#1b5fc7' },
  employer: { bg: '#ffeedd', fg: '#b4530a' },
  mentor: { bg: '#dcf5f2', fg: '#0d7d74' },
};
const BAR = [C.mango, C.coral, C.lagoon, C.blue];

/** The "who is this for" badges shown on every update. */
export function audienceBadges(audiences: Audience[]): string {
  return audiences.map((a) =>
    `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border-radius:999px;background:${TONE[a].bg};color:${TONE[a].fg};font-family:${FONT};font-size:11px;font-weight:800;letter-spacing:0.3px;line-height:1.3;white-space:nowrap">${esc(AUDIENCE_LABEL[a])}</span>`).join('');
}

const textLink = (u: NewLookUpdate) =>
  `<a href="${esc(link(u.path))}" style="font-family:${FONT};font-size:14px;font-weight:800;color:${C.blue};text-decoration:none">${esc(u.linkLabel)} &rarr;</a>`;

const img = (id: string, width: number, radius = 16) => {
  const i = NEW_LOOK_IMAGES[id];
  return i ? `<img src="${i.src}" width="${width}" alt="${esc(i.alt)}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0;border-radius:${radius}px">` : '';
};

function points(items: string[] = []): string {
  const rows = items.map((t, i) =>
    `<tr><td style="padding:7px 10px 0 0;vertical-align:top;font-size:0;line-height:0"><div style="width:8px;height:8px;background:${BAR[i % 4]};border-radius:${i % 2 ? 8 : 3}px">&nbsp;</div></td>
     <td style="padding:0 0 8px;font-family:${FONT};font-size:14px;line-height:1.5;color:${C.ink}">${esc(t)}</td></tr>`).join('');
  return rows ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 6px">${rows}</table>` : '';
}

/** Single-column story: big picture, badges, title, text, points, link. */
function feature(u: NewLookUpdate): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 34px"><tr><td>
    ${img(u.id, 528, 18)}
    <div style="padding:16px 0 0">${audienceBadges(u.audiences)}</div>
    <h2 style="margin:4px 0 8px;font-family:${FONT};font-size:23px;line-height:1.22;font-weight:800;letter-spacing:-0.3px;color:${C.navy}">${esc(u.title)}</h2>
    <p style="margin:0 0 12px;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.ink}">${esc(u.text)}</p>
    ${points(u.points)}
    ${textLink(u)}
  </td></tr></table>`;
}

/** Columns that sit side by side on wide screens and stack on phones (no media queries needed). */
function columns(cells: string[], perRow: number, colWidth: number): string {
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += perRow) {
    const group = cells.slice(i, i + perRow);
    const cols = group.map((c) =>
      `<!--[if mso]><td valign="top" width="${colWidth}"><![endif]--><div style="display:inline-block;width:100%;max-width:${colWidth}px;vertical-align:top;text-align:left;line-height:1.4">${c}</div><!--[if mso]></td><![endif]-->`).join('');
    rows.push(`<div style="font-size:0;line-height:0;text-align:center"><!--[if mso]><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><![endif]-->${cols}<!--[if mso]></tr></table><![endif]--></div>`);
  }
  return rows.join('');
}

function pairCard(u: NewLookUpdate): string {
  return `<div style="padding:0 6px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.tint};border-radius:18px"><tr><td style="padding:8px 8px 0">${img(u.id, 236, 12)}</td></tr>
    <tr><td style="padding:14px 16px 18px">
      <div>${audienceBadges(u.audiences)}</div>
      <h3 style="margin:2px 0 6px;font-family:${FONT};font-size:17px;line-height:1.25;font-weight:800;color:${C.navy}">${esc(u.title)}</h3>
      <p style="margin:0 0 10px;font-family:${FONT};font-size:14px;line-height:1.55;color:${C.ink}">${esc(u.text)}</p>
      ${textLink(u)}
    </td></tr></table></div>`;
}

function tile(u: NewLookUpdate, i: number): string {
  return `<div style="padding:0 5px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border:1px solid ${C.line};border-radius:14px"><tr>
    <td style="padding:14px 14px 16px">
      <div style="width:22px;height:6px;background:${BAR[i % 4]};border-radius:6px;font-size:0;line-height:0;margin:0 0 10px">&nbsp;</div>
      <div>${audienceBadges(u.audiences)}</div>
      <h3 style="margin:2px 0 5px;font-family:${FONT};font-size:15px;line-height:1.25;font-weight:800;color:${C.navy}">${esc(u.title)}</h3>
      <p style="margin:0;font-family:${FONT};font-size:13px;line-height:1.5;color:${C.ink}">${esc(u.text)}</p>
    </td></tr></table></div>`;
}

const sectionTitle = (text: string) =>
  `<div style="margin:6px 0 16px;font-family:${FONT};font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${C.orange}">${esc(text)}</div>`;

/** `unsubscribeUrl` is required: a newsletter never renders without its opt-out link. */
export function generateNewLookEmail(firstName: string | null | undefined, unsubscribeUrl: string): { subject: string; html: string } {
  if (!/^https:\/\//.test(unsubscribeUrl || '')) throw new Error('The newsletter needs an unsubscribe link');
  const of = (layout: NewLookUpdate['layout']) => NEW_LOOK_UPDATES.filter((u) => u.layout === layout);
  const allUrl = link(NEW_LOOK.allChangesPath);
  const legend = `<div style="margin:0 0 26px">${audienceBadges(['everyone', 'job_seeker', 'employer', 'mentor'])}</div>`;
  const body =
    p(`Hi ${esc(firstName || 'there')},`) +
    p(esc(NEW_LOOK.intro)) +
    legend +
    `<div style="margin:0 0 34px">${button(NEW_LOOK.allChangesLabel, allUrl)}</div>` +
    sectionTitle('The big ones') +
    of('feature').map(feature).join('') +
    sectionTitle('Rebuilt for you') +
    `<div style="margin:0 -6px 14px">${columns(of('pair').map(pairCard), 2, 264)}</div>` +
    sectionTitle('And there is more') +
    `<div style="margin:0 -5px 22px">${columns(of('tile').map(tile), 3, 176)}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.navy};border-radius:18px;margin:0 0 4px"><tr><td align="center" style="padding:28px 22px 30px">
      <div style="font-family:${FONT};font-size:22px;line-height:1.25;font-weight:800;color:#ffffff;margin:0 0 8px">See it for yourself</div>
      <div style="font-family:${FONT};font-size:15px;line-height:1.55;color:#d7dcf7;margin:0 0 18px">Every change, in one place, with who it is for.</div>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td style="background:#ffffff;border-radius:999px"><a href="${esc(allUrl)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:16px;font-weight:800;color:${C.black};text-decoration:none;border-radius:999px">${esc(NEW_LOOK.allChangesLabel)}</a></td></tr></table>
    </td></tr></table>`;
  return {
    subject: NEW_LOOK.subject,
    html: renderEmail({
      preheader: NEW_LOOK.preheader, banner: null, hero: NEW_LOOK_IMAGES.hero,
      eyebrow: NEW_LOOK.eyebrow, title: NEW_LOOK.title, body,
      footer: 'You are receiving this newsletter from Lansa. Account emails such as sign-in, matches and messages are separate.',
      unsubscribeUrl,
    }),
  };
}
