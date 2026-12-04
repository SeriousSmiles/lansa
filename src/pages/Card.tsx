import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { getUserAnswers } from '@/services/question';
import { CompletionCard } from '@/components/card/CompletionCard';
import { CardPageLayout } from '@/components/layouts/CardPageLayout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { createBlueprintLoader, type BlueprintResult } from '@/services/personalBlueprint';

const loadBlueprint = createBlueprintLoader({
  answers: getUserAnswers,
  profile: async (userId) => {
    const { data, error } = await supabase.from('user_profiles')
      .select('title, professional_stage, professional_goal, biggest_challenge').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return data;
  },
  generate: async (answers) => {
    const { data, error } = await supabase.functions.invoke('generate-onboarding-card', { body: { answers } });
    if (error || data?.error) throw error || new Error('Card generation unavailable');
    return data?.card;
  },
  persist: async (userId, card) => {
    // A partial update preserves the onboarding draft and every unrelated answer.
    const { data, error } = await supabase.from('user_answers')
      .update({ ai_onboarding_card: card, updated_at: new Date().toISOString() })
      .eq('user_id', userId).select('user_id').maybeSingle();
    if (error || !data) throw error || new Error('Card was not saved');
  },
});

export default function CardPage() {
  const navigate = useNavigate();
  const { user, hasCompletedOnboarding } = useUnifiedAuth();
  const userId = user?.id;
  const [result, setResult] = useState<(BlueprintResult & { userId: string }) | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setBusy(true);
    setFailure(null);
    loadBlueprint(userId).then((value) => {
      if (active) setResult({ ...value, userId });
    }).catch(() => {
      if (active) setFailure('Your profile could not be loaded. Please try again.');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [userId, attempt]);

  const current = result?.userId === userId ? result : null;
  return (
    <CardPageLayout isLoading={busy}>
      {failure ? (
        <div role="alert" className="space-y-4 text-center">
          <p>{failure}</p>
          <Button onClick={() => setAttempt(n => n + 1)}>Try again</Button>
        </div>
      ) : current && (
        <CompletionCard
          aiCard={current.card}
          identity={current.card.role}
          notice={current.source === 'profile'
            ? 'AI personalization is currently unavailable. This starter plan uses your saved profile information.'
            : !current.saved ? 'Your plan is ready, but could not be saved. You can still continue.' : undefined}
          onGoToDashboard={() => navigate(hasCompletedOnboarding ? '/dashboard' : '/onboarding')}
          actionLabel={hasCompletedOnboarding ? 'Go to Home' : 'Continue profile setup'}
        />
      )}
    </CardPageLayout>
  );
}