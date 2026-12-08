import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LansaIcon } from "@/components/common/LansaIcon";
import { useCoach } from "@/hooks/useCoach";
import { DAILY_REPLY_LIMIT, MAX_MEMBER_MESSAGE, counterLabel, repliesLeft } from "@/lib/coach/coachModel";
import { CoachBlocks } from "./CoachBlocks";

const STARTERS = ["Sharpen my headline", "Review my About me", "What should I improve first?", "Help me prepare for an interview"];

/** Coach text is plain: paragraphs, and lines starting with "- " as a short list. */
function CoachText({ text }: { text: string }) {
  return (
    <div className="co-text">
      {text.split(/\n{2,}/).map((para, i) => {
        const lines = para.split("\n").map((l) => l.trim()).filter(Boolean);
        return lines.length && lines.every((l) => l.startsWith("- "))
          ? <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>
          : <p key={i}>{lines.map((l, j) => <span key={j}>{l}{j < lines.length - 1 && <br />}</span>)}</p>;
      })}
    </div>
  );
}

export function CoachPanel({ open, onOpenChange, userId }: { open: boolean; onOpenChange: (open: boolean) => void; userId: string }) {
  const { messages, usage, send, reset } = useCoach(userId, open);
  const profile = useQuery({
    queryKey: ["coach-profile", userId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_profiles").select("title, about_text, professional_goal, skills").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data as Record<string, unknown> | null;
    },
  });
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [problem, setProblem] = useState<"unavailable" | "not_available" | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const list = messages.data ?? [];
  const used = usage.data ?? 0;
  const left = repliesLeft(used);
  const busy = send.isPending;
  const last = list[list.length - 1];

  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [list.length, pending, open, problem]);

  const submit = async (text: string) => {
    const clean = text.trim().slice(0, MAX_MEMBER_MESSAGE);
    if (!clean || busy || left === 0) return;
    setProblem(null);
    setPending(clean);
    setDraft("");
    const result = await send.mutateAsync(clean).catch(() => ({ ok: false as const, reason: "unavailable" as const }));
    setPending(null);
    if (result.ok === false && result.reason !== "limit") { setProblem(result.reason); setDraft(clean); }
    inputRef.current?.focus();
  };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); submit(draft); };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(draft); }
  };
  const startFresh = async () => {
    setConfirmReset(false);
    try { await reset.mutateAsync(); setProblem(null); } catch { setProblem("unavailable"); }
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="co-overlay" />
        <Dialog.Content className="seeker-theme co-panel" aria-describedby={undefined} onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus({ preventScroll: true }); }}>
          <header className="co-head">
            <span className="co-mark" aria-hidden><LansaIcon name="coach" size={22} /></span>
            <div className="co-head-text">
              <Dialog.Title className="co-title">LANSA coach</Dialog.Title>
              <p className="co-counter" data-low={left <= 3 || undefined} aria-live="polite">
                {usage.isError ? "Couldn't load today's count" : usage.isLoading ? "Checking today's replies…" : counterLabel(used)}
              </p>
            </div>
            {list.length > 0 && <button type="button" className="co-icon-btn" onClick={() => setConfirmReset(true)} aria-label="Start a fresh chat"><LansaIcon name="refresh" size={20} /></button>}
            <Dialog.Close className="co-icon-btn" aria-label="Close coach"><LansaIcon name="close" size={20} /></Dialog.Close>
          </header>
          <div className="co-meter" role="presentation"><span style={{ width: `${(left / DAILY_REPLY_LIMIT) * 100}%` }} data-low={left <= 3 || undefined} /></div>

          {confirmReset && (
            <div className="co-confirm" role="alertdialog" aria-label="Start a fresh chat">
              <p>Clear this chat and start fresh? Your daily count stays the same.</p>
              <div><button type="button" className="co-btn" onClick={startFresh}>Start fresh</button><button type="button" className="co-btn" data-quiet onClick={() => setConfirmReset(false)}>Keep chat</button></div>
            </div>
          )}

          <div className="co-scroll" role="log" aria-label="Conversation with the LANSA coach">
            {messages.isLoading && <p className="co-note">Loading your conversation…</p>}
            {messages.isError && <p className="co-note" role="alert">Couldn't load your conversation. Close and open the coach to try again.</p>}
            {!messages.isLoading && !messages.isError && list.length === 0 && !pending && (
              <div className="co-empty">
                <span className="co-mark" data-big aria-hidden><LansaIcon name="coach" size={30} /></span>
                <h3>How can I help you present yourself?</h3>
                <p>Ask me anything about your profile, your resume or your next step. I only look at your own profile, and you decide what gets saved.</p>
                <div className="co-chips">{STARTERS.map((s) => <button key={s} type="button" className="co-chip" disabled={left === 0 || busy} onClick={() => submit(s)}>{s}</button>)}</div>
              </div>
            )}
            {list.map((m) => m.role === "user"
              ? <div key={m.id} className="co-msg" data-role="user"><p>{m.content}</p></div>
              : (
                <div key={m.id} className="co-msg" data-role="coach">
                  <CoachText text={m.content} />
                  <CoachBlocks blocks={m.blocks} userId={userId} profile={profile.data} />
                  {m.id === last?.id && !pending && m.quick_replies?.length > 0 && left > 0 && (
                    <div className="co-chips">{m.quick_replies.map((q) => <button key={q} type="button" className="co-chip" disabled={busy} onClick={() => submit(q)}>{q}</button>)}</div>
                  )}
                </div>
              ))}
            {pending && <div className="co-msg" data-role="user"><p>{pending}</p></div>}
            {pending && <p className="co-thinking" role="status">Thinking…</p>}
            {problem === "unavailable" && <p className="co-note" role="alert">The coach couldn't answer just now. That one wasn't counted, so you can send it again.</p>}
            {problem === "not_available" && <p className="co-note" role="alert">The coach is available on opportunity seeker accounts.</p>}
            <div ref={endRef} />
          </div>

          {left === 0 && !usage.isLoading ? (
            <p className="co-limit">You've used today's {DAILY_REPLY_LIMIT} replies. They refresh at midnight, Curaçao time. A good moment to act on one of the suggestions above.</p>
          ) : (
            <form className="co-composer" onSubmit={onSubmit}>
              <label className="sr-only" htmlFor="co-input">Message the LANSA coach</label>
              <textarea id="co-input" ref={inputRef} rows={1} maxLength={MAX_MEMBER_MESSAGE} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} placeholder="Ask about your profile or next step" />
              <button type="submit" className="co-send" disabled={!draft.trim() || busy} aria-label="Send"><LansaIcon name="apply" size={20} /></button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
