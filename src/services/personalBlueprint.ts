export type Blueprint = {
  identity_summary: string;
  role: string;
  aspiration: string;
  challenges: string[];
  focus_pillars: { title: string; description: string }[];
  prompt_version?: string;
};

type Answers = {
  identity?: string;
  desired_outcome?: string;
  onboarding_inputs?: Record<string, unknown> | null;
  ai_onboarding_card?: unknown;
};
export type BlueprintProfile = {
  title?: string | null;
  professional_stage?: string | null;
  professional_goal?: string | null;
  biggest_challenge?: string | null;
};
export type BlueprintResult = {
  card: Blueprint;
  source: 'ai' | 'profile';
  saved: boolean;
};
type Dependencies = {
  answers: (userId: string) => Promise<Answers | null>;
  profile: (userId: string) => Promise<BlueprintProfile | null>;
  generate: (answers: Record<string, unknown>) => Promise<unknown>;
  persist: (userId: string, card: Blueprint) => Promise<void>;
};
const text = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export function isBlueprint(value: unknown): value is Blueprint {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return !!text(v.identity_summary) && typeof v.role === 'string' && typeof v.aspiration === 'string'
    && Array.isArray(v.challenges) && v.challenges.every(c => typeof c === 'string')
    && Array.isArray(v.focus_pillars) && v.focus_pillars.length > 0
    && v.focus_pillars.every(p => p && typeof p.title === 'string' && typeof p.description === 'string');
}

export function blueprintInputs(answers: Answers | null, profile: BlueprintProfile | null) {
  const draft = answers?.onboarding_inputs || {};
  return {
    identity: text(profile?.title) || text(answers?.identity) || text(profile?.professional_stage),
    desired_outcome: text(profile?.professional_goal) || text(answers?.desired_outcome),
    aspiration_text: text(profile?.professional_goal) || text(draft.aspiration_text),
    challenges_text: text(profile?.biggest_challenge) || text(draft.challenges_text),
    expectations_text: text(draft.expectations_text),
  };
}

/** A grounded, non-AI plan. Never save it as an AI-generated card. */
export function profileBlueprint(inputs: ReturnType<typeof blueprintInputs>): Blueprint {
  return {
    identity_summary: inputs.identity,
    role: inputs.identity,
    aspiration: inputs.aspiration_text || inputs.desired_outcome,
    challenges: inputs.challenges_text ? [inputs.challenges_text] : [],
    focus_pillars: [
      { title: 'Show your strengths', description: 'Review your profile and add examples of your work.' },
      { title: 'Find your next opportunity', description: 'Explore jobs and save the roles that fit your goal.' },
      { title: 'Build connections', description: 'Connect through events and follow up in your inbox.' },
    ],
  };
}

/** Share in-flight work by owner, including React effect remounts; never replay failed inference automatically. */
export function createBlueprintLoader(deps: Dependencies) {
  const pending = new Map<string, Promise<BlueprintResult>>();
  return (userId: string): Promise<BlueprintResult> => {
    const existing = pending.get(userId);
    if (existing) return existing;
    const task = (async (): Promise<BlueprintResult> => {
      const [answers, profile] = await Promise.all([deps.answers(userId), deps.profile(userId)]);
      if (isBlueprint(answers?.ai_onboarding_card)) {
        return { card: answers.ai_onboarding_card, source: 'ai', saved: true };
      }
      const inputs = blueprintInputs(answers, profile);
      let generated: unknown;
      try {
        generated = await deps.generate(inputs);
      } catch {
        return { card: profileBlueprint(inputs), source: 'profile', saved: false };
      }
      if (!isBlueprint(generated)) {
        return { card: profileBlueprint(inputs), source: 'profile', saved: false };
      }
      try {
        await deps.persist(userId, generated);
        return { card: generated, source: 'ai', saved: true };
      } catch {
        return { card: generated, source: 'ai', saved: false };
      }
    })();
    pending.set(userId, task);
    void task.finally(() => { if (pending.get(userId) === task) pending.delete(userId); }).catch(() => {});
    return task;
  };
}