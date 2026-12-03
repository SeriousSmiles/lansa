import { Link, useLocation, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { EventShell } from '@/components/events/EventShell';
import { SaveContact } from '@/components/events/SaveContact';
import { useSession } from './EventCampaign';
import { TOKEN_RE } from '@/lib/events/contactCard';

/** Opened from the URL inside a contact QR or a shared link. */
export default function ContactLink() {
  const { token = '' } = useParams();
  const session = useSession();
  const location = useLocation();
  return (
    <EventShell title="Connection card" visual="community" compact>
      {session === undefined ? <div className="ev-card ev-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
        : !TOKEN_RE.test(token) ? <div className="ev-card"><h2 className="ev-step-title">Card not found</h2><p className="ev-lead">This link is incomplete. Ask the person to share it again.</p></div>
        : !session?.user ? <div className="ev-card"><h2 className="ev-step-title">Sign in to connect</h2><p className="ev-lead">Event guests can save each other's cards in LANSA. Sign in with the account you registered with.</p><Link className="ev-next" to="/auth" state={{ from: location }}>Sign in</Link></div>
        : <SaveContact token={token} method="link" />}
    </EventShell>
  );
}
