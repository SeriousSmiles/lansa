// One frame for every LANSA email: logo, painted banner, confetti, headline, body, pill button, footer.
// Email clients ignore stylesheets and web fonts, so everything is inline tables with safe fallbacks.

export const SITE = 'https://lansa.online';
export const FROM = 'Lansa <noreply@notification.lansa.online>';

const ASSET = `${SITE}/__l5e/assets-v1`;
const LOGO = `${ASSET}/a6d23c36-bec1-477c-a5e3-86c566c5402c/lansa-email-logo.png`;

/** Painted banners (1200x480 JPG, confetti painted in). One per email family. */
export const BANNERS = {
  match: { src: `${ASSET}/f5497896-a903-4eb8-aa58-9367d859b603/lansa-email-match.jpg`, alt: 'A job seeker and a business owner shaking hands' },
  message: { src: `${ASSET}/3271df14-654b-4733-98da-c10332f14b87/lansa-email-message.jpg`, alt: 'Someone reading a new message on their phone' },
  interest: { src: `${ASSET}/faf064d0-a73c-4caf-bc89-917a04edff08/lansa-email-interest.jpg`, alt: 'A candidate who has just been noticed' },
  hiring: { src: `${ASSET}/d40e2c24-c705-40ee-af6c-3c35fcce7ef3/lansa-email-hiring.jpg`, alt: 'Two people reviewing candidates together' },
  team: { src: `${ASSET}/7be0c567-8345-4bfc-9e58-49729b633009/lansa-email-team.jpg`, alt: 'A team welcoming a new colleague' },
  progress: { src: `${ASSET}/6e4b3361-848e-41da-a6ce-386e18d2d8e5/lansa-email-progress.jpg`, alt: 'Someone building their profile' },
  news: { src: `${ASSET}/3923f7b1-6be8-47c4-b27c-3224cea11240/lansa-email-news.jpg`, alt: 'Someone announcing good news' },
} as const;
export type BannerKey = keyof typeof BANNERS;

export const C = {
  navy: '#191f71', ink: '#1f2547', muted: '#5a6390', line: '#e4e9f5', page: '#f3f6fc', tint: '#f5f8ff',
  blue: '#2d7bef', orange: '#f5693d', mango: '#ff9f1c', coral: '#f2667a', lagoon: '#1fb5a8', black: '#111111',
};
export const FONT = "'Urbanist','Public Sans','Segoe UI',Helvetica,Arial,sans-serif";

/** Escapes text that came from a person or the database before it goes into HTML. */
export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Turns an in-app path into a full link; only lansa.online or https links pass. */
export const link = (url?: string | null, fallback = '/dashboard'): string => {
  const u = (url || '').trim();
  if (/^https:\/\//i.test(u)) return u;
  return `${SITE}${u.startsWith('/') ? u : fallback}`;
};

const PIECES: Array<[string, 'sq' | 'dot', number, number]> = [
  [C.mango, 'sq', 10, 6], [C.lagoon, 'dot', 7, 0], [C.coral, 'sq', 8, 9], [C.blue, 'dot', 9, 3], [C.mango, 'dot', 6, 10],
  [C.coral, 'sq', 11, 1], [C.lagoon, 'sq', 8, 8], [C.blue, 'sq', 9, 4], [C.mango, 'dot', 8, 0], [C.coral, 'dot', 6, 9], [C.lagoon, 'sq', 10, 3],
];

/** The confetti brand pattern as a row of small rounded squares and dots. */
export function confetti(): string {
  const cells = PIECES.map(([color, kind, size, top]) =>
    `<td style="padding:${top}px 9px 0;font-size:0;line-height:0;vertical-align:top"><div style="width:${size}px;height:${size}px;background:${color};border-radius:${kind === 'dot' ? size : 3}px;font-size:0;line-height:0">&nbsp;</div></td>`).join('');
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr>${cells}</tr></table>`;
}

export const p = (html: string): string =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.6;color:${C.ink}">${html}</p>`;

export const small = (html: string): string =>
  `<p style="margin:16px 0 0;font-family:${FONT};font-size:13px;line-height:1.5;color:${C.muted}">${html}</p>`;

export const strong = (text: unknown): string => `<strong style="color:${C.navy}">${esc(text)}</strong>`;

/** Label/value rows. Values are escaped here. */
export function facts(rows: Array<[string, unknown]>): string {
  const body = rows.filter(([, v]) => String(v ?? '').trim()).map(([k, v], i) =>
    `<tr><td style="padding:12px 16px;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${FONT};font-size:13px;color:${C.muted};white-space:nowrap;width:1%">${esc(k)}</td>
     <td style="padding:12px 16px;${i ? `border-top:1px solid ${C.line};` : ''}font-family:${FONT};font-size:15px;font-weight:700;color:${C.navy}">${esc(v)}</td></tr>`).join('');
  return body ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;background:${C.tint};border-radius:14px">${body}</table>` : '';
}

/** A tinted note with a colour bar; pass already-safe HTML. */
export function callout(html: string, color: string = C.lagoon): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px"><tr>
    <td style="width:5px;background:${color};border-radius:5px;font-size:0;line-height:0">&nbsp;</td>
    <td style="padding:14px 18px;background:${C.tint};border-radius:0 14px 14px 0;font-family:${FONT};font-size:15px;line-height:1.55;color:${C.ink}">${html}</td></tr></table>`;
}

/** Someone's own words (a note or message preview). Text is escaped here. */
export function quote(text: string, by?: string | null): string {
  return callout(`<span style="font-style:italic">&ldquo;${esc(text)}&rdquo;</span>${by ? `<br><span style="font-size:13px;color:${C.muted}">${esc(by)}</span>` : ''}`, C.blue);
}

export function bullets(items: string[]): string {
  const rows = items.map((t, i) => {
    const color = [C.mango, C.coral, C.lagoon, C.blue][i % 4];
    return `<tr><td style="padding:7px 12px 0 0;vertical-align:top;font-size:0;line-height:0"><div style="width:9px;height:9px;background:${color};border-radius:${i % 2 ? 9 : 3}px">&nbsp;</div></td>
      <td style="padding:0 0 10px;font-family:${FONT};font-size:15px;line-height:1.5;color:${C.ink}">${esc(t)}</td></tr>`;
  }).join('');
  return rows ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px">${rows}</table>` : '';
}

export interface CardPerson { name: string; subtitle?: string | null; image?: string | null }

/** The person or company the email is about: photo or logo when there is one, initial otherwise. */
export function personCard(person: CardPerson, tone: string = C.lagoon): string {
  const safeImg = /^https:\/\//i.test(person.image || '') ? person.image! : null;
  const initial = esc((person.name.trim()[0] || 'L').toUpperCase());
  const avatar = safeImg
    ? `<img src="${esc(safeImg)}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;border-radius:28px;border:0;object-fit:cover;background:#ffffff">`
    : `<div style="width:56px;height:56px;border-radius:28px;background:${tone};color:#ffffff;font-family:${FONT};font-size:24px;font-weight:800;line-height:56px;text-align:center">${initial}</div>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;background:${C.tint};border-radius:16px"><tr>
    <td style="padding:16px 0 16px 16px;width:56px;vertical-align:middle">${avatar}</td>
    <td style="padding:16px;vertical-align:middle;font-family:${FONT}">
      <div style="font-size:18px;font-weight:800;color:${C.navy};line-height:1.25">${esc(person.name)}</div>
      ${person.subtitle ? `<div style="font-size:14px;color:${C.muted};margin-top:3px">${esc(person.subtitle)}</div>` : ''}
    </td></tr></table>`;
}

export function button(label: string, url: string, color: string = C.black): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0"><tr>
    <td style="background:${color};border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:15px 30px;font-family:${FONT};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${esc(label)}</a></td></tr></table>`;
}

