import { useRef, useState } from "react";
import { GraduationCap, Compass, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CarouselFrame, Field, ChoiceList } from "@/components/onboarding/carousel/CarouselFrame";
import { saveDraft, type DraftInputs } from "@/components/onboarding/carousel/onboardingDraftService";
import { MENTOR_STEPS, progressFor, resumeStep } from "@/components/onboarding/carousel/onboardingFlowModel";
import { MENTOR_PLANS, MENTOR_TIERS, xcg, type MentorTier } from "@/lib/pricing/pricingModel";
import { BIO_MAX, DISPLAY_NAME_MAX, MENTOR_TYPES, mentorTypeLabel, validateMentorName, type MentorType } from "@/lib/mentor/mentorModel";
import setupArt from "@/assets/illustrations/mentor-setup.webp";

type Saved = { display_name?: string; mentor_type?: MentorType; bio?: string; plan?: MentorTier };
type Props = { userId: string; draft: DraftInputs | null; setDraft: (d: DraftInputs) => void; onChangeRole: () => void; suggestedName?: string; onComplete: (upgrade: MentorTier | null) => Promise<void> | void };

const TYPE_ICON = { teacher: <GraduationCap className="h-5 w-5" />, coach: <Compass className="h-5 w-5" />, organization: <Users className="h-5 w-5" /> };
const planDetail = (t: MentorTier) => {
  const p = MENTOR_PLANS[t];
  const n = Number.isFinite(p.items) ? `${p.items} video${p.items === 1 ? "" : "s"} and ${p.items} document${p.items === 1 ? "" : "s"}` : "Unlimited videos and documents";
  return [n, p.link && "your own link", p.featured && "featured placement"].filter(Boolean).join(" · ");
};

