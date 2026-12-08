import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CertificateCard } from "@/components/certification/CertificateCard";
import { certSector } from "@/lib/certification/certificateModel";

interface VerifiedCertificate {
  name: string;
  sector: string;
  level: string;
  date_issued: string;
  verification_code: string;
  total_score: number;
  category_scores: Record<string, number>;
}

/** Public page behind the link and QR code printed on every certificate. Shows only what the certificate itself shows. */
export default function VerifyCertification() {
  const { code = "" } = useParams();
  const { data: cert, isLoading, isError, refetch } = useQuery({
    queryKey: ["verify-certification", code],
    enabled: !!code,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await (supabase as any).rpc("verify_certification", { p_code: code });
      if (error) throw error;
      return (data as VerifiedCertificate | null) ?? null;
    },
  });

  if (isLoading) {
    return (
      <div className="cz cz-verify grid place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Checking certificate" />
      </div>
    );
  }

  if (isError) {
    return (
      <main className="cz cz-verify">
        <section className="cz-card cz-empty-doc">
          <h1 className="cz-block-title" style={{ marginBottom: 0 }}>We could not check this certificate <strong>right now</strong></h1>
          <p className="cz-cert-note">This is a connection problem, not a verdict on the certificate. Please try again.</p>
          <button type="button" onClick={() => refetch()} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>Try again</button>
        </section>
      </main>
    );
  }

  if (!cert) {
    return (
      <main className="cz cz-verify">
        <section className="cz-card cz-empty-doc">
          <p className="cz-eyebrow" style={{ marginBottom: 0 }}>LANSA certificate check</p>
          <h1 className="cz-block-title" style={{ marginBottom: 0 }}>No certificate <strong>found</strong></h1>
          <p className="cz-cert-note">No LANSA certificate has the number <strong>{code}</strong>. Check the number on the certificate and try again.</p>
          <Link to="/" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>Go to LANSA</Link>
        </section>
      </main>
    );
  }

  const sec = certSector(cert.sector);
  return (
    <main className="cz cz-verify">
      <div className="cz-verify-in">
        <header className="cz-verify-head">
          <p className="cz-verified"><i aria-hidden="true"><Check className="h-3 w-3" strokeWidth={3.5} /></i>Verified by LANSA</p>
          <h1 className="cz-display">This certificate <strong>is real.</strong></h1>
          <p className="cz-lead">{cert.name} passed the LANSA {sec.name} Professional Certification. The details below come straight from LANSA's records.</p>
        </header>

        <CertificateCard
          name={cert.name}
          sector={cert.sector}
          level={cert.level}
          totalScore={cert.total_score}
          categoryScores={cert.category_scores}
          dateIssued={cert.date_issued}
          code={cert.verification_code}
        />

        <footer className="cz-verify-foot">
          <p className="cz-cert-note">Want a certificate of your own?</p>
          <Link to="/certification" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>Get LANSA certified</Link>
        </footer>
      </div>
    </main>
  );
}
