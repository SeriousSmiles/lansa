import { Button } from '@/components/ui/button';
import type { Blueprint } from '@/services/personalBlueprint';

interface CompletionCardProps {
  onGoToDashboard: () => void;
  identity?: string;
  aiCard: Blueprint;
  notice?: string;
  actionLabel: string;
}

export function CompletionCard({ onGoToDashboard, identity, aiCard, notice, actionLabel }: CompletionCardProps) {
  return (
    <section className="w-full min-w-0 space-y-6 rounded-lg border border-border bg-card p-5 sm:p-8 text-card-foreground">
      <div className="space-y-2">
        <h2 className="text-2xl font-semibold">Your career plan</h2>
        <p className="text-muted-foreground">A starting point for your next opportunity.</p>
      </div>
      {notice && <p role="status" className="rounded-lg bg-secondary/10 p-4 text-sm text-foreground">{notice}</p>}
      {(identity || aiCard.identity_summary) && (
        <div className="space-y-2 break-words">
          <p className="text-sm text-muted-foreground">Where you are now</p>
          {identity && <h3 className="text-xl font-semibold">{identity}</h3>}
          {aiCard.identity_summary !== identity && <p>{aiCard.identity_summary}</p>}
        </div>
      )}
      {aiCard.aspiration && (
        <div className="space-y-2 break-words">
          <h3 className="font-semibold">Your goal</h3>
          <p>{aiCard.aspiration}</p>
        </div>
      )}
      {aiCard.challenges.length > 0 && (
        <div className="space-y-2 break-words">
          <h3 className="font-semibold">What you want to overcome</h3>
          <ul className="list-disc space-y-2 pl-5">{aiCard.challenges.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>
      )}
      <div className="space-y-3">
        <h3 className="font-semibold">Next steps</h3>
        <ol className="divide-y divide-border">
          {aiCard.focus_pillars.map((p, i) => (
            <li key={i} className="flex gap-3 py-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{i + 1}</span>
              <div className="min-w-0 break-words"><h4 className="font-semibold">{p.title}</h4><p className="mt-1 text-sm text-muted-foreground">{p.description}</p></div>
            </li>
          ))}
        </ol>
      </div>
      <Button onClick={onGoToDashboard} className="w-full">{actionLabel}</Button>
    </section>
  );
}