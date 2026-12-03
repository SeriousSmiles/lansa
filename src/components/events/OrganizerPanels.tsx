import { roleText } from '@/lib/events/eventModel';
import { useAuthUid } from '@/hooks/useAuthUid';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import QRCode from 'qrcode';
import { Copy, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { fetchEventReport } from '@/lib/events/eventService';
import { attendanceRate, CARD_ORIGIN } from '@/lib/events/contactCard';

/** Campaign QR for print: the permanent /e/<slug> link, rendered locally. */
export function EventSharePanel({ slug, title }: { slug: string; title: string }) {
  const url = `${CARD_ORIGIN}/e/${slug}`;
  const [png, setPng] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(url, { width: 1200, margin: 4, errorCorrectionLevel: 'Q', color: { dark: '#191f71', light: '#ffffff' } }).then(setPng);
    QRCode.toString(url, { type: 'svg', margin: 4, errorCorrectionLevel: 'Q', color: { dark: '#191f71', light: '#ffffff' } }).then(setSvg);
  }, [url]);
  const dl = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-[280px_1fr]">
      <div className="rounded-2xl border border-border bg-white p-4">{png ? <img src={png} alt={`QR code for ${url}`} className="w-full" /> : <Loader2 className="h-6 w-6 animate-spin" />}</div>
      <div className="min-w-0 space-y-4">
        <p className="text-sm text-muted-foreground">This code always opens the registration page for <strong>{title}</strong>. Editing the title, visuals or questions never changes it.</p>
        <p className="break-all rounded-xl bg-muted/50 p-3 font-mono text-sm">{url}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success('Link copied'))}><Copy className="h-4 w-4" /> Copy link</Button>
          <Button variant="outline" disabled={!png} onClick={() => png && dl(png, `${slug}-qr.png`)}><Download className="h-4 w-4" /> PNG</Button>
          <Button variant="outline" disabled={!svg} onClick={() => svg && dl(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), `${slug}-qr.svg`)}><Download className="h-4 w-4" /> SVG for print</Button>
        </div>
      </div>
    </div>
  );
}

const Stat = ({ label, value, hint }: { label: string; value: string; hint?: string }) => (
  <div className="rounded-2xl border border-border bg-card p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-black tabular-nums">{value}</p>{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>
);

/** Host-only totals from event_report; nothing estimated. */
export function EventReportPanel({ campaignId, roleStyle }: { campaignId: string; roleStyle?: string | null }) {
  const uid = useAuthUid();
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['event-report', uid, campaignId], queryFn: () => fetchEventReport(campaignId), enabled: !!uid });
  if (isLoading) return <Loader2 className="h-6 w-6 animate-spin" />;
  if (isError || !data) return <div role="alert"><p className="text-destructive">The report didn't load.</p><Button variant="outline" onClick={() => refetch()}>Try again</Button></div>;
  const pct = attendanceRate(data.rsvps, data.checkins);
  return (
    <div className="space-y-5">
      {data.rsvps === 0 && <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">No RSVPs yet. Share the QR and link to start collecting registrations.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="RSVPs" value={String(data.rsvps)} hint="Distinct people registered" />
        <Stat label="Checked in" value={String(data.checkins)} hint="Distinct people admitted" />
        <Stat label="Attendance" value={pct === null ? '-' : `${pct}%`} hint={pct === null ? 'Shown once someone registers' : 'Checked in ÷ RSVPs'} />
        <Stat label="Connections" value={String(data.connections)} hint="All distinct pairs saved for this event" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="Connections after check-in" value={String(data.connections_after_checkin ?? 0)} hint={data.connections ? `${data.connections_after_checkin ?? 0} of ${data.connections} made on event day` : 'None yet'} />
        <Stat label="Saved before or outside the event" value={String(Math.max(0, data.connections - (data.connections_after_checkin ?? 0)))} hint="Pairs made before both checked in, or after the end time" />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-3">Joining as</th><th className="p-3">RSVPs</th><th className="p-3">Checked in</th><th className="p-3">Attendance</th></tr></thead>
          <tbody>{([[roleText('student', roleStyle).plural, data.student_rsvps, data.student_checkins], [roleText('company', roleStyle).plural, data.company_rsvps, data.company_checkins]] as const).map(([l, r, c]) => {
            const p = attendanceRate(r, c);
            return <tr key={l} className="border-t border-border"><td className="p-3 font-medium">{l}</td><td className="p-3 tabular-nums">{r}</td><td className="p-3 tabular-nums">{c}</td><td className="p-3 tabular-nums">{p === null ? '-' : `${p}%`}</td></tr>;
          })}</tbody></table>
      </div>
      <p className="text-xs text-muted-foreground">A connection is counted once per pair of registered guests of this event, when one of them saves the other's shared card inside LANSA (scan or card link). Phonebook-only saves, camera views and RSVPs are not counted. {data.cards_shared} guests have shared a card.</p>
      <p className="text-xs text-muted-foreground"><strong>Connections after check-in</strong> counts a pair once, only if both people had already been checked in at the door when they connected{data.ends_at ? `, and only until the event's end time (${new Date(data.ends_at).toLocaleString()})` : '. Set an end time to stop counting after the event'}. It shows event-day networking separately from saves made before the event.</p>
    </div>
  );
}
