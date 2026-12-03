import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, ImageUp } from 'lucide-react';

/** Camera QR reader with a photo-upload fallback; reports each new decoded text once. */
export function QrScanner({ onResult, label = 'Scan a code' }: { onResult: (text: string) => void; label?: string }) {
  const [on, setOn] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const last = useRef({ text: '', at: 0 });
  const emit = (t: string) => { const now = Date.now(); if (t !== last.current.text || now - last.current.at > 3000) { last.current = { text: t, at: now }; onResult(t); } };

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null; let raf = 0; let stopped = false;
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d', { willReadFrequently: true });
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        const v = video.current!; v.srcObject = stream; await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState >= 2 && ctx) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight; ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (hit?.data) emit(hit.data);
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch { setErr('The camera is not available. Upload a photo of the code or paste the link instead.'); setOn(false); }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps

  const fromFile = async (f?: File) => {
    if (!f) return;
    setErr(null);
    try {
      const bmp = await createImageBitmap(f);
      const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      const ctx = c.getContext('2d')!; ctx.drawImage(bmp, 0, 0, c.width, c.height);
      const hit = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (hit?.data) { last.current = { text: '', at: 0 }; emit(hit.data); } else setErr('No QR code found in that photo. Try a sharper, closer photo.');
    } catch { setErr('That photo could not be read.'); }
    finally { if (file.current) file.current.value = ''; }
  };

  return (
    <div className="ev-scan">
      <div className="ev-scan-view">
        <video ref={video} className={on ? '' : 'hidden'} muted playsInline aria-label="Camera preview" />
        {!on && <span>{label}</span>}
        {on && <i className="ev-scan-frame" aria-hidden="true" />}
      </div>
      <div className="ev-scan-actions">
        <button type="button" className="ev-next" onClick={() => { setErr(null); setOn(!on); }}>
          {on ? <><CameraOff className="h-5 w-5" /> Stop camera</> : <><Camera className="h-5 w-5" /> Use camera</>}
        </button>
        <button type="button" className="ev-ghost" onClick={() => file.current?.click()}><ImageUp className="h-5 w-5" /> Upload photo</button>
        <input ref={file} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Photo of a QR code" onChange={(e) => fromFile(e.target.files?.[0])} />
      </div>
      {err && <p className="ev-hint" role="alert">{err}</p>}
    </div>
  );
}
