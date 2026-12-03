import { roleText } from '@/lib/events/eventModel';
import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { checkIn } from '@/lib/events/eventService';
import { normalizePassCode } from '@/lib/events/eventModel';
import { classifyScan } from '@/lib/events/contactCard';

type Result = Awaited<ReturnType<typeof checkIn>> | { status: 'error'; message: string };
const CONTACT_MSG = 'This is a contact card, not an admission pass. Ask for the pass QR on the event hub.';

export function CheckInPanel({ campaignId, onCheckedIn, roleStyle }: { campaignId: string; onCheckedIn?: () => void; roleStyle?: string | null }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [camErr, setCamErr] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastScan = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const submit = async (raw: string) => {
    if (classifyScan(raw).kind === 'contact') { setResult({ status: 'error', message: CONTACT_MSG }); return; }
    const norm = normalizePassCode(raw);
    if (norm.length !== 12) { setResult({ status: 'not_found' }); return; }
    setBusy(true);
    try { const r = await checkIn(campaignId, norm); setResult(r); if (r.status === 'checked_in') onCheckedIn?.(); }
    catch (e: any) { setResult({ status: 'error', message: e.message }); }
    finally { setBusy(false); }
  };

  useEffect(() => {
    if (!camOn) return;
    let stream: MediaStream | null = null; let raf = 0; let stopped = false;
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d', { willReadFrequently: true });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const v = videoRef.current!; v.srcObject = stream; await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState >= 2 && ctx) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight; ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            const now = Date.now();
            if (hit?.data && (hit.data !== lastScan.current.code || now - lastScan.current.at > 3000)) {
              lastScan.current = { code: hit.data, at: now }; setCode(hit.data); submit(hit.data);
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch { setCamErr('The camera could not start. Allow camera access or type the code instead.'); setCamOn(false); }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [camOn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <div className="min-w-0 space-y-3">
        <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-[#191f71]">
          <video ref={videoRef} className={`h-full w-full object-cover ${camOn ? '' : 'hidden'}`} muted playsInline />
          {!camOn && <div className="absolute inset-0 grid place-items-center text-sm text-white/80">Camera off</div>}
        </div>
        <Button type="button" variant="outline" onClick={() => { setCamErr(null); setCamOn(!camOn); }}>
          {camOn ? <><CameraOff className="h-4 w-4" /> Stop camera</> : <><Camera className="h-4 w-4" /> Scan with camera</>}
        </Button>
        {camErr && <p className="text-sm text-destructive">{camErr}</p>}
      </div>
      <div className="min-w-0 space-y-3">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(code); }}>
          <Input aria-label="Pass code" placeholder="ABCD-EFGH-JKMN" value={code} onChange={(e) => setCode(e.target.value)} className="font-mono uppercase" />
          <Button type="submit" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check in'}</Button>
        </form>
        {result && (
          <div role="status" className={`rounded-2xl border p-4 ${result.status === 'checked_in' ? 'border-green-600/30 bg-green-50' : result.status === 'already' ? 'border-primary/30 bg-primary/5' : 'border-destructive/30 bg-destructive/5'}`}>
            {result.status === 'checked_in' || result.status === 'already' ? (
              <div className="flex gap-3"><CheckCircle2 className="h-5 w-5 shrink-0" />
                <div><p className="font-semibold">{result.status === 'checked_in' ? 'Checked in' : 'Already checked in'}: {result.first_name} {result.last_name}</p>
                  <p className="text-sm text-muted-foreground">{result.guest_role === 'company' && result.organization_name ? result.organization_name : roleText(result.guest_role === 'company' ? 'company' : 'student', roleStyle).label}{result.status === 'already' && result.checked_in_at ? ` · since ${new Date(result.checked_in_at).toLocaleTimeString()}` : ''}</p></div></div>
            ) : (
              <div className="flex gap-3"><AlertCircle className="h-5 w-5 shrink-0" /><p>{result.status === 'error' ? result.message : 'No pass with this code for this event.'}</p></div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
