
import * as React from "react";
import { lazy, Suspense } from "react";
import { LoadingSpinner } from "@/components/loading/LoadingSpinner";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AddToHomeScreenPrompt } from "@/components/mobile/AddToHomeScreenPrompt";
import { HotjarScript } from "@/components/analytics/HotjarScript";
import { CookieConsent } from "@/components/analytics/CookieConsent";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ScrollToTop } from "@/components/common/ScrollToTop";
import { EventIntentResolver } from "@/components/events/EventIntentResolver";
import { PrivateQueryReset } from "@/components/events/PrivateQueryReset";
import { AppShell } from "@/components/mobile/app/AppShell";
import NotFound from "./pages/NotFound";
const CoachLauncher = lazy(() => import("@/components/coach/CoachLauncher").then((m) => ({ default: m.CoachLauncher })));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const Help = lazy(() => import("./pages/Help"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotAllowed = lazy(() => import("./pages/NotAllowed"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const ProfileStarter = lazy(() => import("./pages/ProfileStarter"));
const Profile = lazy(() => import("./pages/Profile"));
const SharedProfile = lazy(() => import("./pages/SharedProfile"));
const ResumeEditor = lazy(() => import("./pages/ResumeEditor"));
const ResumePrint = lazy(() => import("./pages/ResumePrint"));
// Home is the destination of every seeker login. Keep it in the signed-in
// shell so a stalled secondary download can never trap members after login.
import Dashboard from "./pages/Dashboard";
const BrowseCandidates = lazy(() => import("./pages/BrowseCandidates"));
const EmployerDashboard = lazy(() => import("./pages/EmployerDashboard"));
const OrganizationSettings = lazy(() => import("./pages/OrganizationSettings"));
const Resources = lazy(() => import("./pages/Resources"));
const ResourceDetail = lazy(() => import("./pages/ResourceDetail"));
const ContentLibrary = lazy(() => import("./pages/ContentLibrary"));
const MentorDashboard = lazy(() => import("./pages/MentorDashboard"));
const Card = lazy(() => import("./pages/Card"));
const LearningJobFeed = lazy(() => import("./pages/LearningJobFeed"));
const Feed = lazy(() => import("./pages/Feed"));
const DevTools = lazy(() => import("./pages/DevTools"));
const Certification = lazy(() => import("./pages/Certification"));
const VerifyCertification = lazy(() => import("./pages/VerifyCertification"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Chat = lazy(() => import("./pages/Chat"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminOrganizations = lazy(() => import("./pages/admin/AdminOrganizations"));
const AdminUpdates = lazy(() => import("./pages/admin/AdminUpdates"));
const AdminPricing = lazy(() => import("./pages/admin/AdminPricing"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminTrends = lazy(() => import("./pages/admin/AdminTrends"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminHistorical = lazy(() => import("./pages/admin/AdminHistorical"));
const AdminDocuments = lazy(() => import("./pages/admin/AdminDocuments"));
const AdminSupport = lazy(() => import("./pages/admin/AdminSupport"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent"));
const AdminMentors = lazy(() => import("./pages/admin/AdminMentors"));
const ForBusiness = lazy(() => import("./pages/ForBusiness"));
const Pricing = lazy(() => import("./pages/Pricing"));
const WhatsNew = lazy(() => import("./pages/WhatsNew"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const EventCampaign = lazy(() => import("./pages/events/EventCampaign"));
const EventPass = lazy(() => import("./pages/events/EventPass"));
const OrganizerEvents = lazy(() => import("./pages/events/OrganizerEvents"));
const OrganizerEventDetail = lazy(() => import("./pages/events/OrganizerEventDetail"));
const EventCard = lazy(() => import("./pages/events/EventCard"));
const EventScan = lazy(() => import("./pages/events/EventScan"));
const ContactLink = lazy(() => import("./pages/events/ContactLink"));
const EventsDiscover = lazy(() => import("./pages/events/EventsDiscover"));
const Connections = lazy(() => import("./pages/Connections"));

import { UnifiedAuthProvider } from "./contexts/UnifiedAuthProvider";
import { OrganizationProvider } from "./contexts/OrganizationContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { Guard } from "./components/auth/Guard";
const AdminLayout = lazy(() => import("./components/admin/AdminLayout").then((m) => ({ default: m.AdminLayout })));
import { DefaultRoute } from "./components/auth/DefaultRoute";
import { IntroGate } from "./components/intro/IntroGate";
import { PasswordRecoveryRedirect } from "./components/auth/PasswordRecoveryRedirect";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: true,
      refetchOnReconnect: false,
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <UnifiedAuthProvider>
        <OrganizationProvider>
          <NotificationProvider>
            <TooltipProvider>
            <Toaster />
            <Sonner />
            <AddToHomeScreenPrompt />
            <HotjarScript />
            <CookieConsent />
            <BrowserRouter>
            <ScrollToTop />
            <PasswordRecoveryRedirect />
            <EventIntentResolver />
            <PrivateQueryReset />
            <AppShell>
              {/* Each screen is its own download, fetched when first opened. */}
              <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-background"><LoadingSpinner /></div>}>
              <Routes>
                {/* Public routes */}
                <Route path="/" element={<DefaultRoute />} />
                <Route path="/login" element={<IntroGate><Login /></IntroGate>} />
                <Route path="/signup" element={<IntroGate><Signup /></IntroGate>} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/auth" element={<IntroGate><Login /></IntroGate>} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/help" element={<Help />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/profile/share/:userId" element={<SharedProfile />} />
                <Route path="/not-allowed" element={<NotAllowed />} />
                <Route path="/for-business" element={<ForBusiness />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/whats-new" element={<WhatsNew />} />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                {/* Event-scoped public campaign: own shell, no dashboard/onboarding guard */}
                <Route path="/e/:slug" element={<EventCampaign />} />
                <Route path="/e/:slug/pass" element={<EventPass />} />
                <Route path="/e/:slug/card" element={<EventCard />} />
                <Route path="/e/:slug/scan" element={<EventScan />} />
                <Route path="/c/:token" element={<ContactLink />} />
                <Route path="/connections" element={<Guard auth><Connections /></Guard>} />
                <Route path="/events" element={<Guard auth><EventsDiscover /></Guard>} />
                <Route path="/organizer/events" element={<Guard auth onboarding types={['employer']}><OrganizerEvents /></Guard>} />
                <Route path="/organizer/events/:id" element={<Guard auth onboarding types={['employer']}><OrganizerEventDetail /></Guard>} />
                <Route path="/verify/:code" element={<VerifyCertification />} />
                {/* Signed print target for the Puppeteer render worker. Token = credential. */}
                <Route path="/resume/print/:token" element={<ResumePrint />} />
                
                {/* Auth-only routes (no type/onboarding check) */}
                <Route path="/onboarding" element={
                  <Guard auth><Onboarding /></Guard>
                } />
                <Route path="/profile-starter" element={
                  <Guard auth><ProfileStarter /></Guard>
                } />
                <Route path="/card" element={
                  <Guard auth><Card /></Guard>
                } />
                <Route path="/dev-tools" element={
                  <Guard auth admin><DevTools /></Guard>
                } />
                <Route path="/notifications" element={
                  <Guard auth onboarding><Notifications /></Guard>
                } />
                <Route path="/chat" element={
                  <Guard auth onboarding><Chat /></Guard>
                } />
                <Route path="/chat/:threadId" element={
                  <Guard auth onboarding><Chat /></Guard>
                } />
                
                {/* Job Seeker Routes */}
                <Route path="/dashboard" element={
                  <Guard auth onboarding types={['job_seeker']}><Dashboard /></Guard>
                } />
                <Route path="/feed" element={
                  <Guard auth onboarding types={['job_seeker']}><Feed /></Guard>
                } />
                <Route path="/feed/:postId" element={
                  <Guard auth onboarding types={['job_seeker']}><Feed /></Guard>
                } />
                <Route path="/jobs" element={
                  <Guard auth onboarding types={['job_seeker']}><LearningJobFeed /></Guard>
                } />
                {/* Legacy redirect, /jobs/legacy → /jobs */}
                <Route path="/jobs/legacy" element={<Navigate to="/jobs" replace />} />
                <Route path="/profile" element={
                  <Guard auth onboarding types={['job_seeker']}><Profile /></Guard>
                } />
                <Route path="/profile/resume-editor" element={
                  <Guard auth onboarding types={['job_seeker']}><ResumeEditor /></Guard>
                } />
                {/* Opportunity discovery folded into Jobs; old links land there */}
                <Route path="/discovery" element={<Navigate to="/jobs" replace />} />
                <Route path="/opportunity-discovery" element={<Navigate to="/jobs" replace />} />
                <Route path="/resources" element={
                  <Guard auth types={['job_seeker']}><Resources /></Guard>
                } />
                <Route path="/resources/:slug" element={
                  <Guard auth types={['job_seeker']}><ResourceDetail /></Guard>
                } />
                <Route path="/content" element={
                  <Guard auth types={['job_seeker', 'mentor']}><ContentLibrary /></Guard>
                } />
                <Route path="/certification" element={
                  <Guard auth onboarding types={['job_seeker']}><Certification /></Guard>
                } />
                <Route path="/certification/:sector" element={
                  <Guard auth onboarding types={['job_seeker']}><Certification /></Guard>
                } />
                <Route path="/certification/result/:resultId" element={
                  <Guard auth onboarding types={['job_seeker']}><Certification /></Guard>
                } />

                {/* Mentor Routes */}
                <Route path="/mentor-dashboard" element={
                  <Guard auth onboarding types={['mentor']}><MentorDashboard /></Guard>
                } />
                
                {/* Employer Routes */}
                <Route path="/employer-dashboard" element={
                  <Guard auth onboarding types={['employer']}><EmployerDashboard /></Guard>
                } />
                <Route path="/organization/settings" element={
                  <Guard auth onboarding types={['employer']}><OrganizationSettings /></Guard>
                } />
                <Route path="/browse-candidates" element={
                  <Guard auth onboarding types={['employer']}><BrowseCandidates /></Guard>
                } />

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <Guard auth admin><AdminLayout /></Guard>
                  }
                >
                  <Route index element={<AdminHome />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="organizations" element={<AdminOrganizations />} />
                  <Route path="updates" element={<AdminUpdates />} />
                  <Route path="pricing" element={<AdminPricing />} />
                  <Route path="trends" element={<AdminTrends />} />
                  <Route path="analytics" element={<AdminAnalytics />} />
                  <Route path="historical" element={<AdminHistorical />} />
                  <Route path="documents" element={<AdminDocuments />} />
                  <Route path="support" element={<AdminSupport />} />
                  <Route path="content" element={<AdminContent />} />
                  <Route path="mentors" element={<AdminMentors />} />
                  <Route path="settings" element={<AdminSettings />} />
                </Route>
                
                {/* 404, any unmatched route */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </AppShell>
            <Suspense fallback={null}><CoachLauncher /></Suspense>
            </BrowserRouter>
            </TooltipProvider>
          </NotificationProvider>
        </OrganizationProvider>
      </UnifiedAuthProvider>
    </QueryClientProvider>
  );
};

export default App;
