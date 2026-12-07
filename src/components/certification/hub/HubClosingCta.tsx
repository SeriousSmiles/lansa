import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface HubClosingCtaProps {
  onStart: () => void;
  src?: string;
}

export function HubClosingCta({ onStart, src }: HubClosingCtaProps) {
  return (
    <section className="cz-closing">
      <div className="cz-closing-text">
        <p className="cz-eyebrow">Your move</p>
        <h2 className="cz-h2">Your shortlist starts with <strong>one exam.</strong></h2>
        <p>Forty questions stand between your profile and the businesses hiring in Curaçao right now. Pick a sector and start.</p>
        <Button size="lg" variant="pill-white" onClick={onStart} className="group mt-6">
          Start your certification <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </div>
      {src && <div className="cz-closing-img" style={{ backgroundImage: `url(${src})` }} aria-hidden="true" />}
    </section>
  );
}
