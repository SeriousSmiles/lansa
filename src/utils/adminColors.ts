export type UserColor = 'purple' | 'green' | 'orange' | 'red';
export type IntentStage = 'upgrade_ready' | 'downgrade_risk' | 'cancel_risk' | 'none';

/** Segment looks use the LANSA supporting palette (lagoon, blue, mango, coral) so admin stays on-brand. */
export const COLOR_CONFIG: Record<UserColor, {
  label: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  description: string;
  pattern: string;
}> = {
  purple: {
    label: 'Advocate',
    bgClass: 'bg-[hsl(var(--lansa-lagoon)/0.1)]',
    textClass: 'text-[hsl(var(--lansa-lagoon-ink))]',
    borderClass: 'border-[hsl(var(--lansa-lagoon)/0.4)]',
    description: 'Promoter, referrer, testimonial-giver',
    pattern: '⬤'
  },
  green: {
    label: 'Engaged',
    bgClass: 'bg-[hsl(215_85%_55%/0.1)]',
    textClass: 'text-[hsl(220_75%_34%)]',
    borderClass: 'border-[hsl(215_85%_55%/0.4)]',
    description: 'Active, gets value, quiet',
    pattern: '▲'
  },
  orange: {
    label: 'Underused',
    bgClass: 'bg-[hsl(var(--lansa-mango)/0.1)]',
    textClass: 'text-[hsl(var(--lansa-mango-ink))]',
    borderClass: 'border-[hsl(var(--lansa-mango)/0.4)]',
    description: '1-2 features, not full potential, at risk',
    pattern: '■'
  },
  red: {
    label: 'Drifting',
    bgClass: 'bg-[hsl(var(--lansa-coral)/0.1)]',
    textClass: 'text-[hsl(var(--lansa-coral-ink))]',
    borderClass: 'border-[hsl(var(--lansa-coral)/0.4)]',
    description: 'Barely logs in, cancellation risk',
    pattern: '◆'
  }
};

export const INTENT_CONFIG: Record<IntentStage, {
  label: string;
  color: string;
}> = {
  upgrade_ready: { label: 'Upgrade Ready', color: 'text-blue-600' },
  downgrade_risk: { label: 'Downgrade Risk', color: 'text-orange-600' },
  cancel_risk: { label: 'Cancel Risk', color: 'text-red-600' },
  none: { label: 'None', color: 'text-muted-foreground' }
};

export function getEffectiveColor(colorAdmin: UserColor | null, colorAuto: UserColor | null): UserColor | null {
  return colorAdmin || colorAuto;
}
