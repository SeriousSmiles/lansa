import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { coachDay, type CoachMessage } from "@/lib/coach/coachModel";

export type CoachSendResult =
  | { ok: true; used: number; messages: CoachMessage[] }
  | { ok: false; reason: "limit" | "unavailable" | "not_available" };

/** The member's saved coach conversation, today's reply count and sending; every key is scoped to the user. */
export function useCoach(userId: string | undefined, enabled: boolean) {
  const qc = useQueryClient();
  const messagesKey = ["coach-messages", userId];
  const usageKey = ["coach-usage", userId];

  const messages = useQuery({
    queryKey: messagesKey,
    enabled: !!userId && enabled,
    staleTime: 60_000,
    queryFn: async (): Promise<CoachMessage[]> => {
      const { data, error } = await supabase.from("ai_coach_messages")
        .select("id, role, content, blocks, quick_replies, created_at")
        .eq("user_id", userId!).is("archived_at", null).order("created_at", { ascending: false }).limit(60);
      if (error) throw error;
      return ((data ?? []) as unknown as CoachMessage[]).reverse();
    },
  });

  const usage = useQuery({
    queryKey: usageKey,
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase.from("ai_coach_usage").select("replies")
        .eq("user_id", userId!).eq("usage_date", coachDay()).maybeSingle();
      if (error) throw error;
      return data?.replies ?? 0;
    },
  });

  const send = useMutation({
    mutationFn: async (text: string): Promise<CoachSendResult> => {
      const { data, error } = await supabase.functions.invoke("lansa-coach", { body: { action: "send", text } });
      if (error || !data) return { ok: false, reason: "unavailable" };
      return data as CoachSendResult;
    },
    onSuccess: (result) => {
      if (result.ok === true) {
        qc.setQueryData<CoachMessage[]>(messagesKey, (old = []) => [...old, ...result.messages]);
        qc.setQueryData(usageKey, result.used);
      } else if (result.reason === "limit") {
        qc.invalidateQueries({ queryKey: usageKey });
      }
    },
  });

  const reset = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("lansa-coach", { body: { action: "reset" } });
      if (error || !data?.ok) throw new Error("reset failed");
    },
    onSuccess: () => qc.setQueryData<CoachMessage[]>(messagesKey, []),
  });

  return { messages, usage, send, reset };
}