/** Mentor setup in the shared carousel: who you are, what you teach, and a plan to start on. */
export function MentorOnboarding({ userId, draft, setDraft, onChangeRole, suggestedName, onComplete }: Props) {
  const saved = ((draft as any)?.mentor || {}) as Saved;
  const [step, setStep] = useState<string>(() => resumeStep("mentor", draft?.step));
  const [dir, setDir] = useState<1 | -1>(1);
  const [name, setName] = useState(saved.display_name || (suggestedName || "").slice(0, DISPLAY_NAME_MAX));
  const [type, setType] = useState<MentorType>(saved.mentor_type || "teacher");
  const [bio, setBio] = useState(saved.bio || "");
  const [plan, setPlan] = useState<MentorTier>(saved.plan || "free");
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const values = (): Saved => ({ display_name: name.trim(), mentor_type: type, bio: bio.trim(), plan });
  const go = async (to: string, d: 1 | -1 = 1) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      const next = await saveDraft(userId, draft, { user_intent: "mentor", step: to, mentor: values() } as DraftInputs);
      setDraft(next); setDir(d); setStep(to);
    } catch { setError("That didn’t save. Your answers are still here, so try again."); }
    finally { lock.current = false; setBusy(false); }
  };
  const back = (to: string) => { setError(null); setDir(-1); setStep(to); };

  const finish = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null);
    try {
      const v = values();
      const profile = await supabase.from("mentor_profiles").upsert({ user_id: userId, display_name: v.display_name!, bio: v.bio || null, mentor_type: type }, { onConflict: "user_id" });
      if (profile.error) throw profile.error;
      // Everyone starts on Free; a paid plan begins only after payment.
      const existing = await supabase.from("mentor_subscriptions").select("id").eq("user_id", userId).maybeSingle();
      if (existing.error) throw existing.error;
      if (!existing.data) {
        const sub = await supabase.from("mentor_subscriptions").insert({ user_id: userId, tier: "free", price_xcg: 0 });
        if (sub.error) throw sub.error;
      }
      const answers = await supabase.from("user_answers").upsert({ user_id: userId, user_type: "mentor", career_path_onboarding_completed: true }, { onConflict: "user_id" });
      if (answers.error) throw answers.error;
      const done = await supabase.from("user_profiles").update({ onboarding_completed: true }).eq("user_id", userId);
      if (done.error) throw done.error;
      await onComplete(plan === "free" ? null : plan);
    } catch {
      setError("We couldn’t finish your setup. Check your connection and try again.");
      lock.current = false; setBusy(false);
    }
  };

  const preview = (
    <div className="ob-mini is-visual is-mentor">
      <span className="ob-mini-tag">Mentor</span>
      <div className="ob-mini-photo" aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "M"}</div>
      <div className="ob-mini-body">
        <p className="ob-mini-name">{name.trim() || "Your name"}</p>
        <p className="ob-mini-title">{mentorTypeLabel(type)}</p>
        {bio.trim() && <p className="ob-mini-goal">{bio.trim()}</p>}
        {step === "plan" && <span className="ob-mini-vis">{MENTOR_PLANS[plan].label} plan</span>}
      </div>
    </div>
  );
  const common = { stepKey: step, direction: dir, progress: progressFor("mentor", step), busy, error, theme: "mentor-theme" };
  const prev = (s: string) => MENTOR_STEPS[Math.max(0, MENTOR_STEPS.indexOf(s as any) - 1)];

  switch (step) {
    case "identity": {
      const submit = () => { const e = validateMentorName(name); setNameError(e); if (!e) go("about"); };
      return (
        <CarouselFrame {...common} aside={preview} title="Who is teaching?" lead="This is how members see you next to your lessons." onBack={() => back(prev(step))} onNext={submit}>
          <form className="ob-form" noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <Field id="mo-name" label="Display name" error={nameError || undefined} hint={suggestedName && name === suggestedName ? "Filled in from your event RSVP. Keep it or change it." : "Your own name, or the name of your school or team"}>
              <input id="mo-name" className="ob-input" autoComplete="name" maxLength={DISPLAY_NAME_MAX} value={name} aria-invalid={!!nameError} aria-describedby={nameError ? "mo-name-err" : undefined} onChange={(e) => { setName(e.target.value); if (nameError) setNameError(null); }} />
            </Field>
            <ChoiceList name="Kind of mentor" value={type} onChange={(v) => setType(v as MentorType)} options={MENTOR_TYPES.map((t) => ({ value: t.value, label: t.label, detail: t.detail, icon: TYPE_ICON[t.value] }))} />
            <button type="submit" hidden />
          </form>
        </CarouselFrame>
      );
    }
    case "about":
      return (
        <CarouselFrame {...common} aside={preview} title="What do you teach?" lead="Two or three sentences are enough. You can change it later." onBack={() => back("identity")} onSkip={() => go("plan")} skipLabel="Skip" onNext={() => go("plan")} nextDisabled={!bio.trim()}>
          <Field id="mo-bio" label="Introduction" hint={`${bio.length}/${BIO_MAX}`}>
            <textarea id="mo-bio" className="ob-input ob-textarea" rows={5} maxLength={BIO_MAX} value={bio} placeholder="I help hospitality staff grow into team leads." onChange={(e) => setBio(e.target.value)} />
          </Field>
        </CarouselFrame>
      );
    case "plan":
      return (
        <CarouselFrame {...common} aside={preview} title="Pick a plan to start on" lead="You begin on Free today. If you pick a paid plan, we open its payment on your dashboard and it starts once you have paid."
          onBack={() => back("about")} onNext={finish} nextLabel={plan === "free" ? "Finish setup" : `Finish and move to ${MENTOR_PLANS[plan].label}`}>
          <ChoiceList name="Plan" value={plan} onChange={(v) => setPlan(v as MentorTier)} options={MENTOR_TIERS.map((t) => ({ value: t, label: `${MENTOR_PLANS[t].label} · ${MENTOR_PLANS[t].monthly === 0 ? "XCG 0" : `${xcg(MENTOR_PLANS[t].monthly)} a month`}`, detail: planDetail(t) }))} />
          <p className="ob-hint">Our team reviews every mentor before lessons go live.</p>
        </CarouselFrame>
      );
    default:
      return (
        <CarouselFrame {...common} media={setupArt} eyebrow="Mentor studio" title="Teach what you know to people ready to grow"
          lead="Share videos and handouts with LANSA members in Curaçao. Setup takes about a minute."
          onBack={onChangeRole} onNext={() => go("identity")} nextLabel="Set up my studio" swipeable />
      );
  }
}
