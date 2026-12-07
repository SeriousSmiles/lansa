
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUserState } from "@/contexts/UserStateProvider";
import { gsap } from "gsap";
import { TopNavbar } from "./TopNavbar";
import { EmployerRail } from "./employer/EmployerRail";
import { EmployerTopBar } from "./employer/EmployerTopBar";

import { IconHome, IconBook, IconVideo, IconUser, IconBriefcase, IconMessage } from "@tabler/icons-react";
import { AnnouncementBanner } from "@/components/common/AnnouncementBanner";
interface DashboardLayoutProps {
  children: React.ReactNode;
  userName: string;
  email: string;
  themeColor?: string;
  /** When true, the global TopNavbar is hidden. Used by the portal-v2 dashboard
   *  which provides its own left-rail navigation. The announcement banner is
   *  also hidden in that mode. */
  hideTopNav?: boolean;
  /** When true, the inner content gets no max-width / padding wrapper so the
   *  page can render edge-to-edge (used by portal v2). */
  fullBleed?: boolean;
}

export function DashboardLayout({ children, userName, email, themeColor, hideTopNav, fullBleed }: DashboardLayoutProps) {
  const { signOut } = useAuth();
  const { userType } = useUserState();
  const mainContentRef = useRef<HTMLDivElement>(null);
  const [isContentVisible, setIsContentVisible] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);

  const handleLogout = async () => {
    await signOut();
  };

  const menuItems = userType === 'employer'
    ? [
        {
          title: "Dashboard",
          url: "/employer-dashboard",
          icon: IconHome,
        },
        {
          title: "Browse Candidates",
          url: "/browse-candidates",
          icon: IconUser,
        },
        {
          title: "Messages",
          url: "/chat",
          icon: IconMessage,
        },
      ]
    : userType === 'mentor'
    ? [
        {
          title: "Dashboard",
          url: "/mentor-dashboard",
          icon: IconHome,
        },
        {
          title: "Content Library",
          url: "/content",
          icon: IconVideo,
        },
      ]
    : [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: IconHome,
        },
        {
          title: "Jobs",
          url: "/jobs",
          icon: IconBriefcase,
        },
        {
          title: "Messages",
          url: "/chat",
          icon: IconMessage,
        },
        {
          title: "Resources",
          url: "/resources",
          icon: IconBook,
        },
        {
          title: "Content Library", 
          url: "/content",
          icon: IconVideo,
        },
      ];
  
  // Scroll direction detection for hide-on-scroll nav
  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      setNavHidden(currentY > lastScrollY.current && currentY > 80);
      lastScrollY.current = currentY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Animation for content loading
  useEffect(() => {
    if (mainContentRef.current) {
      // Set initial state
      gsap.set(mainContentRef.current, { opacity: 0, y: 20 });
      
      // Animate in
      gsap.to(mainContentRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.5,
        ease: "power2.out",
        onComplete: () => setIsContentVisible(true)
      });
    }
  }, []);

  const isEmployer = userType === 'employer';
  const body = (
    <>
      {!hideTopNav && (
        <div className={`sticky top-0 z-40 transition-transform duration-300 ${isEmployer ? 'md:hidden ' : ''}${navHidden ? '-translate-y-full' : 'translate-y-0'}`}>
          <AnnouncementBanner />
          <TopNavbar 
            items={menuItems}
            userName={userName}
            email={email}
            onLogout={handleLogout}
            themeColor={themeColor}
          />
        </div>
      )}
      {isEmployer && !hideTopNav && <EmployerTopBar />}
      <main className="flex-1">
        {fullBleed ? (
          <div ref={mainContentRef} className="w-full">
            {children}
          </div>
        ) : (
          <div ref={mainContentRef} className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 pt-2 md:pt-3">
            {children}
          </div>
        )}
      </main>
    </>
  );

  // Employers get one left menu from tablet width up; phones keep the top bar.
  if (isEmployer && !hideTopNav) {
    return (
      <div className="flex min-h-screen w-full bg-background overflow-x-clip">
        <EmployerRail />
        <div className="flex min-w-0 flex-1 flex-col">{body}</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-background flex-col overflow-x-clip">
      {body}
    </div>
  );
}
