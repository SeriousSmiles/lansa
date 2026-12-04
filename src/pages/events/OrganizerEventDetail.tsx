import { ProgramEditor } from '@/components/events/ProgramEditor';
import { useAuthUid } from '@/hooks/useAuthUid';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, ImageUp, Loader2, Trash2 } from 'lucide-react';
import { EventSharePanel, EventReportPanel } from '@/components/events/OrganizerPanels';
import { uploadEventCover } from '@/lib/events/eventService';

import { validateProfilePhoto } from '@/components/onboarding/carousel/onboardingFlowModel';
import { toast } from 'sonner';
import { OrganizerLayout as DashboardLayout } from '@/components/events/OrganizerLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { QuestionSetEditor } from '@/components/events/QuestionSetEditor';
import { CheckInPanel } from '@/components/events/CheckInPanel';
import { fetchOrganizerEvent, fetchRegistrations, requeuePassEmail, updateEvent } from '@/lib/events/eventService';
import { eventInstants, eventSchedule, utcToZonedInput } from '@/lib/events/contactCard';
import { brandTokens, roleText, validateQuestions, type EventCampaign, type EventQuestion } from '@/lib/events/eventModel';
import { EVENT_VISUALS } from '@/lib/events/eventVisuals';

const TABS = [['details', 'Details'], ['questions', 'Questions'], ['share', 'QR & link'], ['guests', 'Guests'], ['checkin', 'Arrivals'], ['report', 'Report']] as const;
const TIMEZONES = ['America/Curacao', 'America/Aruba', 'America/Caracas', 'America/New_York', 'Europe/Amsterdam', 'UTC'];
const tidy = (qs: EventQuestion[]) => qs.map((q) => ({ ...q, label: q.label.trim(), options: q.options?.map((o) => o.trim()).filter(Boolean) }));

