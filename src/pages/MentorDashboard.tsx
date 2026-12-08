import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MentorVideoList } from "@/components/mentor/MentorVideoList";
import { MentorDocumentList } from "@/components/mentor/MentorDocumentList";
import { MentorProfileForm } from "@/components/mentor/MentorProfileForm";
import { MentorSubscriptionPanel } from "@/components/mentor/MentorSubscriptionPanel";
import { MentorApprovalBanner } from "@/components/mentor/MentorApprovalBanner";
import { MentorOverviewSection } from "@/components/mentor/MentorOverviewSection";
import { useMentorProfile } from "@/hooks/useMentorProfile";
import { useMentorSubscription } from "@/hooks/useMentorSubscription";
import { TierBadge } from "@/components/mentor/TierBadge";
import { LayoutDashboard, Video, User, CreditCard, FileText } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { SEOHead } from "@/components/SEOHead";
import { LansaLoader } from "@/components/shared/LansaLoader";

export default function MentorDashboard() {
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading } = useMentorProfile();
  const { data: subscription, isLoading: subLoading } = useMentorSubscription();
  const isMobile = useIsMobile();
  const [showLoader, setShowLoader] = useState(true);

  const userName = profile?.display_name || user?.email?.split("@")[0] || "Mentor";
  const tier = subscription?.tier || "free";
  const isApproved = profile?.approval_status === "approved";

  return (
    <>
      {showLoader && <LansaLoader duration={5000} onComplete={() => setShowLoader(false)} />}

      <SEOHead
        title="Mentor Dashboard | Lansa"
        description="Manage your mentor profile, videos, and subscription on Lansa."
      />

      <DashboardLayout userName={userName} email={user?.email || ""}>
        <div className="p-4 md:p-6 space-y-6">
          {/* Approval Banner */}
          <MentorApprovalBanner profile={profile} />

          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-2xl font-bold">Mentor Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                Welcome back, {userName}
              </p>
            </div>
            <TierBadge tier={tier} />
          </div>

          {/* Tabs */}
          <Tabs defaultValue="overview">
            <TabsList className={isMobile ? "w-full grid grid-cols-5" : ""}>
              <TabsTrigger value="overview" className="gap-1.5">
                <LayoutDashboard className="h-3.5 w-3.5" />
                {!isMobile && "Overview"}
              </TabsTrigger>
              <TabsTrigger value="videos" className="gap-1.5">
                <Video className="h-3.5 w-3.5" />
                {!isMobile && "My Videos"}
              </TabsTrigger>
              <TabsTrigger value="documents" className="gap-1.5" aria-label="My Documents">
                <FileText className="h-3.5 w-3.5" />
                {!isMobile && "My Documents"}
              </TabsTrigger>
              <TabsTrigger value="profile" className="gap-1.5">
                <User className="h-3.5 w-3.5" />
                {!isMobile && "Profile"}
              </TabsTrigger>
              <TabsTrigger value="subscription" className="gap-1.5">
                <CreditCard className="h-3.5 w-3.5" />
                {!isMobile && "Plan"}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4">
              <MentorOverviewSection />
            </TabsContent>
            <TabsContent value="videos" className="mt-4">
              <MentorVideoList />
            </TabsContent>
            <TabsContent value="documents" className="mt-4">
              <MentorDocumentList />
            </TabsContent>
            <TabsContent value="profile" className="mt-4">
              <MentorProfileForm />
            </TabsContent>
            <TabsContent value="subscription" className="mt-4">
              <MentorSubscriptionPanel />
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </>
  );
}
