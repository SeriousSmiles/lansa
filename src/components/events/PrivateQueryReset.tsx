import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PRIVATE_EVENT_QUERY_ROOTS } from '@/lib/events/eventModel';

/** Drops cached private event data when someone signs out or a different account signs in on this device. */
export function PrivateQueryReset() {
  const qc = useQueryClient();
  const last = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const drop = () => qc.removeQueries({ predicate: (q) => PRIVATE_EVENT_QUERY_ROOTS.includes(String(q.queryKey[0])) });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      const uid = s?.user?.id ?? null;
      if (event === 'SIGNED_OUT' || (last.current !== undefined && last.current !== uid)) drop();
      last.current = uid;
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);
  return null;
}
