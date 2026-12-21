import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { resolveEventReturn } from '@/lib/events/eventModel';

/**
 * A confirmation link may land on the site root or the generic callback (another device, or a redirect
 * the auth allowlist rewrote). If this confirmed user has their own pending event intent, resume the RSVP.
 * Everyone else keeps standard routing. The event page consumes the intent once the pass exists.
 */
export function EventIntentResolver() {
  const { session } = useUnifiedAuth();
  const user = session?.user;
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const to = resolveEventReturn({ pathname, confirmed: !!user?.email_confirmed_at, intent: user?.user_metadata?.event_intent, eventAppEntry: state?.eventAppEntry === true });
    if (to) navigate(to, { replace: true });
  }, [user, pathname, state, navigate]);
  return null;
}
