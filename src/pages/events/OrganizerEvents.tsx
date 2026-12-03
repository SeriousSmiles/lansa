import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight, Loader2 } from 'lucide-react';
import { OrganizerLayout as DashboardLayout } from '@/components/events/OrganizerLayout';
import { fetchOrganizerEvents } from '@/lib/events/eventService';

export default function OrganizerEvents() {
  const { data, isLoading, isError } = useQuery({ queryKey: ['organizer-events'], queryFn: fetchOrganizerEvents });
  return (
    <DashboardLayout>
      <div className="employer-theme w-full min-w-0 space-y-6 py-4">
        <div><p className="ob-eyebrow">Organizer</p><h1 className="lx-page-title text-3xl md:text-4xl">Events</h1>
          <p className="mt-2 text-muted-foreground">Events hosted by companies where you are an owner, admin or manager.</p></div>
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
