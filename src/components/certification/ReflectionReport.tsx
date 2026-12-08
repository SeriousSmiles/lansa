import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { CertificateCard } from "./CertificateCard";
import { CertBadgeBurst } from "./CertBadgeBurst";
import { CategoryCard } from "./CategoryCard";
import { StrengthsFocusCard } from "./StrengthsFocusCard";
import { ReviewDrawer } from "./ReviewDrawer";
import { CertResult, Certification } from "@/types/certification";
import CertificateDownloadButton from "./CertificateDownloadButton";

interface ReflectionReportProps {
  resultId: string;
  userId: string;
}

export default function ReflectionReport({ resultId, userId }: ReflectionReportProps) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<CertResult | null>(null);
  const [certification, setCertification] = useState<Certification | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [answers, setAnswers] = useState<any[]>([]);
  const [holderName, setHolderName] = useState("");

  useEffect(() => {
    loadResult();
  }, [resultId]);

  const loadResult = async () => {
    const { data: resultData, error: rError } = await supabase
      .from('cert_results')
      .select('*')
      .eq('id', resultId)
      .eq('user_id', userId)
      .single();

    if (rError || !resultData) {
      navigate('/certification');
      return;
    }

    setResult({
      ...resultData,
      category_scores: resultData.category_scores as Record<string, number>,
      strengths: (resultData.strengths || []) as string[],
      focus_areas: (resultData.focus_areas || []) as string[],
      insights: (resultData.insights || {}) as any,
      per_question_reflections: (Array.isArray(resultData.per_question_reflections) ? resultData.per_question_reflections : []) as any[],
    } as CertResult);

    // Load certification if passed
    if (resultData.pass_fail) {
      const { data: certData } = await supabase
        .from('cert_certifications')
        .select('*')
        .eq('result_id', resultId)
        .single();

      if (certData) {
        setCertification(certData as any as Certification);
        const { data: profile } = await supabase.from('user_profiles').select('name').eq('user_id', userId).maybeSingle();
        setHolderName(((profile as any)?.name || '').trim());
      }
    }

    // Load all answers with questions for review mode
    const { data: answersData } = await supabase
      .from('cert_answers')
      .select(`
        *,
        cert_questions (
          scenario,
          choices,
          category,
          question_type
        )
      `)
      .eq('session_id', resultData.session_id)
      .order('created_at');

    if (answersData) {
      const reflections = Array.isArray(resultData.per_question_reflections) 
        ? resultData.per_question_reflections 
        : [];
      
      const enrichedAnswers = answersData.map((answer: any) => {
        const reflection: any = reflections.find(
          (r: any) => r && typeof r === 'object' && r.question_id === answer.question_id
        );
        return {
          ...answer,
          reflection: reflection?.short_mirror || 'Reflection not available',
        };
      });
      setAnswers(enrichedAnswers);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!result) return null;

  const sectorName = result.sector.charAt(0).toUpperCase() + result.sector.slice(1);
  const categoryCards = result.insights?.category_cards || [];
  const miniReport = (result.insights?.mini_report || {}) as any;

  return (
    <div className="cz min-h-screen py-6">
      <div className="max-w-4xl mx-auto">
        {/* Result moment */}
        <section className="cz-hero cz-result mb-6">
          {result.pass_fail
            ? <CertBadgeBurst sector={result.sector} size={230} label={`${sectorName} certification seal`} />
            : <div className="cz-result-ring" role="img" aria-label={`Score ${result.total_score}%`}><span>{result.total_score}%</span></div>}
          <p className="cz-eyebrow">{sectorName} Professional Certification</p>
          <h1 className="cz-display">{result.pass_fail ? <>You're <strong>certified.</strong></> : <>Not yet. <strong>Keep going.</strong></>}</h1>
          <p className="cz-lead mx-auto">
            {result.pass_fail ? "You demonstrated professional readiness. Your seal is now on your profile." : "You are closer than you think. Review your answers and try again when you are ready."}
          </p>
          {result.high_performer && <span className="cz-high">High performer</span>}
          <div className="cz-result-score"><span>Total score</span><strong>{result.total_score}%</strong></div>
        </section>

        {/* Category Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {categoryCards.map((card: any, index: number) => (
            <CategoryCard
              key={card.category || index}
              category={card.category}
              score={result.category_scores[card.category]}
              summary={card.summary}
              nextStep={card.next_step}
            />
          ))}
        </div>

        {/* Strengths & Focus Areas */}
        {(result.strengths.length > 0 || result.focus_areas.length > 0) && (
          <StrengthsFocusCard 
            strengths={result.strengths}
            focusAreas={result.focus_areas}
          />
        )}

        {/* Mini Report */}
        {miniReport.overall && (
          <section className="cz-card cz-block mb-6">
            <h3 className="cz-block-title">Professional readiness <strong>report</strong></h3>
            <div className="cz-prose">
              <p>{miniReport.overall}</p>
              {miniReport.categories && <p>{miniReport.categories}</p>}
              {miniReport.forward && <p>{miniReport.forward}</p>}
            </div>
          </section>
        )}

        {/* The certificate */}
        {result.pass_fail && certification && (
          <section className="mb-6">
            <CertificateCard
              name={holderName || "LANSA member"}
              sector={result.sector}
              level={certification.level as any}
              totalScore={result.total_score}
              categoryScores={result.category_scores}
              dateIssued={certification.date_issued}
              code={certification.verification_code}
            >
              <CertificateDownloadButton result={result} certification={certification} userId={userId} />
              <p className="cz-cert-note">Anyone can check this certificate at lansa.online/verify/{certification.verification_code}</p>
            </CertificateCard>
          </section>
        )}

        {/* Actions */}
        <div className="cz-actions">
          {answers.length > 0 && (
            <Button onClick={() => setShowReview(true)} variant="pill-white" size="lg">Review your answers</Button>
          )}
          <Button onClick={() => navigate('/certification')} variant="primary" size="lg">Back to certifications</Button>
        </div>
      </div>

      {/* Review Drawer */}
      {showReview && (
        <ReviewDrawer
          answers={answers}
          onClose={() => setShowReview(false)}
        />
      )}
    </div>
  );
}
