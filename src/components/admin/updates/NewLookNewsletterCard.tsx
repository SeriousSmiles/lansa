import { useState } from 'react';
import { Eye, Loader2, Mail, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminPanel } from '@/components/admin/adminUi';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Mode = 'preview' | 'test' | 'all';
interface Preview { html: string; subject: string; recipients: number; already_sent: number }

/** The "Lansa got a new look" newsletter: preview it, send yourself a test, then send to everyone once. */
export function NewLookNewsletterCard() {
  const { toast } = useToast();
  const [busy, setBusy] = useState<Mode | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirm, setConfirm] = useState(false);

  const call = async (mode: Mode) => {
    setBusy(mode);
    try {
      const { data, error } = await supabase.functions.invoke('send-new-look-email', { body: { mode } });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      if (mode === 'preview') setPreview(data as Preview);
      if (mode === 'test') toast({ title: 'Test sent', description: `Check ${data.to}.` });
      if (mode === 'all') {
        toast({
          title: data.failed ? 'Sent, with some failures' : 'Newsletter sent',
          description: `${data.sent} sent, ${data.failed} failed, ${data.already_sent} had it already. Sending again only reaches people who have not received it.`,
          variant: data.failed ? 'destructive' : undefined,
        });
        setPreview(null);
      }
    } catch (err) {
      toast({ title: 'That did not work', description: err instanceof Error ? err.message : 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };
  const left = preview ? Math.max(0, preview.recipients - preview.already_sent) : null;

  return (
    <AdminPanel className="mb-6" title="Newsletter: Lansa got a new look"
      description="One email about every change, with photos and a badge showing who each change is for. Nobody receives it twice.">
      <div className="flex flex-wrap gap-2">
        <Button variant="pill-white" size="sm" onClick={() => call('preview')} disabled={!!busy}>
          {busy === 'preview' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Preview
        </Button>
        <Button variant="pill-white" size="sm" onClick={() => call('test')} disabled={!!busy}>
          {busy === 'test' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Send me a test
        </Button>
        <Button size="sm" className="rounded-full" onClick={() => setConfirm(true)} disabled={!!busy}>
          {busy === 'all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send to all users
        </Button>
      </div>
      {preview && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-muted-foreground">
            Subject: <strong className="text-foreground">{preview.subject}</strong> · {preview.recipients} members with an email, {preview.already_sent} already received it, {left} to go.
          </p>
          <iframe title="Newsletter preview" sandbox="" srcDoc={preview.html} className="h-[640px] w-full rounded-2xl border bg-white" />
        </div>
      )}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Send the newsletter to all users?</AlertDialogTitle>
            <AlertDialogDescription>
              Every member with an email address who has not received it yet gets “Lansa got a new look”. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirm(false); void call('all'); }}>Send to all users</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPanel>
  );
}
