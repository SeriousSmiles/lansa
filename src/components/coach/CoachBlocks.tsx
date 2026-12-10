import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LansaIcon, type LansaIconName } from "@/components/common/LansaIcon";
import {
  COACH_ACTIONS, COACH_ACTION_ROUTES, COACH_FIELDS, isApplied, profilePatch, type CoachAction, type CoachBlock, type CoachField,
} from "@/lib/coach/coachModel";
import { closeCoach } from "@/lib/coach/coachStore";

const ACTION_ICONS: Record<CoachAction, LansaIconName> = {
  share_qr_card: "card", open_resume: "resume", take_certification: "certified", browse_jobs: "jobs",
  open_resources: "learn", edit_profile: "profile", open_events: "events",
};

type Profile = Record<string, unknown> | null | undefined;

/** A suggestion the member can adjust and save into the right place in their profile; nothing saves on its own. */
function FieldCard({ block, userId, profile }: { block: Extract<CoachBlock, { type: "profile_field" }>; userId: string; profile: Profile }) {
  const spec = COACH_FIELDS[block.field as CoachField];
  const qc = useQueryClient();
  const [value, setValue] = useState(block.value);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const applied = isApplied(block.field, value, profile);
  const id = `co-field-${block.field}-${block.value.length}`;

  const save = async () => {
    const patch = profilePatch(block.field, value, (profile?.skills as string[]) ?? []);
    if (!patch || state === "saving") return;
    setState("saving");
    const { data, error } = await supabase.from("user_profiles").update(patch).eq("user_id", userId).select("user_id");
    if (error || !data?.length) { setState("error"); return; }
    setState("idle");
    await qc.invalidateQueries({ queryKey: ["coach-profile", userId] });
    qc.invalidateQueries({ queryKey: ["profile-completion"] });
    window.dispatchEvent(new Event("lansa:profile-updated"));
  };

  return (
    <div className="co-card" data-kind="field">
      <p className="co-card-eyebrow"><LansaIcon name="edit" size={16} />For your profile · {spec.label}</p>
      <label className="co-card-title" htmlFor={id}>{block.title}</label>
      <textarea id={id} className="co-field" rows={spec.multiline ? 5 : 2} maxLength={spec.max} value={value} onChange={(e) => setValue(e.target.value)} />
      {block.body && <p className="co-card-body">{block.body}</p>}
      <div className="co-card-foot">
        {applied
          ? <span className="co-saved"><LansaIcon name="check" size={18} />Saved to your profile</span>
          : <button type="button" className="co-btn" onClick={save} disabled={state === "saving" || !value.trim()}>
              {state === "saving" ? "Saving…" : block.field === "skills" ? "Add to my profile" : "Save to my profile"}
            </button>}
        {!applied && <span className="co-hint">You can edit it first</span>}
      </div>
      {state === "error" && <p role="alert" className="co-error">Couldn't save that. Please try again.</p>}
    </div>
  );
}

/** A practice answer to say out loud: the structure first, then a draft the member can copy and make their own. */
function AnswerCard({ block }: { block: Extract<CoachBlock, { type: "answer" }> }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(block.value); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };
  return (
    <div className="co-card" data-kind="answer">
      <p className="co-card-eyebrow"><LansaIcon name="coach" size={16} />Practice answer</p>
      <p className="co-card-title">“{block.title.replace(/^[“"']+|[”"']+$/g, "")}”</p>
      {block.body && <p className="co-card-body">{block.body}</p>}
      {block.steps.length > 0 && (
        <ol className="co-answer-parts">
          {block.steps.map((step, index) => (
            <li key={`${step.title}-${index}`}><strong>{step.title}</strong><span>{step.body}</span></li>
          ))}
        </ol>
      )}
      <p className="co-answer-draft">{block.value}</p>
      <div className="co-card-foot">
        <button type="button" className="co-btn" onClick={copy}>{copied ? "Copied" : "Copy answer"}</button>
        <span className="co-hint">Say it out loud, then send me your version</span>
      </div>
    </div>
  );
}

export function CoachBlocks({ blocks, userId, profile }: { blocks: CoachBlock[]; userId: string; profile: Profile }) {
  const navigate = useNavigate();
  if (!blocks?.length) return null;
  return (
    <div className="co-blocks">
      {blocks.map((b, i) => {
        if (b.type === "profile_field" && b.field in COACH_FIELDS) return <FieldCard key={i} block={b} userId={userId} profile={profile} />;
        if (b.type === "action" && b.action in COACH_ACTION_ROUTES) {
          return (
            <div key={i} className="co-card" data-kind="action">
              <p className="co-card-title">{b.title}</p>
              {b.body && <p className="co-card-body">{b.body}</p>}
              <button type="button" className="co-btn" onClick={() => { closeCoach(); navigate(COACH_ACTION_ROUTES[b.action]); }}>
                <LansaIcon name={ACTION_ICONS[b.action]} size={18} />{COACH_ACTIONS[b.action].label}
              </button>
            </div>
          );
        }
        if (b.type === "plan") {
          return (
            <div key={i} className="co-card" data-kind="plan">
              <p className="co-card-eyebrow"><LansaIcon name="coach" size={16} />Your coach plan</p>
              <p className="co-card-title">{b.title}</p>
              {b.body && <p className="co-card-body">{b.body}</p>}
              <ol className="co-plan-steps">
                {b.steps.map((step, stepIndex) => (
                  <li key={`${step.title}-${stepIndex}`}>
                    <span className="co-plan-number" aria-hidden>{stepIndex + 1}</span>
                    <div className="co-plan-step">
                      <p className="co-card-title">{step.title}</p>
                      <p className="co-card-body">{step.body}</p>
                      {step.action && (
                        <button type="button" className="co-btn" onClick={() => { closeCoach(); navigate(COACH_ACTION_ROUTES[step.action!]); }}>
                          <LansaIcon name={ACTION_ICONS[step.action]} size={18} />{COACH_ACTIONS[step.action].label}
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          );
        }
        if (b.type === "answer") return <AnswerCard key={i} block={b} />;
        if (b.type === "tip") {
          return (
            <div key={i} className="co-card" data-kind="tip">
              <p className="co-card-eyebrow">Outside LANSA</p>
              <p className="co-card-title">{b.title}</p>
              <p className="co-card-body">{b.body}</p>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}
