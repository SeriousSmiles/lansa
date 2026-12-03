import { roleText } from '@/lib/events/eventModel';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Loader2, RotateCcw, Share2 } from 'lucide-react';
import { buildVCard, formatPhone, shareUrl, type VCardInput } from '@/lib/events/contactCard';

export type CardFace = { first: string; last: string; headline?: string | null; org?: string | null; role: 'student' | 'company'; roleStyle?: string | null; photo?: string | null; eventTitle: string; phone?: string | null; email?: string | null; token?: string | null };

export function vcardFile(v: VCardInput) {
  const name = `${v.first}-${v.last}`.replace(/[^\p{L}\p{N}-]+/gu, '-') || 'contact';
  return new File([buildVCard(v)], `${name}.vcf`, { type: 'text/vcard' });
}

export function downloadVCard(v: VCardInput) {
  const f = vcardFile(v); const url = URL.createObjectURL(f);
  const a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareVCard(v: VCardInput) {
  const f = vcardFile(v);
  try {
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: `${v.first} ${v.last}` }); return; }
    if (navigator.share) { await navigator.share({ title: `${v.first} ${v.last}`, url: shareUrl(v.token) }); return; }
  } catch (e: any) { if (e?.name === 'AbortError') return; }
  downloadVCard(v);
}

const initials = (a: string, b: string) => `${a[0] || ''}${b[0] || ''}`.toUpperCase();

/** Large portrait card; the back holds a contact QR (vCard), visually distinct from the admission pass. */
export function ConnectionCard({ face, flippable = true }: { face: CardFace; flippable?: boolean }) {
  const [back, setBack] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const vc: VCardInput | null = face.token ? { first: face.first, last: face.last, org: face.org, title: face.headline, phone: face.phone, email: face.email, token: face.token, eventTitle: face.eventTitle } : null;
  const vcText = vc ? buildVCard(vc) : '';
  useEffect(() => {
    if (!vcText) { setQr(null); return; }
    QRCode.toDataURL(vcText, { width: 520, margin: 4, errorCorrectionLevel: 'L', color: { dark: '#191f71', light: '#ffffff' } }).then(setQr);
  }, [vcText]);
  const sub = face.headline || (face.role === 'company' && face.org ? face.org : roleText(face.role, face.roleStyle).label);

  return (
    <div className={`cx-card${back ? ' is-back' : ''}`}>
      <div className="cx-card-inner">
        <section className="cx-face cx-front" aria-hidden={back} aria-label="Connection card">
          {face.photo ? <img className="cx-photo" src={face.photo} alt={`Portrait of ${face.first} ${face.last}`} /> : <div className="cx-photo cx-initials" role="img" aria-label={`${face.first} ${face.last}`}>{initials(face.first, face.last)}</div>}
          <span className="cx-event">{face.eventTitle}</span>
          <div className="cx-info">
            <span className="cx-role">{face.role === 'company' ? (face.roleStyle === 'individual_organization' ? 'Organization' : 'Company') : roleText(face.role, face.roleStyle).label}</span>
            <strong className="cx-name">{face.first} {face.last}</strong>
            <span className="cx-sub">{sub}</span>
            {face.role === 'company' && face.org && face.headline && <span className="cx-sub">{face.org}</span>}
          </div>
        </section>
        <section className="cx-face cx-backface" aria-hidden={!back} aria-label="Contact QR code">
          <span className="cx-tag">Contact card · not an entry pass</span>
          <div className="cx-qr">{vc ? (qr ? <img src={qr} alt={`Contact QR for ${face.first} ${face.last}. Scan with a phone camera to add to Contacts.`} /> : <Loader2 className="h-6 w-6 animate-spin" />) : <p>Save your card to create your contact QR.</p>}</div>
          <strong className="cx-name cx-name-sm">{face.first} {face.last}</strong>
          <span className="cx-sub">{[formatPhone(face.phone), face.email].filter(Boolean).join(' · ') || 'Name only'}</span>
          {vc && <div className="cx-back-actions">
            <button type="button" className="cx-chip" onClick={() => downloadVCard(vc)}><Download className="h-4 w-4" /> Save .vcf</button>
            <button type="button" className="cx-chip" onClick={() => shareVCard(vc)}><Share2 className="h-4 w-4" /> Share</button>
          </div>}
        </section>
      </div>
      {flippable && <button type="button" className="cx-flip" onClick={() => setBack(!back)} aria-pressed={back}><RotateCcw className="h-4 w-4" /> {back ? 'Show front' : 'Show contact QR'}</button>}
    </div>
  );
}
