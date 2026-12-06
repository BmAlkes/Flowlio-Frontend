import { HorizontalNavbar } from "@/components/admin/horizontalnavbar/horizontalnavbar";
import { AppSidebar, type NavItem } from "@/components/admin/appsidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { CSSProperties } from "react";
import { Box } from "@/components/ui/box";
import { Outlet, useNavigate, useLocation } from "react-router";
import { getNavigationItemsByRole } from "@/utils/role-based-navigation";
import { useUser } from "@/providers/user.provider";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
// import { SubscriptionGuard } from "@/components/common/subscriptionguard";
import { OnboardingProvider } from "@/components/onboarding/OnboardingProvider";
import { ScreenTip, TipsProvider } from "@/features/tips/TipsProvider";
import { TrialBanner, TrialEndedGate } from "@/components/subscription/TrialStatus";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { GlobalCommandPalette } from "@/components/common/GlobalCommandPalette";

export const DashboardLayout = () => {
  const { t } = useTranslation();
  const { data: userData, isLoading } = useUser();
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (userData?.user?.role !== "client") return;

    const currentPage = getNavigationItemsByRole("client")
      .filter(
        (item) =>
          location.pathname === item.url ||
          location.pathname.startsWith(`${item.url}/`),
      )
      .sort((a, b) => b.url.length - a.url.length)[0];

    document.title = `${t(`appSidebar.${currentPage?.title ?? "dashboard"}`)} - Flowlio`;
  }, [userData?.user?.role, location.pathname, t]);

  useEffect(() => {
    // Don't redirect while still loading user data
    if (isLoading) return;

    if (userData?.user) {
      const user = userData.user;

      // Redirect super admins and sub admins to super admin interface
      if (
        user.isSuperAdmin === true ||
        user.subadminId ||
        user.role === "subadmin"
      ) {
        navigate("/superadmin", { replace: true });
        return;
      }

      // Redirect viewers to viewer interface
      if (user.role === "viewer") {
        navigate("/viewer", { replace: true });
        return;
      }

      // Clients: same layout as users/viewers; only redirect to /clients if they hit /dashboard
      if (user.role === "client") {
        setNavItems(getNavigationItemsByRole("client"));
        if (location.pathname.startsWith("/dashboard")) {
          navigate("/clients", { replace: true });
        }
        return;
      }

      // For all other users (operators, regular users, org owners), stay in dashboard
      const userRole = user.role || "user";
      const roleBasedNavItems = getNavigationItemsByRole(
        userRole,
        user.isOrganizationOwner,
        user.isOrganizationManager,
      );
      setNavItems(roleBasedNavItems);
    }
  }, [userData, isLoading, navigate, location.pathname]);

  return (
    // <SubscriptionGuard>
    <Box className="bg-gradient-to-br from-blue-50/60 via-background to-indigo-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/30 min-h-screen">
      <SidebarProvider
        style={
          {
            "--sidebar-width": "14.6rem",
            "--sidebar-width-icon": "4rem",
          } as CSSProperties
        }
      >
        <AppSidebar navItems={navItems} />
        <SidebarInset className="bg-transparent overflow-auto">
          <TipsProvider>
          <HorizontalNavbar />
          <TrialBanner />
          <Box className="px-4 pb-8 pt-5">
            <ErrorBoundary section="this page" resetKey={location.pathname}>
              <ScreenTip />
              <Outlet />
            </ErrorBoundary>
          </Box>
          </TipsProvider>
        </SidebarInset>
      </SidebarProvider>
      <OnboardingProvider />
      <TrialEndedGate />
      <GlobalCommandPalette />
    </Box>
    // </SubscriptionGuard>
  );
};
