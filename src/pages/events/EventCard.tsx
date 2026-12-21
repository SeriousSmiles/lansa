import { roleText } from '@/lib/events/eventModel';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Camera, CheckCircle2, Loader2, Pencil, Ticket, Trash2, X } from 'lucide-react';
import { EventShell } from '@/components/events/EventShell';
import { rememberEvent } from '@/lib/events/eventReturn';
import { ConnectionCard } from '@/components/events/ConnectionCard';
import { EventUnavailable, useSession } from './EventCampaign';
import { isOwnPortraitUrl } from '@/lib/events/contactCard';
import { fetchCampaignBySlug, fetchHostName, fetchMyCard, fetchMyRegistration, saveMyCard, fetchLatestCard, fetchMyCampaignIds } from '@/lib/events/eventService';
import { CURACAO_PREFIX, formatPhone, normalizePhone } from '@/lib/events/contactCard';
import { useProfileImage } from '@/hooks/profile/useProfileImage';
import { validateProfilePhoto } from '@/components/onboarding/carousel/onboardingFlowModel';

/** Attendee's own event-scoped connection card: edit, preview with flip, save and share. */
export default function EventCard() {
  const { slug = '' } = useParams();
  const [sp] = useSearchParams();
  const welcome = sp.get('welcome') === '1';
  useEffect(() => { rememberEvent(slug); }, [slug]);
  const session = useSession();
  const user = session?.user;
  const qc = useQueryClient();
  const { data: ev, isLoading } = useQuery({ queryKey: ['event', slug], queryFn: () => fetchCampaignBySlug(slug) });
  const { data: host } = useQuery({ queryKey: ['event-host', slug], queryFn: () => fetchHostName(slug), enabled: !!ev?.is_published });
  const { data: reg, isLoading: regLoading } = useQuery({ queryKey: ['event-reg', ev?.id, user?.id], queryFn: () => fetchMyRegistration(ev!.id, user!.id), enabled: !!ev && !!user });
  const { data: card, isLoading: cardLoading } = useQuery({ queryKey: ['event-card', user?.id, reg?.id], queryFn: () => fetchMyCard(reg!.id), enabled: !!reg });

  const { data: previous, isLoading: prevLoading } = useQuery({ queryKey: ['event-card', user?.id, 'latest'], queryFn: () => fetchLatestCard(user!.id), enabled: !!reg && !cardLoading && !card });
  const [reused, setReused] = useState(false);
  const [f, setF] = useState({ headline: '', phone: CURACAO_PREFIX + ' ', photo: '' as string, share_phone: true, share_email: true, share_org: true, share_photo: true });
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoErr, setPhotoErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  // Same owner-bound upload path as profile photos; it does not change the main profile picture.
  const { uploadProfileImage } = useProfileImage({ userId: user?.id, updateProfileData: async () => {} });

  useEffect(() => {
    if (loaded || cardLoading || !reg || (!card && prevLoading)) return;
    const src = card || previous;
    if (!card && previous) setReused(true);
    if (src) setF({ headline: src.headline || '', phone: src.phone ? formatPhone(src.phone) : CURACAO_PREFIX + ' ', photo: src.photo_url && isOwnPortraitUrl(src.photo_url, user?.id) ? src.photo_url : '', share_phone: src.share_phone, share_email: src.share_email, share_org: src.share_org, share_photo: src.share_photo });
    setLoaded(true);
  }, [card, cardLoading, reg, loaded, previous, prevLoading, user?.id]);

  if (isLoading || session === undefined) return <EventShell title="" visual="plain" compact bare><div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div></EventShell>;
  if (!ev || !ev.is_published) return <EventUnavailable slug={slug} />;
  const shell = (c: React.ReactNode) => <EventShell title={ev.title} host={host} visual={ev.visual_key} accent={ev.accent} cover={ev.cover_url} brand={ev.brand_color} mark={ev.host_mark} compact bare>{c}</EventShell>;
  if (!user) return shell(<div className="ev-card"><h2 className="ev-step-title">Sign in first</h2><p className="ev-lead">Sign in with the email you registered with.</p><Link className="ev-next" to={`/e/${slug}`}>Continue</Link></div>);
  if (regLoading || (reg && !loaded)) return shell(<div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div>);
  if (!reg) return shell(<div className="ev-card"><h2 className="ev-step-title">RSVP first</h2><p className="ev-lead">Your connection card is made from your event registration.</p><Link className="ev-next" to={`/e/${slug}`}>RSVP</Link></div>);

  const phone = normalizePhone(f.phone);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setSaved(null); };
  const pickPhoto = async (file?: File) => {
    if (!file || photoBusy) return;
    const invalid = validateProfilePhoto(file); if (invalid) { setPhotoErr(invalid); return; }
    setPhotoBusy(true); setPhotoErr(null);
    try { const url = await uploadProfileImage(file); if (url && isOwnPortraitUrl(url, user?.id)) set({ photo: url }); else if (url) setPhotoErr('That photo could not be used. Try another one.'); }
    catch { setPhotoErr('The photo did not upload. Try again, or keep your initials.'); }
    finally { setPhotoBusy(false); if (photoInput.current) photoInput.current.value = ''; }
  };
  const save = async () => {
    setErr(null);
    if (phone.error) return setErr(phone.error);
    setSaving(true);
    try {
      const design = { headline: f.headline.trim(), phone: phone.e164, photo_url: f.photo || null, share_phone: f.share_phone, share_email: f.share_email, share_org: f.share_org, share_photo: f.share_photo, is_shared: true };
      await saveMyCard(ev.id, design);
      // Keep one card across events: the same design updates every event this person is registered for.
      const others = (await fetchMyCampaignIds(user.id).catch(() => [] as string[])).filter((id) => id !== ev.id);
      await Promise.allSettled(others.map((id) => saveMyCard(id, design)));
      await qc.invalidateQueries({ queryKey: ['event-card', user?.id] });
      setSaved(others.length ? 'Card saved on all your events. Flip it to show your contact QR.' : 'Card saved. Flip it to show your contact QR.');
      setEditing(false);
      requestAnimationFrame(() => editButton.current?.focus());
    } catch (e: any) { setErr(e.message || 'Could not save your card.'); }
    finally { setSaving(false); }
  };
  const stopSharing = async () => {
    setSaving(true);
    try { await saveMyCard(ev.id, { headline: f.headline.trim(), phone: phone.e164, photo_url: f.photo || null, share_phone: f.share_phone, share_email: f.share_email, share_org: f.share_org, share_photo: f.share_photo, is_shared: false }); await qc.invalidateQueries({ queryKey: ['event-card', user?.id, reg.id] }); setSaved('Your card is private. Nobody new can save it.'); }
    catch (e: any) { setErr(e.message); } finally { setSaving(false); }
  };

  const face = {
    first: reg.first_name, last: reg.last_name, headline: f.headline.trim() || null, org: f.share_org ? reg.organization_name : null, role: reg.guest_role, roleStyle: ev.role_style,
    photo: f.share_photo ? f.photo || null : null, eventTitle: ev.title,
    phone: f.share_phone ? phone.e164 : null, email: f.share_email ? user.email : null, token: card?.is_shared ? card.share_token : null,
  };

  return shell(<>
    {welcome ? (
      <section className="ev-card ev-welcome-card" aria-labelledby="ev-welcome-h">
        <p className="ev-ok"><CheckCircle2 className="h-4 w-4" /> RSVP confirmed</p>
        <h2 id="ev-welcome-h" className="ev-step-title">You're on the list</h2>
        <p className="ev-lead">Your admission pass is ready and on its way to your email. Next, make a card so people you meet can save your contact. You can skip this.</p>
        <div className="ev-actions">
          <Link to={`/e/${slug}/pass`} className="ev-next"><Ticket className="h-5 w-5" /> View my admission pass</Link>
        </div>
        <Link to={`/e/${slug}/pass`} className="ev-link">Do this later</Link>
      </section>
    ) : null}
    <div className="ev-cardbar">
      <Link to={`/e/${slug}/pass`} className="ev-tool is-quiet"><ArrowLeft className="h-4 w-4" /> Back to my pass</Link>
      <button ref={editButton} type="button" className="ev-tool is-bold" aria-expanded={editing} aria-controls="event-card-editor" onClick={() => setEditing(!editing)} disabled={saving || photoBusy}>
        {editing ? <X className="h-4 w-4" /> : <Pencil className="h-4 w-4" />} {editing ? 'Close editor' : card ? 'Edit card' : 'Personalize card'}
      </button>
    </div>
    <ConnectionCard face={face} />
    {saved && !editing && <p className="ev-ok" role="status">{saved}</p>}
    {editing && <form id="event-card-editor" className="ev-card" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <h2 className="ev-step-title">{card ? 'Edit your card' : 'Make your connection card'}</h2>
      <div className="ev-readonly"><span>{reg.first_name} {reg.last_name}</span><span>{user.email}</span></div>
      <div className="ev-photo-row">
        <button type="button" className="ev-ghost" onClick={() => photoInput.current?.click()} disabled={photoBusy}>
          {photoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} {photoBusy ? 'Uploading…' : f.photo ? 'Change portrait' : 'Add portrait'}</button>
        {f.photo && <button type="button" className="ev-link" onClick={() => set({ photo: '' })}><Trash2 className="h-4 w-4" /> Remove</button>}
        <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" tabIndex={-1} aria-label="Portrait photo" onChange={(e) => pickPhoto(e.target.files?.[0])} />
      </div>
      <p className={`ev-hint${photoErr ? ' ev-hint-err' : ''}`} role={photoErr ? 'alert' : undefined}>{photoErr || 'Optional. Without a photo your initials are shown. JPG or PNG, up to 5 MB.'}</p>
      <label className="ev-field"><span>{roleText(reg.guest_role, ev.role_style).headline}</span>
        <input maxLength={80} value={f.headline} onChange={(e) => set({ headline: e.target.value })} placeholder={roleText(reg.guest_role, ev.role_style).headlineEg} /></label>
      <label className="ev-field"><span>Phone (optional)</span>
        <input type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} aria-describedby="ev-phone-hint" aria-invalid={!!phone.error} /></label>
      <p id="ev-phone-hint" className="ev-hint">{phone.error ? phone.error : phone.e164 ? `Saved as ${phone.e164}` : 'Curaçao numbers start with +599 9. Any international number works.'}</p>
      <fieldset className="ev-field"><legend>On my shared card</legend>
        <div className="ev-checks">
          {([['share_phone', 'Phone', !!phone.e164], ['share_email', 'Email', true], ['share_org', 'Company', !!reg.organization_name], ['share_photo', 'Portrait', !!f.photo]] as const).map(([k, l, avail]) => avail && (
            <label key={k} className="ev-check"><input type="checkbox" checked={(f as any)[k]} onChange={(e) => set({ [k]: e.target.checked } as any)} /> {l}</label>))}
        </div>
      </fieldset>
      <p className="ev-hint">Only people registered for {ev.title} can save your card in LANSA. Your name is always included.</p>
      {err && <p className="ev-error" role="alert">{err}</p>}
      {saved && <p className="ev-ok" role="status">{saved}</p>}
      <div className="ev-actions"><button type="submit" className="ev-next" disabled={saving}>{saving ? <Loader2 className="h-5 w-5 animate-spin" /> : card?.is_shared ? 'Save changes' : 'Save & share my card'}</button></div>
      {card?.is_shared && <button type="button" className="ev-link" onClick={stopSharing} disabled={saving}>Stop sharing my card</button>}
    </form>}
  </>);
}