export default function OrganizerEventDetail() {
  const uid = useAuthUid();
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([k]) => k === sp.get('tab')) ? sp.get('tab')! : 'details';
  const qc = useQueryClient();
  const { data: ev, isLoading } = useQuery({ queryKey: ['organizer-event', uid, id], queryFn: () => fetchOrganizerEvent(id), enabled: !!uid });
  const { data: regs } = useQuery({ queryKey: ['organizer-event-regs', uid, id], queryFn: () => fetchRegistrations(id), enabled: !!ev });
  const [form, setForm] = useState<EventCampaign | null>(null);

  const [coverBusy, setCoverBusy] = useState(false);
  const [endTime, setEndTime] = useState('');
  const [sponsorBusy, setSponsorBusy] = useState(false);
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorOk, setSponsorOk] = useState(false);
  // End time is shown as local wall time from ends_at so it survives every later save.
  useEffect(() => { if (ev) { setForm(ev); setEndTime(ev.ends_at ? utcToZonedInput(ev.ends_at, ev.timezone || 'America/Curacao').slice(11, 16) : ''); } }, [ev]);

  const save = useMutation({
    mutationFn: async (f: EventCampaign) => {
      const sq = tidy(f.student_questions), cq = tidy(f.company_questions);
      // Core-field checks apply to new or changed sets only, so existing question records stay valid.
      const changed = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
      const err = validateQuestions(sq, { core: changed(sq, tidy(ev!.student_questions)) }) || validateQuestions(cq, { core: changed(cq, tidy(ev!.company_questions)) });
      if (f.brand_color && !/^#[0-9a-f]{6}$/i.test(f.brand_color)) throw new Error('Brand color must look like #E8562F');
      if (err) throw new Error(err);
      if (!f.title.trim()) throw new Error('Add a title');
      const tz = f.timezone || 'America/Curacao';
      const start_time = f.start_time ? f.start_time.slice(0, 5) : null;
      if (start_time && !f.event_date) throw new Error('Add a date before a start time');
      if (endTime && !start_time) throw new Error('Add a start time before an end time');
      const { starts_at, ends_at } = eventInstants(f.event_date, start_time, endTime || null, tz);
      await updateEvent(id, { starts_at, ends_at, role_style: f.role_style || 'student_company', program: f.program?.trim() || null, sponsors: (f.sponsors || []).filter((x) => x.name.trim()), title: f.title.trim(), welcome: f.welcome?.trim() || null, visual_key: f.visual_key, accent: f.accent, is_published: f.is_published, listing_status: f.listing_status, student_questions: sq, company_questions: cq,
        venue: f.venue?.trim() || null, timezone: tz, event_date: f.event_date || null, start_time, time_note: f.time_note?.trim() || null, cover_url: f.cover_url || null, brand_color: f.brand_color || null, registration_open: f.registration_open !== false });
    },
    onSuccess: () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['organizer-event', uid, id] }); qc.invalidateQueries({ queryKey: ['organizer-events', uid] }); qc.invalidateQueries({ queryKey: ['event', ev?.slug] }); qc.invalidateQueries({ queryKey: ['listed-events'] }); qc.invalidateQueries({ queryKey: ['my-events', uid] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <DashboardLayout><Loader2 className="h-6 w-6 animate-spin" /></DashboardLayout>;
  if (!ev || !form) return <DashboardLayout><div className="py-8"><p>This event was not found, or you are not an organizer for it.</p><Link className="underline" to="/organizer/events">Back to events</Link></div></DashboardLayout>;
  const set = (p: Partial<EventCampaign>) => setForm({ ...form, ...p });
  const checkedIn = regs?.filter((r) => r.checked_in_at).length || 0;

  return (
    <DashboardLayout>
      <div className="employer-theme ev-org w-full min-w-0 space-y-6 py-4">
        <Link to="/organizer/events" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Events</Link>
        <header className="ev-org-head">
          <div className="min-w-0"><h1 className="lx-page-title text-3xl md:text-4xl break-words">{ev.title}</h1>
            <p className="ev-org-link" title="Permanent link">lansa.online/e/{ev.slug}</p>
            <div className="ev-org-stats"><span><strong>{regs?.length ?? 0}</strong> registered</span><span><strong>{checkedIn}</strong> checked in</span><span className={form.is_published ? 'is-live' : ''}>{form.is_published ? 'Live' : 'Not live'}</span></div></div>
          <Button asChild variant="outline" className="ev-org-open"><a href={`/e/${ev.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Open page</a></Button>
        </header>
        <div role="tablist" className="ev-org-tabs">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp((p) => { p.set('tab', k); return p; })}
            className="ev-org-tab">{l}</button>)}
        </div>

        {tab === 'details' && (
          <div className="ev-org-form grid min-w-0 max-w-2xl grid-cols-[minmax(0,1fr)] gap-5">
            <section className="ev-org-sec"><h2>Basics</h2>
            <label className="grid gap-2 text-sm font-medium">Title<Input maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="grid gap-2 text-sm font-medium">Welcome text<Textarea rows={3} maxLength={600} value={form.welcome || ''} onChange={(e) => set({ welcome: e.target.value })} /></label>
            <label className="grid gap-2 text-sm font-medium">Place<Input maxLength={200} placeholder="Venue and address" value={form.venue || ''} onChange={(e) => set({ venue: e.target.value })} /></label>
            </section>
            <section className="ev-org-sec"><h2>Date &amp; time</h2>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="grid gap-2 text-sm font-medium">Date<Input type="date" value={form.event_date || ''} onChange={(e) => set({ event_date: e.target.value || null })} /></label>
              <label className="grid gap-2 text-sm font-medium">Start time (leave empty until confirmed)<Input type="time" value={(form.start_time || '').slice(0, 5)} onChange={(e) => set({ start_time: e.target.value || null })} /></label>
              <label className="grid gap-2 text-sm font-medium">End time (optional)<Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></label>
              <label className="grid gap-2 text-sm font-medium sm:col-span-1">Time note<Input maxLength={40} placeholder="e.g. Evening" value={form.time_note || ''} onChange={(e) => set({ time_note: e.target.value })} /></label>
              <label className="grid gap-2 text-sm font-medium">Time zone
                <select className="ev-org-select" value={form.timezone || 'America/Curacao'} onChange={(e) => set({ timezone: e.target.value })}>{TIMEZONES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></label>
            </div>
            <p className="ev-org-preview">Guests see: {(() => { const { starts_at, ends_at } = eventInstants(form.event_date, form.start_time, endTime || null, form.timezone || 'America/Curacao'); const sch = eventSchedule({ ...form, start_time: form.start_time, starts_at, ends_at }); return sch.date ? `${sch.date} · ${sch.time}` : 'Date to be announced'; })()}</p>
            </section>
            <section className="ev-org-sec"><h2>Program</h2><div className="grid gap-2 text-sm font-medium"><ProgramEditor value={form.program || ''} onChange={(v) => set({ program: v || null })} />
              <span className="text-xs font-normal text-muted-foreground">Until filled in, guests see that the program is being finalised.</span></div>
            </section>
            <section className="ev-org-sec"><h2>Sponsors</h2><p className="ev-org-sub">Only confirmed, approved logos.</p><div className="grid gap-3">
              {(form.sponsors || []).length > 0 && <ul className="grid gap-2">{form.sponsors!.map((sp, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl border border-border p-2">{!(sp.logo_url && sp.approved) && <span className="text-xs text-muted-foreground">Hidden: needs an approved logo</span>}{sp.logo_url && <img src={sp.logo_url} alt="" className="h-10 w-20 rounded bg-white object-contain" />}<span className="flex-1 text-sm">{sp.name}</span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => set({ sponsors: form.sponsors!.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /> Remove</Button></li>))}</ul>}
              <div className="flex flex-wrap items-center gap-2">
                <Input className="ev-org-grow" maxLength={80} placeholder="Sponsor name" value={sponsorName} onChange={(e) => setSponsorName(e.target.value)} />
                <Button type="button" variant="outline" disabled={sponsorBusy || !sponsorName.trim() || !sponsorOk} asChild={!!sponsorName.trim() && sponsorOk}>{sponsorName.trim() && sponsorOk ? <label className="cursor-pointer">{sponsorBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />} Add with logo
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
                    const bad = validateProfilePhoto(file); if (bad) { toast.error(bad); return; }
                    setSponsorBusy(true); try { const url = await uploadEventCover(id, file); set({ sponsors: [...(form.sponsors || []), { name: sponsorName.trim(), logo_url: url, approved: true }] }); setSponsorName(''); setSponsorOk(false); toast.success('Sponsor added. Save to publish.'); } catch (x: any) { toast.error(x.message); } finally { setSponsorBusy(false); }
                  }} /></label> : <span>Add with logo</span>}</Button>
              </div>
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={sponsorOk} onChange={(e) => setSponsorOk(e.target.checked)} /><span>I confirm this sponsor approved showing their logo on this event.</span></label>
              <span className="text-xs text-muted-foreground">Guests only see sponsors with an approved logo, after you save. Until then the space stays empty.</span></div>
            </section>
            <section className="ev-org-sec"><h2>Guests</h2>
            <label className="grid gap-2 text-sm font-medium">Guests choose between
              <select className="ev-org-select" value={form.role_style || 'student_company'} onChange={(e) => set({ role_style: e.target.value as any })}>
                <option value="student_company">Student / Company representative</option><option value="individual_organization">Individual (students, alumni, faculty) / Organization</option></select></label>
            </section>
            <section className="ev-org-sec"><h2>Look &amp; feel</h2>
            <div className="grid gap-2"><span className="text-sm font-medium">Cover photo</span>
              <div className="flex flex-wrap items-center gap-3">
                {form.cover_url && <img src={form.cover_url} alt="Event cover" className="h-20 w-32 rounded-xl object-cover" />}
                <Button type="button" variant="outline" disabled={coverBusy} asChild><label className="cursor-pointer">{coverBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />} {form.cover_url ? 'Replace' : 'Upload'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
                    const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
                    const bad = validateProfilePhoto(file); if (bad) { toast.error(bad); return; }
                    setCoverBusy(true); try { set({ cover_url: await uploadEventCover(id, file) }); toast.success('Cover uploaded. Save to apply.'); } catch (x: any) { toast.error(x.message); } finally { setCoverBusy(false); }
                  }} /></label></Button>
                {form.cover_url && <Button type="button" variant="ghost" onClick={() => set({ cover_url: null })}><Trash2 className="h-4 w-4" /> Use a built-in visual</Button>}
              </div>
              <span className="text-xs text-muted-foreground">Overrides the visual below. JPG, PNG or WebP up to 5 MB.</span></div>
            <fieldset className="grid gap-2"><legend className="text-sm font-medium mb-2">Visual</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{EVENT_VISUALS.map((v) => (
                <button key={v.key} type="button" aria-pressed={form.visual_key === v.key} onClick={() => set({ visual_key: v.key })}
                  className="ev-org-visual">
                  <span className="block aspect-[4/3] bg-[#191f71]">{v.src && <img src={v.src} alt="" className="h-full w-full object-cover" />}</span>
                  <span className="block p-2">{v.label}</span></button>))}</div>
            </fieldset>
            <label className="grid gap-2 text-sm font-medium">Accent
              <select className="ev-org-select" value={form.accent} onChange={(e) => set({ accent: e.target.value as any })}>
                <option value="orange">Orange</option><option value="blue">Blue</option><option value="navy">Navy</option></select>
              <span className="text-xs font-normal text-muted-foreground">Used when no brand color is set.</span></label>
            <div className="grid gap-2 text-sm font-medium"><span>Brand color (optional)</span>
              <div className="flex flex-wrap items-center gap-3">
                <input type="color" aria-label="Pick brand color" className="h-10 w-14 cursor-pointer rounded-md border border-input bg-background p-1" value={form.brand_color || '#e8562f'} onChange={(e) => set({ brand_color: e.target.value })} />
                <Input aria-label="Brand color hex" className="w-32" maxLength={7} placeholder="#E8562F" value={form.brand_color || ''} onChange={(e) => set({ brand_color: e.target.value.trim() || null })} />
                {form.brand_color && <span className="rounded-full px-4 py-2 text-sm font-semibold" style={(() => { const t = brandTokens(form.brand_color); return t ? { background: `hsl(${t.accent})`, color: `hsl(${t.onAccent})` } : {}; })()}>Preview text</span>}
                {form.brand_color && <Button type="button" variant="ghost" size="sm" onClick={() => set({ brand_color: null })}>Use preset</Button>}
              </div>
              <span className="text-xs font-normal text-muted-foreground">Applied to the guest pages and connection cards. Text on it switches to white or navy automatically so it stays readable.</span></div>
            </section>
            <section className="ev-org-sec"><h2>Visibility</h2>
            <label className="ev-org-toggle"><span><span className="block font-medium">Registration page is live</span><span className="block text-sm text-muted-foreground">When off, the printed link shows an honest "not open" page.</span></span>
              <Switch checked={form.is_published} onCheckedChange={(v) => set({ is_published: v })} /></label>
            <label className="ev-org-toggle"><span><span className="block font-medium">Registration open</span><span className="block text-sm text-muted-foreground">When closed, the page stays up and registered guests keep their passes.</span></span>
              <Switch checked={form.registration_open !== false} onCheckedChange={(v) => set({ registration_open: v })} /></label>
            <label className="grid gap-2 text-sm font-medium">Who can find this event?
              <select className="ev-org-select" value={form.listing_status} onChange={(e) => set({ listing_status: e.target.value as any })}>
                <option value="unlisted">Invitation QR or link only</option><option value="listed">Public: show in Open events</option></select>
              <span className="text-xs font-normal text-muted-foreground">Invitation events stay out of open discovery. Anyone with the shared invitation, including a forwarded link, can RSVP. Registered guests find it in Your events.</span></label>
            </section>
            <div className="ev-org-savebar"><Button className="w-full sm:w-auto" size="lg" onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</Button></div>
          </div>
        )}

        {tab === 'questions' && (
          <div className="grid min-w-0 gap-8 lg:grid-cols-2">
            <section className="min-w-0 space-y-3"><h2 className="text-lg font-bold">{roleText('student', form.role_style).plural}</h2><QuestionSetEditor label={roleText('student', form.role_style).plural} value={form.student_questions} onChange={(q) => set({ student_questions: q })} /></section>
            <section className="min-w-0 space-y-3"><h2 className="text-lg font-bold">{roleText('company', form.role_style).plural}</h2><QuestionSetEditor label={roleText('company', form.role_style).plural} value={form.company_questions} onChange={(q) => set({ company_questions: q })} /></section>
            <div><Button onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save questions</Button></div>
          </div>
        )}

        {tab === 'guests' && (
          <div className="min-w-0 overflow-x-auto rounded-2xl border border-border">
            {!regs?.length ? <p className="p-6 text-muted-foreground">No registrations yet.</p> : (
              <table className="w-full text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-3">Name</th><th className="p-3">Joining as</th><th className="p-3">Answers</th><th className="p-3">Pass email</th><th className="p-3">Check-in</th></tr></thead>
                <tbody>{regs.map((r) => {
                  const qs = r.guest_role === 'student' ? ev.student_questions : ev.company_questions;
                  return (<tr key={r.id} className="border-t border-border align-top">
                    <td className="p-3 font-medium">{r.first_name} {r.last_name}</td>
                    <td className="p-3">{roleText(r.guest_role === 'company' ? 'company' : 'student', ev.role_style).label}{r.guest_role === 'company' && r.organization_name ? `: ${r.organization_name}` : ''}</td>
                    <td className="p-3">{qs.filter((q) => (r.answers as any)?.[q.id] !== undefined).map((q) => { const v = (r.answers as any)[q.id]; return <div key={q.id}><span className="text-muted-foreground">{q.label}:</span> {Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</div>; })}</td>
                    <td className="p-3"><PassEmailCell r={r as any} onDone={() => qc.invalidateQueries({ queryKey: ['organizer-event-regs', uid, id] })} /></td>
                    <td className="p-3">{r.checked_in_at ? new Date(r.checked_in_at).toLocaleTimeString() : '-'}</td>
                  </tr>);
                })}</tbody></table>
            )}
          </div>
        )}

        {tab === 'share' && <EventSharePanel slug={ev.slug} title={ev.title} />}
        {tab === 'report' && <EventReportPanel campaignId={id} roleStyle={ev.role_style} />}
        {tab === 'checkin' && <CheckInPanel campaignId={id} roleStyle={ev.role_style} onCheckedIn={() => qc.invalidateQueries({ queryKey: ['organizer-event-regs', uid, id] })} />}
      </div>
    </DashboardLayout>
  );
}

/** Delivery status with a re-send for failures; it still only goes to the guest's own confirmed email. */
function PassEmailCell({ r, onDone }: { r: { id: string; email_status: string; email_attempts?: number; email_next_attempt_at?: string | null }; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const label = r.email_status === 'sent' ? 'Sent' : r.email_status === 'failed' ? (r.email_next_attempt_at ? `Retrying (try ${r.email_attempts || 1} failed)` : 'Not delivered') : 'Sending';
  return (
    <div className="flex flex-col items-start gap-1">
      <span className={r.email_status === 'failed' ? 'font-medium text-destructive' : ''}>{label}</span>
      {r.email_status === 'failed' && (
        <button type="button" className="text-xs font-semibold text-primary underline disabled:opacity-50" disabled={busy}
          onClick={async () => { setBusy(true); try { await requeuePassEmail(r.id); toast.success('Pass email queued again'); } catch (e: any) { toast.error(e.message || 'Could not queue the email'); } setBusy(false); onDone(); }}>
          {busy ? 'Queuing…' : 'Send again'}
        </button>
      )}
      {r.email_status === 'failed' && !r.email_next_attempt_at && <span className="text-xs text-muted-foreground">Or check them in by name and pass code at the door.</span>}
    </div>
  );
}