export interface EmailFrame {
  /** Short line shown by inboxes next to the subject. */
  preheader: string;
  /** Painted banner at the top; null for sober emails. */
  banner: BannerKey | null;
  /** A one-off top picture (hosted https JPG) used instead of a family banner. */
  hero?: { src: string; alt: string };
  eyebrow?: string;
  /** Plain text; escaped here. */
  title: string;
  /** Already-built HTML from the helpers above. */
  body: string;
  cta?: { label: string; url: string; color?: string };
  /** Why this person got the email. Plain text. */
  footer?: string;
  /** Marketing mail only: the signed opt-out page for this recipient, shown as a visible footer link. */
  unsubscribeUrl?: string;
}

export function renderEmail(f: EmailFrame): string {
  const b = f.hero ?? (f.banner ? BANNERS[f.banner] : null);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(f.title)}</title></head>
<body style="margin:0;padding:0;background:${C.page};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page};font-size:1px;line-height:1px">${esc(f.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.page}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:24px;overflow:hidden">
  <tr><td align="center" style="padding:26px 24px 18px"><a href="${SITE}" style="text-decoration:none"><img src="${LOGO}" width="104" height="36" alt="Lansa" style="display:block;border:0;width:104px;height:36px"></a></td></tr>
  ${b ? `<tr><td style="padding:0 16px"><img src="${b.src}" width="568" alt="${esc(b.alt)}" style="display:block;width:100%;max-width:568px;height:auto;border:0;border-radius:18px"></td></tr>` : `<tr><td style="padding:2px 0 6px">${confetti()}</td></tr>`}
  <tr><td style="padding:30px 36px 8px">
    ${f.eyebrow ? `<div style="margin:0 0 10px;font-family:${FONT};font-size:12px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:${C.orange}">${esc(f.eyebrow)}</div>` : ''}
    <h1 style="margin:0 0 18px;font-family:${FONT};font-size:30px;line-height:1.18;font-weight:800;letter-spacing:-0.4px;color:${C.navy}">${esc(f.title)}</h1>
    ${f.body}
    ${f.cta ? button(f.cta.label, f.cta.url, f.cta.color) : ''}
  </td></tr>
  <tr><td style="padding:30px 0 0">${confetti()}</td></tr>
  <tr><td align="center" style="padding:20px 36px 30px;font-family:${FONT};font-size:12px;line-height:1.6;color:${C.muted}">
    <strong style="color:${C.navy}">Lansa</strong> &middot; Careers and hiring in Cura&ccedil;ao<br>
    ${f.footer ? `${esc(f.footer)}<br>` : ''}${f.unsubscribeUrl ? `<a href="${esc(f.unsubscribeUrl)}" style="color:${C.muted};text-decoration:underline">Unsubscribe from Lansa newsletters</a> &middot; ` : ''}<a href="${SITE}" style="color:${C.muted}">lansa.online</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}
