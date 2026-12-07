import { useState, useEffect } from 'react';
import type { DiscoveryProfile } from '@/services/discoveryService';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CertSeals } from '@/components/common/CertSeals';
import { sealsFor } from '@/components/common/certSealModel';
import { LansaIcon } from '@/components/common/LansaIcon';
import { Loader2, MapPin } from 'lucide-react';
import { matchSummaryService } from '@/services/matchSummaryService';
import { useAuth } from '@/contexts/AuthContext';

export function LeftPanel({ profile }: { profile: DiscoveryProfile }) {
  const { user } = useAuth();
  const [matchSummary, setMatchSummary] = useState('');
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const seals = sealsFor(profile.isCertified, profile.certSectors);
  const initials = profile.name?.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?';
  const hasPhoto = Boolean(profile.profile_image) && !photoFailed;

  useEffect(() => {
    let active = true;
    setMatchSummary('');
    setExpanded(false);
    if (!user?.id || !profile.user_id) return;
    setIsLoadingSummary(true);
    matchSummaryService.getMatchSummary(user.id, profile)
      .then(summary => { if (active) setMatchSummary(summary); })
      .catch(() => { if (active) setMatchSummary(profile.about_text || 'Profile insight is unavailable right now.'); })
      .finally(() => { if (active) setIsLoadingSummary(false); });
    return () => { active = false; };
  }, [user?.id, profile.user_id]);

  return (
    <aside className="cd-identity" aria-label="Candidate identity">
      <div className="cd-photo-wrap">
        <Button variant="ghost" className="cd-photo" onClick={() => setPhotoOpen(true)} disabled={!hasPhoto} aria-label={`View photo of ${profile.name}`}>
          <Avatar className="cd-portrait">
            <AvatarImage src={profile.profile_image || undefined} alt={profile.name} className="object-cover" onLoadingStatusChange={status => setPhotoFailed(status === 'error')} />
            <AvatarFallback className="cd-photo-fallback">{initials}</AvatarFallback>
          </Avatar>
          {hasPhoto && <span className="cd-photo-zoom"><LansaIcon name="search" size={18} /></span>}
        </Button>
        {seals.length > 0 && <div className="cd-photo-seals"><CertSeals seals={seals} size={38} /><span>LANSA certified</span></div>}
      </div>
      <div className="cd-name">
        <p className="cd-eyebrow">Meet your next team member</p>
        <h2>{profile.name}</h2>
        <p className="cd-role">{profile.title || 'Professional'}</p>
        {profile.location && <p className="cd-location"><MapPin size={15} />{profile.location}</p>}
      </div>
      <section className="cd-insight" aria-labelledby="cd-insight-title">
        <div className="cd-section-heading"><span className="cd-icon"><LansaIcon name="discover" size={20} /></span><h3 id="cd-insight-title">Profile insight</h3></div>
        {isLoadingSummary ? <p className="cd-loading" role="status"><Loader2 size={16} className="animate-spin" />Preparing insight…</p> : <>
          <p className={expanded ? '' : 'cd-clamped'}>{matchSummary || 'An insight will appear when available.'}</p>
          {matchSummary.length > 220 && <Button variant="link" className="cd-text-action" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>{expanded ? 'Show less' : 'Read full insight'}<LansaIcon name="chevron" size={14} /></Button>}
        </>}
        <small>AI-assisted insight, not a hiring recommendation.</small>
      </section>
      <Dialog open={photoOpen} onOpenChange={setPhotoOpen}>
        <DialogContent className="cd-photo-dialog w-[calc(100%-2rem)] max-w-[40rem]">
          <DialogTitle>{profile.name}</DialogTitle>
          <DialogDescription>Profile photo</DialogDescription>
          {hasPhoto && <img src={profile.profile_image} alt={profile.name} />}
        </DialogContent>
      </Dialog>
    </aside>
  );
}
