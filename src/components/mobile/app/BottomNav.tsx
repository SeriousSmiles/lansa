import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LansaIcon, type LansaIconName } from '@/components/common/LansaIcon';
import { useUnreadChatCount } from '@/hooks/useUnreadChatCount';
import { SEEKER_TABS, seekerMenuItemFor, seekerTabFor } from './seekerNavModel';
import { SeekerMenu } from './SeekerMenu';

/** Seeker navigation: four fixed tabs and a smart centre button. Hidden only inside an open conversation, which has its own back control. */
export function BottomNav() {
  const { pathname } = useLocation();
  const unread = useUnreadChatCount();
  const [menuOpen, setMenuOpen] = useState(false);
  if (/^\/chat\/.+/.test(pathname)) return null;
  const active = seekerTabFor(pathname);
  const here = seekerMenuItemFor(pathname);
  return (
    <>
      <nav className="seeker-theme sk-nav" aria-label="Main navigation">
        {SEEKER_TABS.map(({ id, label, icon, to }) => {
          const isActive = id === active;
          if (id === 'more') {
            return (
              <button key={id} type="button" className="sk-nav-tab sk-nav-smart" data-here={here ? '' : undefined} aria-haspopup="dialog" aria-expanded={menuOpen}
                aria-label={here ? `${here.label}, open all pages` : 'Open all pages'} onClick={() => setMenuOpen(true)}>
                <span className="sk-nav-smart-dot"><LansaIcon name={(here?.icon ?? icon) as LansaIconName} size={24} strokeWidth={2} /></span>
                <span>{here?.label ?? label}</span>
              </button>
            );
          }
          return (
            <Link key={id} to={to} className="sk-nav-tab" aria-current={isActive ? 'page' : undefined} aria-label={id === 'inbox' && unread ? `Inbox, ${unread} unread` : label}>
              <span className="sk-nav-icon">
                <LansaIcon name={icon as LansaIconName} size={24} strokeWidth={isActive ? 2.2 : 1.8} />
                {id === 'inbox' && unread > 0 && <span className="sk-nav-badge" aria-hidden>{unread > 9 ? '9+' : unread}</span>}
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <SeekerMenu open={menuOpen} onOpenChange={setMenuOpen} />
    </>
  );
}
