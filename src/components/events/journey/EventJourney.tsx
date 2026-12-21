import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, X } from 'lucide-react';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { JOURNEY_COPY, shouldInvite } from '@/lib/events/eventJourneyModel';
import { enterLansaFromEvent } from '@/lib/events/eventReturn';
import { useEventJourney } from './useEventJourney';
import businessPhoto from '@/assets/journey/journey-business-handshake.jpg.asset.json';
import seekerPhoto from '@/assets/journey/journey-seeker-cv.jpg.asset.json';

/**
 * Optional, benefit-led bridge from an event into LANSA. Never blocks the pass or RSVP;
 * "Later" hides it until the person opens it again.
 */
export function EventJourneyCard({ onLater }: { onLater?: () => void }) {
  const { uid, track, journey, progress, mark } = useEventJourney();
  const [open, setOpen] = useState(false);
  const copy = JOURNEY_COPY[track];
  const visible = track === 'setup' ? !!uid : shouldInvite(journey || null, progress?.dismissed_at);
  useEffect(() => { if (visible && track !== 'setup' && !progress?.prompt_seen_at) mark({ prompt_seen_at: new Date().toISOString() }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [visible, track]);
  if (!visible) return null;

  if (track === 'setup') return (
    <aside className="jr-card" aria-label="Get more from LANSA">
      <p className="jr-eyebrow">{copy.eyebrow}</p>
      <h2 className="jr-title">{copy.title}</h2>
      <p className="jr-body">{copy.body}</p>
      <Link className="jr-cta" to="/onboarding" state={{ eventAppEntry: true }} onClick={enterLansaFromEvent}>{copy.cta}<ChevronRight className="h-4 w-4 shrink-0" /></Link>
    </aside>
  );

  const total = journey!.steps.length;
  const pct = Math.round((journey!.doneCount / total) * 100);
  const start = () => { setOpen(true); if (!progress?.started_at) mark({ started_at: new Date().toISOString(), dismissed_at: null }); };
  const later = () => { mark({ dismissed_at: new Date().toISOString() }); onLater?.(); };

  return (
    <aside className="jr-card" aria-label="Your next step in LANSA">
      <div className="jr-head">
        <p className="jr-eyebrow">{copy.eyebrow}</p>
        <span className="jr-count">{journey!.doneCount} of {total} done</span>
      </div>
      <h2 className="jr-title">{copy.title}</h2>
      <p className="jr-body">{copy.body}</p>
      <div className="jr-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Journey progress"><span style={{ width: `${pct}%` }} /></div>
      <p className="jr-next"><span>Next:</span> {journey!.next!.promise}</p>
      <div className="jr-actions">
        <button type="button" className="jr-cta" onClick={start}>{journey!.doneCount > 0 ? 'Continue' : copy.cta}<ChevronRight className="h-4 w-4 shrink-0" /></button>
        <button type="button" className="jr-later" onClick={later}>{copy.later}</button>
      </div>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="jr-drawer">
          <div className="jr-drawer-inner">
            <div className="jr-hero" style={{ backgroundImage: `url(${track === 'seeker' ? seekerPhoto.url : businessPhoto.url})` }}>
              <button type="button" className="jr-close" aria-label="Close" onClick={() => setOpen(false)}><X className="h-4 w-4" /></button>
              <div className="jr-hero-text">
                <span className="jr-hero-pill">{journey!.doneCount} of {total} done</span>
                <DrawerTitle className="jr-hero-title">{track === 'seeker' ? 'Make your next introduction count' : 'Turn good conversations into hiring progress'}</DrawerTitle>
                <DrawerDescription className="jr-hero-body">{track === 'seeker' ? 'A standout CV and a profile employers can trust, built in minutes.' : 'Meet certified talent, post a role and hire faster, all in one place.'}</DrawerDescription>
              </div>
            </div>
            <ol className="jr-steps">
              {journey!.steps.map((s, i) => {
                const isNext = s.key === journey!.next?.key;
                return (
                  <li key={s.key} className={`jr-step${s.done ? ' is-done' : ''}${isNext ? ' is-next' : ''}`}>
                    <span className="jr-dot" aria-hidden="true">{s.done ? <Check className="h-4 w-4" /> : i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="jr-step-title">{s.title}</p>
                      <p className="jr-step-promise">{s.promise}</p>
                      {(isNext || !s.done) && <p className="jr-step-detail">{s.detail}</p>}
                      {isNext && <Link className="jr-cta jr-cta-sm" to={s.to} onClick={() => mark({ last_step: i })}>{s.action}<ChevronRight className="h-4 w-4 shrink-0" /></Link>}
                      {!isNext && !s.done && <Link className="jr-link" to={s.to}>{s.action}</Link>}
                    </div>
                  </li>);
              })}
            </ol>
            {track === 'business' && <p className="jr-note"><strong>Not hiring today?</strong> Your contacts stay saved. Nothing is published unless you choose to.</p>}
          </div>
        </DrawerContent>
      </Drawer>
    </aside>
  );
}
