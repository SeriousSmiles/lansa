/**
 * General Organization Settings
 * Manage organization name, logo, industry, description, etc.
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useOrganization } from "@/contexts/OrganizationContext";
import { useOrgPermissions } from "@/contexts/OrganizationContext";
import { organizationService } from "@/services/organizationService";
import { toast } from "sonner";
import { Loader2, Building2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function GeneralSettings() {
  const { activeOrganization, refreshOrganization } = useOrganization();
  const { canManageOrgSettings, isOwner } = useOrgPermissions();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInput = useRef<HTMLInputElement>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!logoFile) { setLogoPreview(null); return; }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);
  const [formData, setFormData] = useState({
    name: activeOrganization?.name || "",
    industry: activeOrganization?.industry || "",
    size_range: activeOrganization?.size_range || "",
    description: activeOrganization?.description || "",
    website: activeOrganization?.website || "",
    domain: activeOrganization?.domain || "",
  });

  const handleLogoUpload = async () => {
    if (!logoFile || !activeOrganization) return;

    setIsUploadingLogo(true);
    try {
      console.log('[Logo Upload] Starting upload for org:', activeOrganization.id);
      
      // Validate file size
      if (logoFile.size > 2048 * 1024) {
        throw new Error('File size must be under 2MB');
      }

      const fileExt = logoFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `company-logos/${activeOrganization.id}/${fileName}`;

      console.log('[Logo Upload] Uploading to path:', filePath);
      
      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('user-uploads')
        .upload(filePath, logoFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error('[Logo Upload] Storage error:', uploadError);
        throw uploadError;
      }

      console.log('[Logo Upload] Upload successful:', uploadData);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('user-uploads')
        .getPublicUrl(filePath);

      console.log('[Logo Upload] Public URL:', publicUrl);

      // Update database
      console.log('[Logo Upload] Updating database...');
      const updatedOrg = await organizationService.updateOrganization(activeOrganization.id, {
        logo_url: publicUrl
      });

      console.log('[Logo Upload] Database updated:', updatedOrg);

      // Verify the update
      const verification = await organizationService.getOrganizationById(activeOrganization.id);
      console.log('[Logo Upload] Verification:', verification?.logo_url);

      if (!verification?.logo_url) {
        throw new Error('Logo URL was not saved to database');
      }

      await refreshOrganization();
      setLogoFile(null);
      toast.success("Organization logo updated successfully");
    } catch (error: any) {
      console.error('[Logo Upload] Error:', error);
      toast.error(error.message || "Failed to upload logo");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrganization || !canManageOrgSettings) return;

    setIsSubmitting(true);
    try {
      await organizationService.updateOrganization(activeOrganization.id, formData);
      await refreshOrganization();
      toast.success("Organization settings updated successfully");
    } catch (error) {
      console.error("Error updating organization:", error);
      toast.error("Failed to update organization settings");
    } finally {
      setIsSubmitting(false);
    }
  };

  const set = (key: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFormData({ ...formData, [key]: e.target.value });
  const dirty = (Object.keys(formData) as Array<keyof typeof formData>).some((k) => formData[k] !== (activeOrganization?.[k] || ""));
  const pickLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2048 * 1024) { toast.error("Choose an image under 2 MB"); return; }
    setLogoFile(file);
  };
  const shownLogo = logoPreview || activeOrganization?.logo_url;
  const fields: Array<{ key: keyof typeof formData; label: string; placeholder?: string; type?: string; required?: boolean }> = [
    { key: "name", label: "Company name", required: true },
    { key: "industry", label: "Industry", placeholder: "e.g. Hospitality, Retail" },
    { key: "size_range", label: "Company size", placeholder: "e.g. 1-10, 11-50" },
    { key: "website", label: "Website", placeholder: "https://example.com", type: "url" },
    { key: "domain", label: "Email domain", placeholder: "example.com" },
  ];

  return (
    <form onSubmit={handleSubmit} className="os-panel">
      <div className="os-logo">
        <div className="os-logo-mark">
          {shownLogo ? <img src={shownLogo} alt={`${activeOrganization?.name ?? "Company"} logo`} /> : <Building2 size={26} aria-hidden="true" />}
        </div>
        <div className="os-logo-text">
          <h2>Company logo</h2>
          <p>{logoFile ? "New logo selected. Save it to replace the current one." : "Shown on your job listings. Square image, up to 2 MB."}</p>
        </div>
        {canManageOrgSettings && (
          <div className="os-logo-actions">
            <input ref={logoInput} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={pickLogo} aria-label="Choose a logo image" tabIndex={-1} />
            {logoFile ? (
              <>
                <Button type="button" size="sm" className="px-5" onClick={handleLogoUpload} disabled={isUploadingLogo}>
                  {isUploadingLogo && <Loader2 className="h-4 w-4 animate-spin" />}Save logo
                </Button>
                <Button type="button" size="sm" variant="pill-white" className="px-5" onClick={() => setLogoFile(null)} disabled={isUploadingLogo}>Cancel</Button>
              </>
            ) : (
              <Button type="button" size="sm" variant="pill-white" className="px-5" onClick={() => logoInput.current?.click()}>
                <Upload className="h-4 w-4" />{activeOrganization?.logo_url ? "Change logo" : "Upload logo"}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="os-fields">
        {fields.map((f) => (
          <div key={f.key} className="os-field">
            <Label htmlFor={`org-${f.key}`}>{f.label}{f.required && " *"}</Label>
            <Input id={`org-${f.key}`} type={f.type} value={formData[f.key]} onChange={set(f.key)} disabled={!canManageOrgSettings} placeholder={f.placeholder} required={f.required} />
          </div>
        ))}
        <div className="os-field os-field-wide">
          <Label htmlFor="org-description">Description</Label>
          <Textarea id="org-description" value={formData.description} onChange={set("description")} disabled={!canManageOrgSettings} placeholder="Tell candidates what your company does." rows={3} />
        </div>
      </div>

      {canManageOrgSettings && (
        <div className="os-footer">
          <span role="status">{dirty ? "You have unsaved changes" : ""}</span>
          <Button type="submit" disabled={isSubmitting || !dirty}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}Save changes
          </Button>
        </div>
      )}

      {isOwner && (
        <div className="os-owner">
          <div>
            <h2>Transfer ownership</h2>
            <p>Hand this company to another admin. You become an admin.</p>
          </div>
          <Button type="button" size="sm" variant="outline" className="px-5" onClick={() => toast.info('Ownership transfer feature - Coming soon')}>Transfer</Button>
        </div>
      )}
    </form>
  );
}
