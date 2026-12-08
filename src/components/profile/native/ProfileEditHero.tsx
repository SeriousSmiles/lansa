import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Camera, ChevronRight, Mail, MapPin, Pencil, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CertSeals } from "@/components/common/CertSeals";
import { fetchCertPasses } from "@/services/certSealService";
import { useProfileActionListener } from "@/hooks/useProfileActionListener";
import type { ProfileDataReturn } from "@/hooks/profile/profileTypes";
import { ProfileAvatar } from "../sidebar/ProfileAvatar";
import { CertAchievements, initialsOf } from "../shared/ProfileDocument";

/** One identity line that turns into an input in place; saves through the profile's own update function. */
function HeroField({ label, value, placeholder, onSave, actionKey, required, type = "text", children }: {
  label: string; value: string; placeholder: string; onSave: (next: string) => Promise<void>; actionKey?: string; required?: boolean; type?: string; children: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = useCallback(() => { setDraft(value); setFailed(false); setEditing(true); }, [value]);
  // Deep links from the completion steps open the matching field.
  useProfileActionListener(actionKey ?? "__none", open);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = draft.trim();
    if (required && !next) return;
    if (next === value.trim()) { setEditing(false); return; }
    setSaving(true); setFailed(false);
    try { await onSave(next); setEditing(false); } catch { setFailed(true); } finally { setSaving(false); }
  };

  if (editing) {
    return (
      <form className="pe-field-form" onSubmit={submit}>
        <Input autoFocus type={type} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} aria-label={label} className="h-12 rounded-2xl text-base" onKeyDown={(e) => { if (e.key === "Escape") setEditing(false); }} />
        <div className="flex gap-2">
          <Button type="submit" size="sm" className="px-5" disabled={saving || (required && !draft.trim())}>{saving ? "Saving…" : "Save"}</Button>
          <Button type="button" size="sm" variant="ghost" className="rounded-full" onClick={() => setEditing(false)} disabled={saving}>Cancel</Button>
        </div>
        {failed && <p role="alert" className="text-sm text-destructive">That didn't save. Please try again.</p>}
      </form>
    );
  }
  return (
    <div className="pe-field">
      <div className="min-w-0 flex-1">{children}</div>
      <button type="button" className="pe-pencil" onClick={open} aria-label={`Edit ${label.toLowerCase()}`}><Pencil size={16} aria-hidden="true" /></button>
    </div>
  );
}

/** Editable twin of the public profile's top: large photo with badges, name, headline, location and contact. */
export function ProfileEditHero({ profile, userId }: { profile: ProfileDataReturn; userId?: string }) {
  const { data: passes = [] } = useQuery({ queryKey: ["public-cert-passes", userId], queryFn: () => fetchCertPasses(userId!), enabled: !!userId, staleTime: 5 * 60_000 });
  const [photoFailed, setPhotoFailed] = useState<string | null>(null);
  const name = profile.userName?.trim() || "";
  const [first, ...rest] = (name || "Your name").split(/\s+/);
  const email = profile.userEmail || profile.user?.email || "";
  const showPhoto = !!profile.profileImage && photoFailed !== profile.profileImage;

  return (
    <header className="pp-hero pe-hero" data-completion-step="profile_photo basic_info title">
      <div className="pp-photo-wrap">
        <div className="pp-photo">
          {showPhoto ? <img src={profile.profileImage} alt="Your profile photo" onError={() => setPhotoFailed(profile.profileImage)} /> : <span aria-hidden="true">{initialsOf(name) || "?"}</span>}
        </div>
        <ProfileAvatar userName={name} profileImage={profile.profileImage} onUploadProfileImage={profile.uploadProfileImage}
          trigger={(open) => <Button type="button" variant="pill-white" size="sm" className="pe-photo-btn" onClick={open}><Camera size={16} />{profile.profileImage ? "Change photo" : "Add photo"}</Button>} />
        {passes.length > 0 && <div className="pp-photo-seals"><CertSeals seals={passes.map((x) => x.sector)} size={34} /><span>LANSA certified</span></div>}
      </div>

      <div className="pp-identity">
        <p className="pp-eyebrow">{passes.length > 0 ? "LANSA certified professional" : "Your profile"}</p>
        <HeroField label="Name" value={name} placeholder="Your name" onSave={profile.updateUserName} actionKey="basic_info" required>
          <h2 className="pe-name"><span>{first}</span>{rest.length > 0 && <> <strong>{rest.join(" ")}</strong></>}</h2>
        </HeroField>
        <HeroField label="Headline" value={profile.userTitle || ""} placeholder="For example: Front desk agent" onSave={profile.updateUserTitle} actionKey="title">
          <p className="pp-title" data-empty={!profile.userTitle}>{profile.userTitle || "Add your headline"}</p>
        </HeroField>
        <HeroField label="Location" value={profile.location || ""} placeholder="For example: Willemstad, Curaçao" onSave={profile.updateLocation}>
          <p className="pp-location" data-empty={!profile.location}><MapPin size={16} aria-hidden="true" />{profile.location || "Add where you are based"}</p>
        </HeroField>

        <div className="pe-contact">
          {email && <p className="pe-contact-row"><Mail size={16} aria-hidden="true" /><span>{email}</span></p>}
          <HeroField label="Phone number" value={profile.phoneNumber || ""} placeholder="+5999 000 0000" type="tel" onSave={profile.updatePhoneNumber}>
            <p className="pe-contact-row" data-empty={!profile.phoneNumber}><Phone size={16} aria-hidden="true" /><span>{profile.phoneNumber || "Add a phone number"}</span></p>
          </HeroField>
        </div>

        {passes.length > 0
          ? <CertAchievements passes={passes} />
          : <Link to="/certification" className="pe-cert-cta"><span><strong>No certification badges yet</strong>Pass a LANSA exam to earn your first one.</span><ChevronRight size={18} aria-hidden="true" /></Link>}
      </div>
    </header>
  );
}
