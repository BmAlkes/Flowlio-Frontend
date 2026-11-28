import { HorizontalNavbar } from "@/components/admin/horizontalnavbar/horizontalnavbar";
import { AppSidebar, type NavItem } from "@/components/admin/appsidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { CSSProperties } from "react";
import { Box } from "@/components/ui/box";
import { Outlet, useLocation } from "react-router";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import {
  BadgeCent,
  Building,
  MessageCircleQuestion,
  Settings,
  SquareKanban,
  User,
  Users,
  FlaskConical,
  Bell,
  Mail,
  Bot,
  Zap,
  Newspaper,
  Activity,
} from "lucide-react";
import { useUser } from "@/providers/user.provider";

export const navItems: NavItem[] = [
  {
    title: "dashboard",
    url: "/superadmin",
    icon: <SquareKanban />,
  },
  {
    title: "companies",
    url: "/superadmin/companies",
    icon: <Building />,
  },
  {
    title: "subAdmin",
    url: "/superadmin/sub-admin",
    icon: <User />,
  },
  {
    title: "users",
    url: "/superadmin/users",
    icon: <Users />,
  },
  {
    title: "subscriptions",
    url: "/superadmin/subscriptions",
    icon: <BadgeCent />,
  },
  {
    title: "newsletter",
    url: "/superadmin/newsletter",
    icon: <Mail />,
  },
  {
    title: "blog",
    url: "/superadmin/blog",
    icon: <Newspaper />,
  },
  {
    title: "demoAccounts",
    url: "/superadmin/demo-accounts",
    icon: <FlaskConical />,
  },
  {
    title: "aiMonitoring",
    url: "/superadmin/ai-monitoring",
    icon: <Bot />,
  },
  {
    title: "automations",
    url: "/superadmin/automations",
    icon: <Zap />,
  },
  {
    title: "supportTickets",
    url: "/superadmin/support-tickets",
    icon: <MessageCircleQuestion />,
  },
  {
    title: "notifications",
    url: "/superadmin/notifications",
    icon: <Bell />,
  },
  {
    title: "settings",
    url: "/superadmin/settings",
    icon: <Settings />,
  },
  {
    title: "operationalHistory",
    url: "/superadmin/operations",
    icon: <Activity />,
  },
];

export const SuperAdminLayout = () => {
  const { data: userData } = useUser();
  const location = useLocation();

  // Filter navigation items based on user role
  const filteredNavItems = navItems.filter((item) => {
    if (item.url === "/superadmin/operations") {
      return userData?.user.role === "superadmin";
    }
    if (userData?.user.subadminId) {
      const restrictedSections = [
        "/superadmin",
        "/superadmin/companies",
        "/superadmin/subscriptions",
        "/superadmin/blog",
        "/superadmin/support-tickets",
        "/superadmin/notifications",
        "/superadmin/settings",
      ];

      return restrictedSections.includes(item.url);
    }
    return true;
  });

  document.title = "Super Admin - Flowlio";

  return (
    <Box className="bg-background min-h-screen">
      <SidebarProvider
        style={
          {
            "--sidebar-width": "14.6rem",
            "--sidebar-width-icon": "4rem",
          } as CSSProperties
        }
      >
        <AppSidebar navItems={filteredNavItems} />
        <SidebarInset className="bg-transparent overflow-auto">
          <HorizontalNavbar />
          <Box className="px-4 pb-8 pt-5">
            <ErrorBoundary section="this page" resetKey={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </Box>
        </SidebarInset>
      </SidebarProvider>
    </Box>
  );
};
