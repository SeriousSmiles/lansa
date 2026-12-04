import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** The person or company behind a notification, shown the same way on every screen that lists notifications. */
export type NotificationPerson = { name: string | null; image: string | null };

const cache = new Map<string, Promise<NotificationPerson | null>>();

export function notificationPersonId(metadata: unknown): string | undefined {
  const m = (metadata || {}) as Record<string, string | undefined>;
  return m.other_user_id || m.employer_id || m.applicant_id || m.requester_id || m.sender_id;
}

function loadPerson(id: string) {
  if (!cache.has(id)) {
    cache.set(id, (async () => {
      const { data } = await supabase
        .from("chat_participants_view")
        .select("name, profile_image, organization_name, organization_logo")
        .eq("user_id", id).limit(1).maybeSingle();
      if (!data) return null;
      const isOrg = !!data.organization_name;
      return {
        name: (isOrg ? data.organization_name : data.name) ?? data.name,
        image: (isOrg && data.organization_logo) || data.profile_image || data.organization_logo || null,
      };
    })().catch(() => { cache.delete(id); return null; }));
  }
  return cache.get(id)!;
}

export function useNotificationPerson(metadata: unknown) {
  const id = notificationPersonId(metadata);
  const [person, setPerson] = useState<NotificationPerson | null>(null);
  useEffect(() => {
    let active = true;
    setPerson(null);
    if (id) loadPerson(id).then((p) => active && setPerson(p));
    return () => { active = false; };
  }, [id]);
  return person;
}
