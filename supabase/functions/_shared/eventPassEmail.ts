// Pass email template. Schedule wording mirrors src/lib/events/contactCard.ts eventSchedule (keep in sync).
import QRCode from 'npm:qrcode@1.5.4';
import { confetti } from './emailLayout.ts';

export const SITE = 'https://lansa.online';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export type PassEvent = { title?: string | null; slug: string; venue?: string | null; event_date?: string | null; start_time?: string | null; time_note?: string | null; starts_at?: string | null; ends_at?: string | null; timezone?: string | null; brand_color?: string | null; host_mark?: string | null };

const hm = (iso: string, tz: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value])) as Record<string, string>;
  return { ymd: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` };
};

const TZ_LABELS: Record<string, string> = { 'America/Curacao': 'Curaçao time', 'America/Aruba': 'Aruba time', 'America/Caracas': 'Venezuela time', 'America/New_York': 'New York time', 'Europe/Amsterdam': 'Amsterdam time', UTC: 'UTC' };
export const tzLabel = (tz?: string | null) => { const z = tz || 'America/Curacao'; return TZ_LABELS[z] || `${z.split('/').pop()!.replace(/_/g, ' ')} time`; };

/** Local date (event_date, never the UTC date) and local start–end range in the event time zone. */
export function schedule(ev: PassEvent) {
  const tz = ev.timezone || 'America/Curacao';
  const ymd = ev.event_date || (ev.starts_at ? hm(ev.starts_at, tz).ymd : '');
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return { date: null as string | null, time: null as string | null };
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const note = (ev.time_note || '').trim();
  const t = /^(\d{2}):(\d{2})/.exec(ev.start_time || '');
  const start = t ? `${t[1]}:${t[2]}` : ev.starts_at ? hm(ev.starts_at, tz).hm : null;
  const end = start && ev.ends_at ? hm(ev.ends_at, tz).hm : null;
  return { date: `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    time: start ? [note, `${end ? `${start}–${end}` : start} ${tzLabel(tz)}`].filter(Boolean).join(' · ') : [note, 'time to be confirmed'].filter(Boolean).join(' · ') };
}

/** Builds the pass email. The QR has a 4-module quiet zone and is rendered locally. */
export async function renderPassEmail(opts: { ev: PassEvent; firstName: string; passCode: string; test?: boolean }) {
  // Host-branded events use their own color for the header, CTA and code; others keep LANSA navy.
  const ink = /^#[0-9a-f]{6}$/i.test(opts.ev.brand_color || '') ? opts.ev.brand_color! : '#191f71';
  const hosts = opts.ev.host_mark === 'uoc_konekta' ? 'University of Curaçao × Konektá' : null;
  const title = (opts.ev.title || '').trim() || 'your event';
  const passUrl = `${SITE}/e/${encodeURIComponent(opts.ev.slug)}/pass`;
  const png = await QRCode.toBuffer(opts.passCode, { type: 'png', width: 480, margin: 4, errorCorrectionLevel: 'M', color: { dark: ink, light: '#ffffff' } });
  let bin = ''; const bytes = new Uint8Array(png); for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  const b64 = btoa(bin);
  const { date, time } = schedule(opts.ev);
  const facts = [date, time, opts.ev.venue].filter(Boolean) as string[];
  const factsHtml = facts.length ? facts.map((f) => `<div style="font-size:14px;margin-top:4px;opacity:.9">${esc(f)}</div>`).join('') : '<div style="font-size:14px;margin-top:4px;opacity:.9">Date, time and place will be shared by the host.</div>';
  const banner = opts.test ? '<tr><td style="background:#fde7df;color:#8a2c12;padding:10px 20px;font-size:13px;font-weight:700;text-align:center">TEST PASS · sample only · not valid for entry</td></tr>' : '';
  const html = `<!doctype html><html><body style="margin:0;background:#f3f6fc;font-family:Arial,sans-serif;color:#191f71">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="100%" style="max-width:440px;background:#ffffff;border-radius:20px;overflow:hidden" cellpadding="0" cellspacing="0">${banner}
<tr><td style="background:${ink};color:#ffffff;padding:28px 28px 22px">${hosts ? `<div style="font-size:12px;font-weight:700;margin-bottom:10px">${esc(hosts)}</div>` : ''}<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.75">${opts.test ? 'Test pass' : 'Your event pass'}</div>
<div style="font-size:26px;font-weight:800;margin-top:6px">${esc(title)}</div>${factsHtml}</td></tr>
<tr><td style="padding:16px 0 0">${confetti()}</td></tr>
<tr><td align="center" style="padding:16px 28px 28px">
<p style="margin:0 0 18px;font-size:15px">Hi ${esc(opts.firstName)}, ${opts.test ? 'this is a sample of the Konektá pass email.' : "you're in. Show this code at the entrance."}</p>
<img src="cid:event-pass-qr" width="240" height="240" alt="Pass QR code" style="display:block;border:0"/>
<p style="margin:16px 0 4px;font-size:12px;color:#5a6390">Pass code</p>
<p style="margin:0;font-size:22px;font-weight:700;letter-spacing:3px;color:${ink}">${esc(opts.passCode)}</p>
<p style="margin:24px 0 0"><a href="${passUrl}" style="display:inline-block;background:${ink};color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700">Open my pass</a></p>
<p style="margin:10px 0 0;font-size:12px;color:#5a6390">Or open ${esc(passUrl)}</p>
<p style="margin:14px 0 0;font-size:12px;color:#5a6390">The QR code is also attached as an image.</p>
</td></tr><tr><td style="padding:0 0 14px">${confetti()}</td></tr><tr><td align="center" style="padding:0 0 22px;font-size:11px;color:#8a92b8">Powered by Lansa</td></tr></table></td></tr></table></body></html>`;
  const text = `${opts.test ? '[TEST PASS - not valid for entry]\n' : ''}${hosts ? `${hosts} present\n` : ''}Hi ${opts.firstName}, ${opts.test ? 'this is a sample pass' : "you're in"} for ${title}.\n${facts.join('\n')}\nPass code: ${opts.passCode}\nOpen your pass: ${passUrl}`;
  return { subject: `${opts.test ? '[TEST] ' : ''}Your pass for ${title}`, html, text, attachments: [{ filename: 'lansa-pass.png', content: b64, content_id: 'event-pass-qr' }] };
}
