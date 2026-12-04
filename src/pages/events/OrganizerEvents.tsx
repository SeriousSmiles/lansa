import { useAuthUid } from '@/hooks/useAuthUid';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OrganizerLayout as DashboardLayout } from '@/components/events/OrganizerLayout';
import { createEvent, fetchOrganizerEvents, fetchOrganizerOrgs } from '@/lib/events/eventService';
import { SLUG_RE, slugify } from '@/lib/events/contactCard';

export default function OrganizerEvents() {
  const uid = useAuthUid();
  const { data, isLoading, isError } = useQuery({ queryKey: ['organizer-events', uid], queryFn: fetchOrganizerEvents, enabled: !!uid });
  const { data: orgs } = useQuery({ queryKey: ['organizer-orgs', uid], queryFn: fetchOrganizerOrgs, enabled: !!uid });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [org, setOrg] = useState('');
  const [listing, setListing] = useState<'unlisted' | 'listed'>('unlisted');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!org && orgs?.[0]) setOrg(orgs[0].id); }, [orgs, org]);
  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(null);
    if (!title.trim()) return setErr('Add a title.');
    if (!SLUG_RE.test(slug)) return setErr('The link needs 3 to 40 lowercase letters, numbers or dashes.');
    if (!org) return setErr('Choose the hosting company.');
    setBusy(true);
    try { const r = await createEvent({ organization_id: org, slug, title: title.trim(), listing_status: listing }); qc.invalidateQueries({ queryKey: ['organizer-events', uid] }); navigate(`/organizer/events/${r.id}`); }
    catch (x: any) { setErr(x.message); setBusy(false); }
  };
  return (
    <DashboardLayout>
      <div className="employer-theme w-full min-w-0 space-y-6 py-4">
        <div><p className="ob-eyebrow">Organizer</p><h1 className="lx-page-title text-3xl md:text-4xl">Events</h1>
          <p className="mt-2 text-muted-foreground">Events hosted by companies where you are an owner, admin or manager.</p></div>
        {!!orgs?.length && (open ? (
          <form onSubmit={create} className="grid max-w-xl gap-4 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-lg font-bold">New free event</h2>
            {orgs.length > 1 && <label className="grid gap-2 text-sm font-medium">Hosted by
              <select className="h-10 rounded-md border border-input bg-background px-3" value={org} onChange={(e) => setOrg(e.target.value)}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}
            <label className="grid gap-2 text-sm font-medium">Title<Input maxLength={80} value={title} onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} /></label>
            <label className="grid gap-2 text-sm font-medium">Who can find this event?
              <select className="h-10 rounded-md border border-input bg-background px-3" value={listing} onChange={e => setListing(e.target.value === 'listed' ? 'listed' : 'unlisted')}>
                <option value="unlisted">Invitation QR or link only</option><option value="listed">Public: show in Open events</option>
              </select>
              <span className="text-xs font-normal text-muted-foreground">Invitation events stay out of open discovery. Anyone with the shared invitation, including a forwarded link, can RSVP. Registered guests find it in Your events.</span>
            </label>
            <label className="grid gap-2 text-sm font-medium">Permanent link
              <span className="flex items-center gap-1 text-sm text-muted-foreground">lansa.online/e/<Input className="flex-1" maxLength={40} value={slug} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }} /></span>
              <span className="text-xs font-normal text-muted-foreground">This link goes on your printed QR and can never change. The title can.</span></label>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Create draft</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button></div>
          </form>
        ) : <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New event</Button>)}
        {isLoading && <Loader2 className="h-6 w-6 animate-spin" />}
        {isError && <p role="alert" className="text-destructive">Could not load your events.</p>}
        {data && data.length === 0 && <p className="text-muted-foreground">No events for your companies yet.</p>}
        <div className="grid min-w-0 gap-3">
          {data?.map((e) => (
            <Link key={e.id} to={`/organizer/events/${e.id}`} className="flex min-w-0 items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:bg-accent">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-primary"><CalendarDays className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold truncate">{e.title}</span>
                <span className="block text-sm text-muted-foreground truncate">{e.organizations?.name} · lansa.online/e/{e.slug}</span>
              </span>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${e.is_published ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>{e.is_published ? 'Live' : 'Draft'}</span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
