import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ProfileCompletionStep {
  key: string;
  label: string;
  weight: number;
  cta_route: string;
}

export interface ProfileCompletion {
  score: number;
  is_complete: boolean;
  missing_steps: ProfileCompletionStep[];
  nudge_paused: boolean;
  last_nudge_sent_at: string | null;
  loading: boolean;
}

const DISMISS_KEY = (uid: string) => `lansa:completion_dismissed_until:${uid}`;

async function fetchCompletion(userId: string) {
  const { data, error } = await supabase
    .from("profile_completion_state")
    .select("score, is_complete, missing_steps, nudge_paused, last_nudge_sent_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return {
    score: data?.score ?? 0,
    is_complete: !!data?.is_complete,
    missing_steps: Array.isArray(data?.missing_steps) ? (data!.missing_steps as unknown as ProfileCompletionStep[]) : [],
    nudge_paused: !!data?.nudge_paused,
    last_nudge_sent_at: data?.last_nudge_sent_at ?? null,
  };
}

/** Cached per user so revisiting a screen shows progress instantly while it refreshes. */
export function useProfileCompletion(userId: string | undefined) {
  const q = useQuery({ queryKey: ["profile-completion", userId], queryFn: () => fetchCompletion(userId!), enabled: !!userId, staleTime: 60_000 });
  const state: ProfileCompletion = q.data
    ? { ...q.data, loading: false }
    : { score: 0, is_complete: false, missing_steps: [], nudge_paused: false, last_nudge_sent_at: null, loading: !q.isError };
  const load = useCallback(async () => { await q.refetch(); }, [q.refetch]);

  const dismissedUntil = userId ? localStorage.getItem(DISMISS_KEY(userId)) : null;
  const dismissedActive = dismissedUntil ? new Date(dismissedUntil) > new Date() : false;

  const dismissForToday = () => {
    if (!userId) return;
    const until = new Date();
    until.setHours(until.getHours() + 24);
    localStorage.setItem(DISMISS_KEY(userId), until.toISOString());
  };

  return { ...state, dismissedActive, dismissForToday, refresh: load };
}