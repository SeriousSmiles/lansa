import { useEffect, useState } from "react";
import { useUpdateMentorProfile, type MentorProfile } from "@/hooks/useMentorProfile";
import type { MentorTier } from "@/lib/pricing/pricingModel";
import { BIO_MAX, DISPLAY_NAME_MAX, MENTOR_TYPES, externalLinkProblem, mentorTypeLabel, plainBio, planAllowsLink, validateMentorName, type MentorTab, type MentorType } from "@/lib/mentor/mentorModel";
import { MentorAvatar, MentorField, MentorNote, MentorPanel } from "./mentorUi";

export function MentorProfileForm({ profile, tier, onTab }: { profile: MentorProfile; tier: MentorTier; onTab: (t: MentorTab) => void }) {
  const update = useUpdateMentorProfile();
  const [name, setName] = useState(profile.display_name);
  const [bio, setBio] = useState(plainBio(profile.bio));
  const [type, setType] = useState<MentorType>(profile.mentor_type);
  const [link, setLink] = useState(profile.external_url || "");
  const [errors, setErrors] = useState<{ name?: string | null; link?: string | null }>({});
  const linkOpen = planAllowsLink(tier);

  useEffect(() => {
    setName(profile.display_name); setBio(plainBio(profile.bio)); setType(profile.mentor_type); setLink(profile.external_url || "");
  }, [profile.id, profile.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { name: validateMentorName(name), link: linkOpen ? externalLinkProblem(link) : null };
    setErrors(next);
    if (next.name || next.link) return;
    update.mutate({
      userId: profile.user_id,
      display_name: name.trim(),
      bio: bio.trim() || null,
      mentor_type: type,
      ...(linkOpen ? { external_url: link.trim() || null } : {}),
    });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <MentorPanel title="About you" description="Shown next to your lessons.">
        <form onSubmit={submit} className="mn-form" noValidate>
          <MentorField id="mp-name" label="Display name" error={errors.name} hint="The name members see">
            <input id="mp-name" className="mn-input" value={name} maxLength={DISPLAY_NAME_MAX} aria-invalid={!!errors.name} aria-describedby={errors.name ? "mp-name-err" : undefined} onChange={(e) => setName(e.target.value)} />
          </MentorField>
          <div className="mn-field">
            <span className="mn-label" id="mp-type">I am a</span>
            <div className="mn-seg" role="radiogroup" aria-labelledby="mp-type">
              {MENTOR_TYPES.map((t) => (
                <button key={t.value} type="button" role="radio" aria-checked={type === t.value} onClick={() => setType(t.value)}>{t.label}</button>
              ))}
            </div>
          </div>
          <MentorField id="mp-bio" label="Introduction" hint={`${bio.length}/${BIO_MAX}`}>
            <textarea id="mp-bio" className="mn-input" rows={5} maxLength={BIO_MAX} value={bio} placeholder="What you teach, and who it helps." onChange={(e) => setBio(e.target.value)} />
          </MentorField>
          <MentorField id="mp-link" label="Link to your own courses or site" error={errors.link} hint={linkOpen ? "Shown with your lessons" : "Comes with the Starter and Pro plans"}>
            <input id="mp-link" className="mn-input" type="url" inputMode="url" value={link} disabled={!linkOpen} placeholder="https://your-courses.com" aria-invalid={!!errors.link} aria-describedby={errors.link ? "mp-link-err" : undefined} onChange={(e) => setLink(e.target.value)} />
          </MentorField>
          {!linkOpen && <MentorNote tone="lagoon" icon="link" action={<button type="button" className="mn-btn is-light" onClick={() => onTab("plan")}>See plans</button>}>Add your own link by moving to Starter or Pro.</MentorNote>}
          <div><button type="submit" className="mn-btn" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save profile"}</button></div>
        </form>
      </MentorPanel>

      <MentorPanel title="How members see you">
        <div className="flex items-start gap-3">
          <MentorAvatar name={name} image={profile.profile_image} large />
          <div className="min-w-0">
            <p className="text-lg font-extrabold" style={{ fontFamily: "Urbanist, sans-serif", overflowWrap: "anywhere" }}>{name.trim() || "Your name"}</p>
            <p className="text-sm text-muted-foreground">{mentorTypeLabel(type)}</p>
          </div>
        </div>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed" style={{ overflowWrap: "anywhere" }}>{bio.trim() || "Your introduction will show here."}</p>
        {linkOpen && link.trim() && !externalLinkProblem(link) && <p className="mt-3 truncate text-sm font-semibold text-primary">{link.trim()}</p>}
      </MentorPanel>
    </div>
  );
}
