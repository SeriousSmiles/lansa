import { useNavigate } from 'react-router-dom';
import { useUserState } from '@/contexts/UnifiedAuthProvider';
import { Button } from '@/components/ui/button';
import { LansaIcon } from './LansaIcon';
import { adminAccessDestination } from './adminAccessModel';

/** Reuses the existing account check; never queries or grants admin access. */
export function AdminAccessButton({ className, iconOnly = false, onNavigate }: { className?: string; iconOnly?: boolean; onNavigate?: () => void }) {
  const account = useUserState();
  const navigate = useNavigate();
  const destination = adminAccessDestination(account);
  if (!destination) return null;

  return (
    <Button variant="ghost" className={className} aria-label="Open Admin" title={iconOnly ? 'Open Admin' : undefined} onClick={() => {
      onNavigate?.();
      navigate(destination);
    }}>
      <LansaIcon name="admin" size={20} className="shrink-0" />
      {!iconOnly && <span>Open Admin</span>}
    </Button>
  );
}