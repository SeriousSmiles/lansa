import { useEffect, useRef, useState } from "react";
import { useMentorSubscription, TIER_CONFIG, type SubscriptionTier } from "@/hooks/useMentorSubscription";
import { PaymentModal } from "@/components/certification/PaymentModal";
import { LansaIcon } from "@/components/common/LansaIcon";
import { MENTOR_TIERS, xcg } from "@/lib/pricing/pricingModel";
import { MentorPill } from "./mentorUi";

const amount = (n: number, noun: string) => (n === Infinity ? `Unlimited ${noun}s` : `${n} ${noun}${n === 1 ? "" : "s"}`);

export function MentorSubscriptionPanel({ currentTier, upgrade, onUpgradeHandled }: { currentTier: SubscriptionTier; upgrade?: string | null; onUpgradeHandled?: () => void }) {
  const { refetch } = useMentorSubscription();
  const [selected, setSelected] = useState<SubscriptionTier | null>(null);
  const [open, setOpen] = useState(false);
  const handled = useRef(false);

  const start = (tier: SubscriptionTier) => { setSelected(tier); setOpen(true); };

  // A plan picked during setup opens its payment once.
  useEffect(() => {
    if (handled.current || !upgrade) return;
    handled.current = true;
    const tier = MENTOR_TIERS.find((t) => t === upgrade);
    if (tier && TIER_CONFIG[tier].price > TIER_CONFIG[currentTier].price) start(tier);
    onUpgradeHandled?.();
  }, [upgrade, currentTier, onUpgradeHandled]);

  const picked = selected ? TIER_CONFIG[selected] : null;

  return (
    <>
      <div className="mn-plans">
        {MENTOR_TIERS.map((key) => {
          const c = TIER_CONFIG[key];
          const current = key === currentTier;
          const higher = c.price > TIER_CONFIG[currentTier].price;
          const feats: [boolean, string][] = [
            [true, amount(c.maxVideos, "video")],
            [true, `${amount(c.maxVideos, "document")} in Resources`],
            [c.externalLink, "Link to your own courses or site"],
            [c.promoted, "Featured placement"],
          ];
          return (
            <article key={key} className="mn-plan" data-current={current ? "true" : "false"} data-testid={`plan-${key}`}>
              <div className="flex items-center justify-between gap-2">
                <h3>{c.label}</h3>
                {current && <MentorPill tone="lagoon">Your plan</MentorPill>}
              </div>
              <p className="mn-price">{xcg(c.price)}<small> a month</small></p>
              <ul className="mn-feats">
                {feats.map(([on, text]) => (
                  <li key={text} className={on ? "" : "is-off"}><LansaIcon name={on ? "check" : "close"} size={16} /><span>{text}</span></li>
                ))}
              </ul>
              {higher && <button type="button" className={`mn-btn is-wide mt-auto${key === "pro" ? "" : " is-light"}`} onClick={() => start(key)}>Move to {c.label}</button>}
            </article>
          );
        })}
      </div>

      {selected && picked && (
        <PaymentModal
          open={open}
          onOpenChange={setOpen}
          paymentType="mentor_subscription"
          amountCents={picked.price * 100}
          metadata={{ tierName: picked.label, price: String(picked.price), tier: selected, maxVideos: String(picked.maxVideos === Infinity ? "Unlimited" : picked.maxVideos) }}
          onPaymentComplete={() => { refetch(); setSelected(null); }}
        />
      )}
    </>
  );
}
