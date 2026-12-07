import { useEffect, useState } from "react";
import { notificationService } from "@/services/notificationService";
import { useAuth } from "@/contexts/UnifiedAuthProvider";
import { formatDistanceToNowStrict } from "date-fns";
import { Bell, Sparkles, Heart, ShieldCheck, Briefcase, MessageCircle, Loader2, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotificationPerson } from "@/hooks/useNotificationPerson";

interface ActivityItem {
  id: string;
  type: string;
  title: string;
  message?: string | null;
  action_url?: string | null;
  created_at: string;
  metadata?: unknown;
}

/** Colour family per kind of update, so the list can be scanned at a glance. */
function toneFor(type: string) {
  if (type.includes("match")) return "coral";
  if (type.includes("certif")) return "lagoon";
  if (type.includes("job") || type.includes("application")) return "mango";
  return "blue";
}

/** Stored titles can open with an emoji and messages can miss a name; show them as clean text. */
const clean = (text: string) => text.replace(/^[^\p{L}\p{N}]+/u, "").replace(/\bYou and\s+matched\b/, "You matched").trim();

function iconFor(type: string) {
  if (type.includes("match")) return Heart;
  if (type.includes("certif")) return ShieldCheck;
  if (type.includes("job") || type.includes("application")) return Briefcase;
  if (type.includes("chat") || type.includes("message")) return MessageCircle;
  if (type.includes("insight") || type.includes("ai")) return Sparkles;
  return Bell;
}

export function ActivityStream({ limit = 5 }: { limit?: number }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    let mounted = true;
    (async () => {
      const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      try {
        const data = await notificationService.getRecentNotifications(user.id, since, limit);
        if (mounted) setItems(data);
      } catch (error) {
        console.error('Recent activity could not load:', error);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [user?.id, limit]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="act-empty">
        <span className="act-icon mx-auto"><Bell className="h-[18px] w-[18px]" /></span>
        <p className="mt-3 text-sm text-muted-foreground">
          No recent activity yet. Updates from matches, applications and insights will appear here.
        </p>
      </div>
    );
  }

  return (
    <ul className="act-list">
      {items.map((item) => {
        const Icon = iconFor(item.type);
        const clickable = !!item.action_url;
        return (
          <li key={item.id}>
            <button type="button" disabled={!clickable} onClick={() => { if (item.action_url) navigate(item.action_url); }} className="act-row" data-tone={toneFor(item.type)}>
              <ActivityAvatar metadata={item.metadata} Icon={Icon} />
              <span className="min-w-0 flex-1">
                <span className="act-top"><span className="act-title">{clean(item.title)}</span><time className="act-time" dateTime={item.created_at}>{formatDistanceToNowStrict(new Date(item.created_at), { addSuffix: true })}</time></span>
                {item.message && <span className="act-msg">{clean(item.message)}</span>}
              </span>
              {clickable && <ChevronRight className="act-go h-4 w-4" aria-hidden="true" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A person's photo or company logo with a small coloured type badge; the type icon alone when there is no image. */
function ActivityAvatar({ metadata, Icon }: { metadata: unknown; Icon: typeof Bell }) {
  const person = useNotificationPerson(metadata);
  const [failed, setFailed] = useState(false);
  if (!person?.image || failed) return <span className="act-icon"><Icon className="h-[18px] w-[18px]" /></span>;
  return (
    <span className="act-avatar">
      <img src={person.image} alt="" onError={() => setFailed(true)} />
      <span className="act-badge"><Icon className="h-3 w-3" /></span>
    </span>
  );
}
