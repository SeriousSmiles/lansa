import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { SEOHead } from "@/components/SEOHead";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export default function ResetPasswordPage() {
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data, error }) => {
      if (active) setStatus(!error && data.user ? "ready" : "invalid");
    }).catch(() => { if (active) setStatus("invalid"); });
    return () => { active = false; };
  }, []);

  return (
    <>
      <SEOHead
        title="Set New Password | Lansa"
        description="Set a new password for your Lansa account."
        canonical="https://lansa.online/reset-password"
        noindex
      />
      <AuthLayout imageSrc="https://cdn.builder.io/api/v1/image/assets/TEMP/21db5620684d4cbbfb27b61d5dfc0736c8a7cd9c?placeholderIfAbsent=true">
        <div className="w-full text-foreground font-normal text-center max-md:max-w-full">
          <h1 className="text-5xl leading-[1.2] tracking-[-0.48px] max-md:max-w-full max-md:text-[40px]">
            Set New Password
          </h1>
          <p className="text-lg mt-6 max-md:max-w-full">
            Enter your new password below
          </p>
        </div>
        <div className="flex flex-col items-center w-full">
          {status === "checking" ? <p role="status">Checking your reset link…</p> : status === "ready" ? (
            <ResetPasswordForm />
          ) : (
            <div className="text-center text-muted-foreground">
              Invalid or expired reset link. Please request a new one.
              <Button asChild className="mt-4"><Link to="/forgot-password">Request a new reset link</Link></Button>
            </div>
          )}
        </div>
      </AuthLayout>
    </>
  );
}
