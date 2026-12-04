import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Download, Copy, Share, Loader2 } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { LansaIcon } from '@/components/common/LansaIcon';
import { profileQrUrl } from '@/utils/profileQr';
import QRCode from 'qrcode';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import lansaLogoUrl from '@/assets/lansa-logo-blue.png';

// Lansa brand color
const LANSA_BRAND = '#1A1F71';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
}

interface ProfileData {
  name: string | null;
  profile_image: string | null;
  is_public: boolean;
}

export function QRCodeModal({ isOpen, onClose, userName }: QRCodeModalProps) {
  const { user } = useAuth();
  const generation = useRef(0);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [compositeDataUrl, setCompositeDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);

  const profileUrl = user?.id ? profileQrUrl(user.id, profileData?.name || userName) : '';

  // Check if native file sharing is supported
  useEffect(() => {
    const dummyFile = new File([''], 'test.png', { type: 'image/png' });
    setCanShareFiles(!!(navigator.canShare?.({ files: [dummyFile] })));
  }, []);

  // Clear stale identity and ignore late reads when closing or switching accounts.
  useEffect(() => {
    generation.current += 1;
    let active = true;
    setProfileData(null);
    setCompositeDataUrl('');
    setError(false);
    setIsGenerating(isOpen);
    if (!isOpen) return;
    if (!user?.id) {
      setIsGenerating(false);
      setError(true);
      return;
    }
    supabase.from('user_profiles').select('name, profile_image, is_public')
      .eq('user_id', user.id).maybeSingle()
      .then(({ data, error: readError }) => {
        if (!active) return;
        if (readError || !data) {
          setError(true);
          setIsGenerating(false);
          return;
        }
        setProfileData({ name: data.name, profile_image: data.profile_image, is_public: !!data.is_public });
      });
    return () => { active = false; generation.current += 1; };
  }, [isOpen, user?.id, retry]);

  const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const drawRoundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const generateCompositeCard = useCallback(async () => {
    if (!user?.id) return;
    const request = generation.current;
    setIsGenerating(true);
    setError(false);
    setCompositeDataUrl('');

    try {
      const W = 600;
      const H = 820;
      const PADDING = 40;

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is unavailable');

      // ── Background card ──────────────────────────────────────────
      // Subtle gradient background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#F8F9FF');
      bgGrad.addColorStop(1, '#EEF0FA');
      ctx.fillStyle = bgGrad;
      drawRoundedRect(ctx, 0, 0, W, H, 32);
      ctx.fill();

      // Top accent bar
      const accentGrad = ctx.createLinearGradient(0, 0, W, 0);
      accentGrad.addColorStop(0, LANSA_BRAND);
      accentGrad.addColorStop(1, '#3D45A0');
      ctx.fillStyle = accentGrad;
      drawRoundedRect(ctx, 0, 0, W, 8, 4);
      ctx.fill();

      // ── Profile photo ────────────────────────────────────────────
      const photoSize = 120;
      const photoCX = W / 2;
      const photoCY = 80 + photoSize / 2;

      // Draw circle background / border
      ctx.save();
      ctx.beginPath();
      ctx.arc(photoCX, photoCY, photoSize / 2 + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(26,31,113,0.15)';
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.restore();

      // Try loading profile image; fall back to initials
      const profileImage = profileData?.profile_image;
      let photoLoaded = false;

      if (profileImage) {
        try {
          const img = await loadImage(profileImage);
          ctx.save();
          ctx.beginPath();
          ctx.arc(photoCX, photoCY, photoSize / 2, 0, Math.PI * 2);
          ctx.clip();
          // Cover-fit: draw centered
          const scale = Math.max(photoSize / img.naturalWidth, photoSize / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, photoCX - dw / 2, photoCY - dh / 2, dw, dh);
          ctx.restore();
          photoLoaded = true;
        } catch {
          // CORS or load failure, fall through to initials
        }
      }

      if (!photoLoaded) {
        // Draw initials circle
        ctx.save();
        ctx.beginPath();
        ctx.arc(photoCX, photoCY, photoSize / 2, 0, Math.PI * 2);
        const initialsGrad = ctx.createLinearGradient(photoCX - photoSize / 2, photoCY - photoSize / 2, photoCX + photoSize / 2, photoCY + photoSize / 2);
        initialsGrad.addColorStop(0, LANSA_BRAND);
        initialsGrad.addColorStop(1, '#3D45A0');
        ctx.fillStyle = initialsGrad;
        ctx.fill();
        ctx.restore();

        const displayName = profileData?.name || userName || 'U';
        const initials = displayName
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0].toUpperCase())
          .join('');
        ctx.save();
        ctx.font = `bold ${photoSize * 0.35}px sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials, photoCX, photoCY);
        ctx.restore();
      }

      // ── Name ─────────────────────────────────────────────────────
      const displayName = profileData?.name || userName || '';
      const nameY = photoCY + photoSize / 2 + 36;

      ctx.save();
      ctx.font = `bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillStyle = LANSA_BRAND;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      // Truncate if too long
      let nameText = displayName;
      while (ctx.measureText(nameText).width > W - PADDING * 2 && nameText.length > 3) {
        nameText = nameText.slice(0, -2) + '…';
      }
      ctx.fillText(nameText, W / 2, nameY);
      ctx.restore();

      // Subtitle
      ctx.save();
      ctx.font = `400 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillStyle = '#6B7280';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Scan to view profile', W / 2, nameY + 38);
      ctx.restore();

      // ── QR Code ──────────────────────────────────────────────────
      const qrSize = 280;
      const qrX = (W - qrSize) / 2;
      const qrY = nameY + 38 + 28 + 12;

      // QR card background
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.08)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 20);
      ctx.fill();
      ctx.restore();

      // Generate QR and draw it
      const qrDataURL = await QRCode.toDataURL(profileUrl, {
        width: qrSize,
        margin: 4,
        color: { dark: LANSA_BRAND, light: '#FFFFFF' },
      });
      const qrImg = await loadImage(qrDataURL);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // ── "Powered by [Lansa logo]" badge ──────────────────────────
      const prefixFont = `400 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

      ctx.font = prefixFont;
      const prefixW = ctx.measureText('Powered by ').width;

      // Load real Lansa combination mark logo
      const logoImg = await loadImage(lansaLogoUrl);
      // Scale logo to 26px tall, preserve aspect ratio
      const logoH = 26;
      const logoW = (logoImg.naturalWidth / logoImg.naturalHeight) * logoH;

      const contentW = prefixW + logoW;
      const badgeH   = 44;
      const badgePad = 24;
      const badgeW   = contentW + badgePad * 2;
      const badgeY   = H - 60;
      const badgeX   = (W - badgeW) / 2;
      const midY     = badgeY + badgeH / 2;

      // Pill background
      ctx.save();
      ctx.fillStyle = 'rgba(26,31,113,0.06)';
      drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.restore();

      // "Powered by "
      let cursorX = badgeX + badgePad;
      ctx.save();
      ctx.font = prefixFont;
      ctx.fillStyle = '#6B7280';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Powered by ', cursorX, midY);
      cursorX += prefixW;
      ctx.restore();

      // Lansa combination mark logo image
      ctx.drawImage(logoImg, cursorX, midY - logoH / 2, logoW, logoH);

      const dataUrl = canvas.toDataURL('image/png');
      if (request === generation.current) setCompositeDataUrl(dataUrl);
    } catch (error) {
      if (request === generation.current) setError(true);
    } finally {
      if (request === generation.current) setIsGenerating(false);
    }
  }, [user?.id, profileData, profileUrl, userName]);

  useEffect(() => {
    if (isOpen && profileData && user?.id) void generateCompositeCard();
  }, [isOpen, profileData, user?.id, generateCompositeCard]);

  const downloadCard = () => {
    if (!compositeDataUrl) return;
    const link = document.createElement('a');
    link.download = `lansa-profile-${user?.id?.slice(0, 8)}.png`;
    link.href = compositeDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'Downloaded!', description: 'Profile card saved.' });
  };

  const dataUrlToFile = async (dataUrl: string, filename: string): Promise<File> => {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return new File([blob], filename, { type: 'image/png' });
  };

  const shareCard = async () => {
    if (compositeDataUrl && canShareFiles) {
      try {
        const file = await dataUrlToFile(compositeDataUrl, 'lansa-profile.png');
        await navigator.share({
          files: [file],
          title: `${profileData?.name || userName || 'My'} Profile`,
          text: `Check out my Lansa profile! ${profileUrl}`,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return; // User cancelled
      }
    }

    // Desktop / unsupported fallback: download + copy link
    downloadCard();
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast({ title: 'Link copied!', description: 'Profile card downloaded and link copied.' });
    } catch {
      toast({ title: 'Downloaded', description: 'Profile card downloaded.' });
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast({ title: 'Copied!', description: 'Profile link copied to clipboard.' });
    } catch {
      toast({ title: 'Error', description: 'Failed to copy link.', variant: 'destructive' });
    }
  };

  return (
    <Drawer open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }} shouldScaleBackground={false}>
      <DrawerContent className="seeker-theme profile-qr-drawer">
        <div className="flex items-center gap-3 px-5 py-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><LansaIcon name="card" size={24} /></span>
          <div className="flex-1 min-w-0">
            <DrawerTitle className="font-urbanist text-xl">Your digital card</DrawerTitle>
            <DrawerDescription>Share your LANSA profile</DrawerDescription>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close digital card"><X className="h-5 w-5" /></Button>
        </div>
        <div className="profile-qr-body">
          <div className="profile-qr-preview">
            {isGenerating ? (
              <div role="status" className="flex h-full flex-col items-center justify-center gap-3 bg-primary/5 rounded-lg">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Creating your card…</p>
              </div>
            ) : compositeDataUrl ? (
              <img src={compositeDataUrl} alt="Your LANSA profile QR card" className="h-full w-full object-contain" />
            ) : error ? (
              <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center bg-primary/5 rounded-lg">
                <p className="text-sm">{user?.id ? 'Your card could not be loaded. Please try again.' : 'Sign in to create your profile card.'}</p>
                {user?.id && <Button variant="outline" onClick={() => setRetry((n) => n + 1)}>Try again</Button>}
              </div>
            ) : null}
          </div>
          {profileData && !profileData.is_public && (
            <p className="mt-3 rounded-lg border border-border bg-primary/5 p-3 text-sm text-muted-foreground">Your shareable profile is private. Enable “Shareable profile link” in Profile visibility before others can view it.</p>
          )}
        </div>
        <div className="profile-qr-actions">
          <Button onClick={shareCard} disabled={!compositeDataUrl} variant="primary" className="w-full gap-2">
            <Share className="h-4 w-4" />{canShareFiles ? 'Share card' : 'Download & share'}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={downloadCard} disabled={!compositeDataUrl} variant="outline" className="gap-2"><Download className="h-4 w-4" />Save image</Button>
            <Button onClick={copyLink} disabled={!compositeDataUrl} variant="outline" className="gap-2"><Copy className="h-4 w-4" />Copy link</Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
