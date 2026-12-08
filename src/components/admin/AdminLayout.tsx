import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BarChart3, BookOpen, Building2, GraduationCap, History, Home, LifeBuoy, LogOut, Megaphone, Menu, Settings,
  TrendingUp, Users, Video, Wallet, type LucideIcon,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ShareLansaMenu } from '@/components/ShareLansaMenu';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthProvider';
import { ADMIN_NAV, adminPageFor, backToAppPath, type AdminIcon } from '@/lib/admin/adminModel';

const ICONS: Record<AdminIcon, LucideIcon> = {
  home: Home, analytics: BarChart3, trends: TrendingUp, history: History, members: Users, companies: Building2, mentors: GraduationCap,
  updates: Megaphone, videos: Video, payments: Wallet, support: LifeBuoy, handbook: BookOpen, settings: Settings,
};

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="ad-nav" aria-label="Admin">
      {ADMIN_NAV.map((group) => (
        <div key={group.label}>
          <p className="ad-nav-label">{group.label}</p>
          {group.items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <NavLink key={item.path} to={item.path} end={item.path === '/admin'} className="ad-link" onClick={onNavigate}>
                <Icon aria-hidden="true" />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, userType, signOut } = useUnifiedAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const page = adminPageFor(pathname);
  const appPath = backToAppPath(userType);

  const logOut = async () => {
    await signOut();
    navigate('/');
  };

  const account = (
    <div className="ad-side-foot">
      <p><strong>Admin</strong><span>{user?.email}</span></p>
      <button type="button" className="ad-icon-btn" onClick={logOut} aria-label="Log out" title="Log out"><LogOut /></button>
    </div>
  );

  return (
    <div className="admin-theme ad-shell">
      <aside className="ad-side">
        <div className="ad-brand">LANSA <small>Admin</small></div>
        <Link to={appPath} className="ad-back"><ArrowLeft className="h-4 w-4" aria-hidden="true" /><span>Back to app</span></Link>
        <AdminNav />
        {account}
      </aside>

      <div className="ad-main">
        <header className="ad-top">
          <button type="button" className="ad-icon-btn ad-menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open admin menu"><Menu /></button>
          <div className="ad-top-title">
            <h1>{page.title}</h1>
            <p>{page.description}</p>
          </div>
          <Link to={appPath} className="ad-back" aria-label="Back to app"><ArrowLeft className="h-4 w-4" aria-hidden="true" /><span>Back to app</span></Link>
        </header>
        <main className="ad-content"><Outlet /></main>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="admin-theme w-[300px] max-w-[86vw] p-0">
          <div className="ad-sheet-nav">
            <SheetHeader className="px-5 pt-5 pb-1 text-left">
              <SheetTitle className="ad-brand !p-0">LANSA <small>Admin</small></SheetTitle>
              <SheetDescription className="sr-only">Admin pages</SheetDescription>
            </SheetHeader>
            <AdminNav onNavigate={() => setMenuOpen(false)} />
            {account}
          </div>
        </SheetContent>
      </Sheet>

      <div className="fixed bottom-5 right-4 z-30 lg:right-6">
        <ShareLansaMenu className="shadow-lg rounded-full px-4 py-2.5 bg-card border-border/50 hover:bg-accent font-urbanist text-sm" />
      </div>
    </div>
  );
}
