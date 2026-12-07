import { Button } from '@/components/ui/button';
import { LansaIcon } from '@/components/common/LansaIcon';
import type { SwipeDirection } from '@/services/swipeService';

interface ActionButtonBarProps {
  onAction: (direction: SwipeDirection) => void;
  disabled?: boolean;
}

export function ActionButtonBar({ onAction, disabled }: ActionButtonBarProps) {
  return <div className="cd-actions">
    <p>See potential?<span>A mutual interest opens a conversation.</span></p>
    <div className="cd-action-buttons">
      <Button variant="pill-white" onClick={() => onAction('left')} disabled={disabled}><LansaIcon name="close" size={20} />Pass</Button>
      <Button variant="pill-blue" onClick={() => onAction('nudge')} disabled={disabled}><LansaIcon name="apply" size={20} />Super interest</Button>
      <Button variant="primary" onClick={() => onAction('right')} disabled={disabled}><LansaIcon name="match" size={20} />Interested</Button>
    </div>
  </div>;
}
