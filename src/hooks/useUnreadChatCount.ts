import { useEffect, useSyncExternalStore } from "react";
import { chatService } from "@/services/chatService";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/UnifiedAuthProvider";

/**
 * One unread-chat count, one query and one live connection per signed-in
 * user, shared by every badge on screen (top bar, rail, bottom tabs). The
 * connection opens with the first badge and closes with the last.
 */
type Shared = {
  userId: string;
  count: number;
  consumers: number;
  channel: ReturnType<typeof supabase.channel> | null;
  timer: ReturnType<typeof setTimeout> | null;
};

let shared: Shared | null = null;
// Badges listen here rather than on one account's record, so they keep
// updating when the record is created after they mount or swapped on sign-in.
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

async function refresh(s: Shared) {
  try {
    const count = await chatService.getTotalUnreadCount();
    // Ignore a late answer for an account that is no longer the active one.
    if (shared !== s || s.count === count) return;
    s.count = count;
    emit();
  } catch (error) {
    console.error("Error refreshing unread chat count:", error);
  }
}

function acquire(userId: string): Shared {
  if (shared && shared.userId !== userId) dispose(shared);
  if (!shared) {
    const s: Shared = { userId, count: 0, consumers: 0, channel: null, timer: null };
    shared = s;
    // Debounced: a burst of messages causes one recount 700ms after the last.
    const debounced = () => {
      if (s.timer) clearTimeout(s.timer);
      s.timer = setTimeout(() => refresh(s), 700);
    };
    // Only messages NOT sent by this user, so sending never recounts.
    s.channel = supabase
      .channel(`unread_badge_${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `sender_id=neq.${userId}` }, debounced)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter: `sender_id=neq.${userId}` }, debounced)
      .subscribe();
    refresh(s);
  }
  shared.consumers += 1;
  return shared;
}

function dispose(s: Shared) {
  if (s.timer) clearTimeout(s.timer);
  if (s.channel) supabase.removeChannel(s.channel);
  s.channel = null;
  if (shared === s) {
    shared = null;
    emit();
  }
}

function release(s: Shared) {
  s.consumers -= 1;
  // Wait a tick so moving between screens reuses the open connection.
  if (s.consumers <= 0) setTimeout(() => { if (s.consumers <= 0) dispose(s); }, 0);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useUnreadChatCount() {
  const { user } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    const s = acquire(userId);
    return () => release(s);
  }, [userId]);

  return useSyncExternalStore(
    subscribe,
    () => (shared && shared.userId === userId ? shared.count : 0),
    () => 0,
  );
}
