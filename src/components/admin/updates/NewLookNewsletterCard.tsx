import { useEffect, useState } from 'react';
import { Eye, Loader2, Lock, Mail, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminPanel } from '@/components/admin/adminUi';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Mode = 'preview' | 'test' | 'all';
interface Broadcast { allowed: boolean; reason: string | null; opted_in: number; suppressed: number; already_sent: number; eligible: number }
interface Preview { html: string; subject: string; broadcast: Broadcast }
const LOCKED = 'Sending to members is locked until consent and unsubscribe records can be checked.';

/** The "Lansa got a new look" newsletter: preview it, send yourself a test. Sending to members stays locked unless the server confirms opted-in recipients. */
export function NewLookNewsletterCard() {
  const { toast } = useToast();
  const [busy, setBusy] = useState<Mode | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirm, setConfirm] = useState(false);
  // Locked until the server says otherwise; a failed check keeps it locked.
  const [broadcast, setBroadcast] = useState<Broadcast | null>(null);

  useEffect(() => {
    let live = true;
    supabase.functions.invoke('send-new-look-email', { body: { mode: 'status' } })
      .then(({ data, error }) => { if (live && !error && data?.broadcast) setBroadcast(data.broadcast as Broadcast); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);
  const canSend = broadcast?.allowed === true && broadcast.eligible > 0;

  const call = async (mode: Mode) => {
    setBusy(mode);
    try {
      if (mode === 'all' && !canSend) throw new Error(broadcast?.reason || LOCKED);
      const { data, error } = await supabase.functions.invoke('send-new-look-email', { body: { mode } });
      if (error) {
        // A refusal from the server carries its reason and the current lock state.
        const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
        if (detail?.broadcast) setBroadcast(detail.broadcast as Broadcast);
        throw new Error(detail?.error || error.message);
      }
      if (data?.error) throw new Error(data.error);
      if (mode === 'preview') { setPreview(data as Preview); setBroadcast((data as Preview).broadcast); }
      if (mode === 'test') toast({ title: 'Test sent', description: `Check ${data.to}.` });
      if (mode === 'all') {
        toast({
          title: data.failed ? 'Sent, with some failures' : 'Newsletter sent',
          description: `${data.sent} sent, ${data.failed} failed, ${data.skipped_unsubscribed} unsubscribed, ${data.already_sent} had it already.`,
          variant: data.failed ? 'destructive' : undefined,
        });
        setPreview(null);
        setBroadcast(null);
      }
    } catch (err) {
      toast({ title: 'That did not work', description: err instanceof Error ? err.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <AdminPanel className="mb-6" title="Newsletter: Lansa got a new look"
      description="One email about every change, with photos and a badge showing who each change is for. It only goes to members who agreed to newsletters, never to anyone who unsubscribed, and nobody receives it twice.">
      <div className="flex flex-wrap gap-2">
        <Button variant="pill-white" size="sm" onClick={() => call('preview')} disabled={!!busy}>
          {busy === 'preview' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Preview
        </Button>
        <Button variant="pill-white" size="sm" onClick={() => call('test')} disabled={!!busy}>
          {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send me a test
        </Button>
        <Button size="sm" className="rounded-full" onClick={() => setConfirm(true)} disabled={!!busy || !canSend}>
          {busy === 'all' ? <Loader2 className="h-4 w-4 animate-spin" /> : canSend ? <Send className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Send to opted-in members
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground" role="status">
        {canSend
          ? `${broadcast!.eligible} opted-in ${broadcast!.eligible === 1 ? 'member' : 'members'} to go · ${broadcast!.suppressed} unsubscribed · ${broadcast!.already_sent} already received it.`
          : broadcast?.reason || LOCKED}
        {' '}“Send me a test” only ever emails you.
      </p>
      {preview && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-muted-foreground">
            Subject: <strong className="text-foreground">{preview.subject}</strong>
          </p>
          <iframe title="Newsletter preview" sandbox="" srcDoc={preview.html} className="h-[640px] w-full rounded-2xl border bg-white" />
        </div>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send the newsletter to opted-in members?</AlertDialogTitle>
            <AlertDialogDescription>
              {broadcast?.eligible ?? 0} members who agreed to newsletters, have not unsubscribed and have not received it yet get “Lansa got a new look”. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction disabled={!canSend} onClick={() => { setConfirm(false); void call('all'); }}>Send to opted-in members</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPanel>
  );
}
