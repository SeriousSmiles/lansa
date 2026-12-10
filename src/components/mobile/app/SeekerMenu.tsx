import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { LansaIcon, type LansaIconName } from '@/components/common/LansaIcon';
import { useAuth } from '@/contexts/UnifiedAuthProvider';
import { SEEKER_MENU, seekerMenuItemFor } from './seekerNavModel';
import { openCoach } from '@/lib/coach/coachStore';
import { AdminAccessButton } from '@/components/common/AdminAccessButton';

/** The one menu for every seeker page that has no tab; opened by the centre button and from Home. */
export function SeekerMenu({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);
  const current = seekerMenuItemFor(pathname)?.id;

  const go = (route: string) => { onOpenChange(false); navigate(route); };
  const logOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError(false);
    try {
      const result = await signOut();
      if (result?.error) throw result.error;
      onOpenChange(false);
      navigate('/login', { replace: true });
    } catch {
      setLogoutError(true);
      toast.error("Couldn't log out. Please try again.");
    } finally { setSigningOut(false); }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <DrawerContent className="seeker-theme sk-drawer sk-home-menu">
        <DrawerTitle className="sk-drawer-title">Everything in LANSA</DrawerTitle>
        <DrawerDescription className="sr-only">All seeker tools and pages</DrawerDescription>
        <button type="button" className="sk-menu-coach" onClick={() => { onOpenChange(false); openCoach(); }}>
          <span><LansaIcon name="coach" size={24} /></span>
          <span><strong>Ask the LANSA coach</strong><small>Help with your profile and next step</small></span>
          <LansaIcon name="chevron" size={18} />
        </button>
        <div className="sk-menu-groups">
          {SEEKER_MENU.map((group) => (
            <section key={group.title} className="sk-menu-group" data-tone={group.tone} aria-label={group.title}>
              <h3>{group.title}</h3>
              <div className="sk-drawer-grid" style={{ ['--n' as string]: group.items.length }}>
                {group.items.map((i) => (
                  <button key={i.id} className="sk-drawer-item" aria-current={current === i.id ? 'page' : undefined} onClick={() => go(i.route)}>
                    <span><LansaIcon name={i.icon as LansaIconName} size={24} /></span>{i.label}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="sk-menu-account">
          <AdminAccessButton className="sk-menu-logout" onNavigate={() => onOpenChange(false)} />
          <Button variant="ghost" className="sk-menu-logout" onClick={logOut} disabled={signingOut}>
            <LansaIcon name="logout" size={20} />{signingOut ? 'Logging out…' : 'Log out'}
          </Button>
          {logoutError && <p role="alert" className="text-sm text-destructive px-3 pb-2">Couldn't log out. Please try again.</p>}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
