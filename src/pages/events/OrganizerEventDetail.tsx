import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { OrganizerLayout as DashboardLayout } from '@/components/events/OrganizerLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { QuestionSetEditor } from '@/components/events/QuestionSetEditor';
import { CheckInPanel } from '@/components/events/CheckInPanel';
import { fetchOrganizerEvent, fetchRegistrations, updateEvent } from '@/lib/events/eventService';
import { validateQuestions, type EventCampaign, type EventQuestion } from '@/lib/events/eventModel';
import { EVENT_VISUALS } from '@/lib/events/eventVisuals';

const TABS = [['details', 'Page'], ['questions', 'Questions'], ['guests', 'Guests'], ['checkin', 'Check-in']] as const;
const tidy = (qs: EventQuestion[]) => qs.map((q) => ({ ...q, label: q.label.trim(), options: q.options?.map((o) => o.trim()).filter(Boolean) }));

export default function OrganizerEventDetail() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(([k]) => k === sp.get('tab')) ? sp.get('tab')! : 'details';
  const qc = useQueryClient();
  const { data: ev, isLoading } = useQuery({ queryKey: ['organizer-event', id], queryFn: () => fetchOrganizerEvent(id) });
  const { data: regs } = useQuery({ queryKey: ['organizer-event-regs', id], queryFn: () => fetchRegistrations(id), enabled: !!ev });
  const [form, setForm] = useState<EventCampaign | null>(null);
  useEffect(() => { if (ev) setForm(ev); }, [ev]);

  const save = useMutation({
    mutationFn: async (f: EventCampaign) => {
      const sq = tidy(f.student_questions), cq = tidy(f.company_questions);
      const err = validateQuestions(sq) || validateQuestions(cq);
      if (err) throw new Error(err);
      if (!f.title.trim()) throw new Error('Add a title');
      await updateEvent(id, { title: f.title.trim(), welcome: f.welcome?.trim() || null, visual_key: f.visual_key, accent: f.accent, is_published: f.is_published, listing_status: f.listing_status, student_questions: sq, company_questions: cq });
    },
    onSuccess: () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['organizer-event', id] }); qc.invalidateQueries({ queryKey: ['organizer-events'] }); qc.invalidateQueries({ queryKey: ['event', ev?.slug] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <DashboardLayout><Loader2 className="h-6 w-6 animate-spin" /></DashboardLayout>;
  if (!ev || !form) return <DashboardLayout><div className="py-8"><p>This event was not found, or you are not an organizer for it.</p><Link className="underline" to="/organizer/events">Back to events</Link></div></DashboardLayout>;
  const set = (p: Partial<EventCampaign>) => setForm({ ...form, ...p });
  const checkedIn = regs?.filter((r) => r.checked_in_at).length || 0;

  return (
    <DashboardLayout>
      <div className="employer-theme w-full min-w-0 space-y-6 py-4">
        <Link to="/organizer/events" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Events</Link>
        <div className="flex min-w-0 flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1"><h1 className="lx-page-title text-3xl md:text-4xl break-words">{ev.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Permanent link: lansa.online/e/{ev.slug} · {regs?.length ?? 0} registered · {checkedIn} checked in</p></div>
          <Button asChild variant="outline"><a href={`/e/${ev.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /> Open page</a></Button>
        </div>
        <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-border">
          {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setSp((p) => { p.set('tab', k); return p; })}
            className={`shrink-0 px-4 py-2 text-sm font-semibold border-b-2 ${tab === k ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'}`}>{l}</button>)}
        </div>

        {tab === 'details' && (
          <div className="grid min-w-0 max-w-2xl gap-5">
            <label className="grid gap-2 text-sm font-medium">Title<Input maxLength={80} value={form.title} onChange={(e) => set({ title: e.target.value })} /></label>
            <label className="grid gap-2 text-sm font-medium">Welcome text<Textarea rows={3} maxLength={600} value={form.welcome || ''} onChange={(e) => set({ welcome: e.target.value })} /></label>
            <fieldset className="grid gap-2"><legend className="text-sm font-medium mb-2">Visual</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{EVENT_VISUALS.map((v) => (
                <button key={v.key} type="button" aria-pressed={form.visual_key === v.key} onClick={() => set({ visual_key: v.key })}
                  className={`overflow-hidden rounded-xl border-2 text-left text-xs ${form.visual_key === v.key ? 'border-primary' : 'border-border'}`}>
                  <span className="block aspect-[4/3] bg-[#191f71]">{v.src && <img src={v.src} alt="" className="h-full w-full object-cover" />}</span>
                  <span className="block p-2">{v.label}</span></button>))}</div>
            </fieldset>
            <label className="grid gap-2 text-sm font-medium">Accent
              <select className="h-10 rounded-md border border-input bg-background px-3" value={form.accent} onChange={(e) => set({ accent: e.target.value as any })}>
                <option value="orange">Orange</option><option value="blue">Blue</option><option value="navy">Navy</option></select></label>
            <label className="flex items-center justify-between gap-4 rounded-2xl border border-border p-4"><span><span className="block font-medium">Registration page is live</span><span className="block text-sm text-muted-foreground">When off, the printed link shows an honest "not open" page.</span></span>
              <Switch checked={form.is_published} onCheckedChange={(v) => set({ is_published: v })} /></label>
            <label className="grid gap-2 text-sm font-medium">Listing
              <select className="h-10 rounded-md border border-input bg-background px-3" value={form.listing_status} onChange={(e) => set({ listing_status: e.target.value as any })}>
                <option value="unlisted">Unlisted (only people with the link or QR)</option><option value="listed">Listed (may appear in LANSA event lists)</option></select></label>
            <div><Button onClick={() => save.mutate(form)} disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes</Button></div>
          </div>
        )}

        {tab === 'questions' && (
          <div className="grid min-w-0 gap-8 lg:grid-cols-2">
            <section className="min-w-0 space-y-3"><h2 className="text-lg font-bold">Students</h2><QuestionSetEditor label="Students" value={form.student_questions} onChange={(q) => set({ student_questions: q })} /></section>
            <section className="min-w-0 space-y-3"><h2 className="text-lg font-bold">Company representatives</h2><QuestionSetEditor label="Company representatives" value={form.company_questions} onChange={(q) => set({ company_questions: q })} /></section>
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
                    <td className="p-3">{r.guest_role === 'student' ? 'Student' : `Company${r.organization_name ? `: ${r.organization_name}` : ''}`}</td>
                    <td className="p-3">{qs.filter((q) => (r.answers as any)?.[q.id] !== undefined).map((q) => { const v = (r.answers as any)[q.id]; return <div key={q.id}><span className="text-muted-foreground">{q.label}:</span> {Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}</div>; })}</td>
                    <td className="p-3 capitalize">{r.email_status}</td>
                    <td className="p-3">{r.checked_in_at ? new Date(r.checked_in_at).toLocaleTimeString() : '-'}</td>
                  </tr>);
                })}</tbody></table>
            )}
          </div>
        )}

        {tab === 'checkin' && <CheckInPanel campaignId={id} onCheckedIn={() => qc.invalidateQueries({ queryKey: ['organizer-event-regs', id] })} />}
      </div>
    </DashboardLayout>
  );
}
