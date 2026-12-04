import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { LansaIcon, type LansaIconName } from '@/components/common/LansaIcon';
import { productUpdatesService, type ProductUpdate } from '@/services/productUpdatesService';
import { useNotifications } from '@/contexts/NotificationContext';
import { toast } from 'sonner';

const categories: Record<ProductUpdate['category'], { icon: LansaIconName; label: string; tone: string }> = {
  feature: { icon: 'grid', label: 'New feature', tone: 'lagoon' },
  improvement: { icon: 'refresh', label: 'Improvement', tone: 'lagoon' },
  bugfix: { icon: 'check', label: 'Fix', tone: 'mango' },
  announcement: { icon: 'bell', label: 'Announcement', tone: 'coral' },
};

export function ProductUpdateItem({ update }: { update: ProductUpdate }) {
  const { refreshCounts } = useNotifications();
  const [busy, setBusy] = useState(false);
  const config = categories[update.category] || categories.announcement;
  const handleClick = async () => {
    setBusy(true);
    // Open synchronously to preserve the browser's user-gesture permission.
    if (update.link_url) window.open(update.link_url, '_blank', 'noopener,noreferrer');
    try { await productUpdatesService.markUpdateAsSeen(update.id); await refreshCounts(); }
    catch { toast.error('Could not mark this update as seen. Please try again.'); }
    finally { setBusy(false); }
  };
  return <div className={`nt-row nt-tone-${config.tone}`}>
    <Button variant="ghost" className="nt-row-main" onClick={handleClick} disabled={busy}>
      <span className="nt-update-icon"><LansaIcon name={config.icon} size={23} /></span>
      <span className="nt-row-copy">
        <span className="nt-update-category">{config.label}{update.version && ` · v${update.version}`}</span>
        <span className="nt-row-title">{update.title}</span>
        <span className="nt-row-message">{update.description}</span>
        {update.image_url && <img src={update.image_url} alt="" loading="lazy" className="nt-update-image" />}
        <span className="nt-row-time">{formatDistanceToNow(new Date(update.published_at), { addSuffix: true })}{update.link_url && <LansaIcon name="chevron" size={14} />}</span>
      </span>
    </Button>
  </div>;
}
