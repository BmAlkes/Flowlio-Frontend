import { lazy, useEffect, useRef } from "react";
import { hasConsent } from "@/utils/cookieConsent";
import { CookieConsentBanner } from "@/components/common/CookieConsentBanner";
import { Navigate, Route, Routes, useLocation } from "react-router";
import { ThemeProvider } from "./components/theme-provider";
import { useTheme } from "next-themes";
import { LazyWrapper } from "./components/common/LazyWrapper";
import {
  ProtectedRoute,
  SuperAdminRoute,
  SubAdminRoute,
  ViewerRoute,
  ClientRoute,
  AdminManagerOrOrgOwnerRoute,
  OrgOwnerOnlyRoute,
} from "./components/common/ProtectedRoute";
import {
  useSessionPersistence,
  useSessionRestoration,
} from "./hooks/useSessionPersistence";
import ViewerSettingsPage from "./pages/viewersettings.page";

// Lazy load all page components
const PasswordresetsucessPage = lazy(
  () => import("./pages/passwordresetsuccess.page"),
);
const AuthenticationLayout = lazy(() =>
  import("./layouts/authentication.layout").then((module) => ({
    default: module.AuthenticationLayout,
  })),
);
const TaskManagementPage = lazy(() =>
  import("./pages/taskmanagement.page").then((module) => ({
    default: module.TaskManagementPage,
  })),
);
const DashboardLayout = lazy(() =>
  import("./layouts/dashboard.layout").then((module) => ({
    default: module.DashboardLayout,
  })),
);

const ResetpasswordPage = lazy(() => import("./pages/resetpassword.page"));
const PortalInvitationPage = lazy(() => import("./pages/portal-invitation.page"));
const VerifyEmailPage = lazy(() => import("./pages/verifyemail.page"));
const VerifyCodePage = lazy(() => import("./pages/verifycode.page"));
const UnsubscribePage = lazy(() => import("./pages/unsubscribe.page"));
const PaymentLinkPublicPage = lazy(
  () => import("./pages/paymentlinkpublic.page"),
);
const AiAssistPage = lazy(() =>
  import("./pages/aiassist.page").then((module) => ({
    default: module.AiAssistPage,
  })),
);
const SettingsPage = lazy(() => import("./pages/settings.page"));
const OperationsPage = lazy(() => import("./pages/operations.page"));
const ProjectProfitabilityPage = lazy(() => import("./pages/project-profitability.page"));
const WorkflowsPage = lazy(() => import("./pages/workflows.page"));
const TaskAutomationsPage = lazy(() => import("./pages/task-automations.page"));
const WhiteboardsPage = lazy(() => import("./pages/whiteboards.page"));
const DashboardsPage = lazy(() => import("./pages/dashboards.page"));
const DashboardBoardPage = lazy(() => import("./pages/dashboard-board.page"));
const ProjectPlannerPage = lazy(() => import("./pages/project-planner.page"));
const ProofsPage = lazy(() => import("./pages/proofs.page"));
const BriefingsPage = lazy(() => import("./pages/briefings.page"));
const BriefingPage = lazy(() => import("./pages/briefing.page"));
const PublicBriefingPage = lazy(() => import("./pages/public-briefing.page"));
const ProjectDocsPage = lazy(() => import("./pages/project-docs.page"));
const ClientReportsPage = lazy(() => import("./pages/client-reports.page"));
const ClientApprovalsPage = lazy(() => import("./pages/client-approvals.page"));
const WhiteboardPage = lazy(() => import("./pages/whiteboard.page"));
const AttentionPage = lazy(() => import("./pages/attention.page"));
const AuditPage = lazy(() => import("./pages/audit.page"));
const ClientPendingPage = lazy(() => import("./pages/client-pending.page"));
const ScopeChangesPage = lazy(() => import("./pages/scope-changes.page"));
const RetainersPage = lazy(() => import("./pages/retainers.page"));
const CapacityScenariosPage = lazy(() => import("./pages/capacity-scenarios.page"));
const TeamCapacityPage = lazy(() => import("./pages/team-capacity.page"));
const AutomationsPage = lazy(() => import("./pages/automations.page"));
const IntegrationsPage = lazy(() => import("./pages/integrations.page"));
const DashboardPage = lazy(() => import("./pages/dashboard.page"));
const InboxPage = lazy(() => import("./pages/inbox.page"));
const TimeTrackingPage = lazy(() => import("./pages/timetracking.page"));
const NotFound = lazy(() =>
  import("./pages/notfound.page").then((module) => ({
    default: module.NotFound,
  })),
);
const ForbiddenPage = lazy(() =>
  import("./pages/forbidden.page").then((module) => ({
    default: module.ForbiddenPage,
  })),
);
const SigninPage = lazy(() => import("./pages/signin.page"));
const SignInOTPPage = lazy(() =>
  import("./pages/SignInOTP.page").then((module) => ({
    default: module.SignInOTPPage,
  })),
);
const CheckoutPage = lazy(() => import("./pages/checkout.page"));
const SignupPage = lazy(() => import("./pages/signup.page"));
const UserLayout = lazy(() =>
  import("./layouts/user.layout").then((module) => ({
    default: module.UserLayout,
  })),
);
const HomePage = lazy(() => import("./pages/home.page"));
const AgencyLandingPage = lazy(() => import("./pages/agency-landing.page"));
const WhatIsFlowlioPage = lazy(() => import("./pages/whatisflowlio.page"));
const HowItWorksPage = lazy(() => import("./pages/howitworks.page"));
const BlogPage = lazy(() => import("./pages/blog.page"));
const BlogPostPage = lazy(() => import("./pages/blogpost.page"));
const WhatIsFlowlioENPage = lazy(() => import("./pages/whatisflowlio-en.page"));
const WhatIsFlowlioPTPage = lazy(() => import("./pages/whatisflowlio-pt.page"));
const WhatIsFlowlioHEPage = lazy(() => import("./pages/whatisflowlio-he.page"));
const WorkFlowPage = lazy(() =>
  import("./pages/workflow.page").then((module) => ({
    default: module.WorkFlowPage,
  })),
);
const InsightsPage = lazy(() =>
  import("./pages/insights.page").then((module) => ({
    default: module.InsightsPage,
  })),
);
const PricingPage = lazy(() =>
  import("./pages/pricing.page").then((module) => ({
    default: module.PricingPage,
  })),
);
const ProjectsPage = lazy(() => import("./pages/projects.page"));
const CreateProjectPage = lazy(() => import("./pages/createproject.page"));
const ProjectViewPage = lazy(() =>
  import("./pages/projectview.page").then((module) => ({
    default: module.ProjectViewPage,
  })),
);
const CreateTaskPage = lazy(() => import("./pages/createtask.page"));
const AddUserMembersPage = lazy(() => import("./pages/addusermemebers.page"));
const UserManagementPage = lazy(() => import("./pages/usermanagement.page"));
const CalenderPage = lazy(() => import("./pages/calender.page"));
const PaymentLinksPage = lazy(() =>
  import("./pages/paymentlinks.page").then((module) => ({
    default: module.PaymentLinksPage,
  })),
);
const InvoicePage = lazy(() => import("./pages/invoice.page"));
const SupportPage = lazy(() => import("./pages/support.page"));
const PrivacyPolicyPage = lazy(() => import("./pages/privacypolicy.page"));
const TermsOfServicePage = lazy(() => import("./pages/termsofservice.page"));
const SuperAdminLayout = lazy(() =>
  import("./layouts/superadmin.layout").then((module) => ({
    default: module.SuperAdminLayout,
  })),
);
const SuperAdminDashboardPage = lazy(
  () => import("./pages/superadmindashboard.page"),
);
const SuperAdminDemoAccountsPage = lazy(
  () => import("./pages/superadmindemoaccounts.page"),
);
const SuperAdminAIMonitoringPage = lazy(
  () => import("./pages/superadminaimonitoring.page"),
);
const SuperAdminAutomationsPage = lazy(
  () => import("./pages/superadminautomations.page"),
);
const SuperAdminCompaniesPage = lazy(
  () => import("./pages/superadmincompanies.page"),
);
const CompanyViewDetailsPage = lazy(
  () => import("./pages/companyviewdetails.page"),
);
const SuperAdminSubAdminPage = lazy(
  () => import("./pages/superadminsubadmin.page"),
);
const CreateSubAdmin = lazy(() =>
  import("./components/super admin section/sub admin/createsubadmin").then(
    (module) => ({ default: module.CreateSubAdmin }),
  ),
);
const SuperAdminSubscriptionsPage = lazy(() =>
  import("./pages/superadminsubscriptions.page").then((module) => ({
    default: module.SuperAdminSubscriptionsPage,
  })),
);
const SuperAdminNewsletterPage = lazy(() =>
  import("./pages/superadminnewsletter.page").then((module) => ({
    default: module.SuperAdminNewsletterPage,
  })),
);
const SuperAdminBlogPage = lazy(() => import("./pages/superadminblog.page"));
const BlogPostEditorPage = lazy(() => import("./pages/blogposteditor.page"));
const BlogPostAnalyticsPage = lazy(
  () => import("./pages/blogpostanalytics.page"),
);
const SuperAdminSupportTicketPage = lazy(
  () => import("./pages/superadminsupportticket.page"),
);
const SuperAdminSettingsPage = lazy(
  () => import("./pages/superadminsettings.page"),
);
const SuperAdminUsersPage = lazy(() => import("./pages/superadminusers.page"));
const NotificationsPage = lazy(() => import("./pages/notifications.page"));
const ViewerLayout = lazy(() =>
  import("./layouts/viewer.layout").then((module) => ({
    default: module.ViewerLayout,
  })),
);
const ViewerDashboardPage = lazy(() => import("./pages/viewerdashboard.page"));
const ViewermyProjectsPage = lazy(
  () => import("./pages/viewermyprojects.page"),
);
const ViewermyTasksPage = lazy(() =>
  import("./pages/viewermytasks.page").then((module) => ({
    default: module.ViewermyTasksPage,
  })),
);
const ViewerSupportsPage = lazy(() => import("./pages/viewersupports.page"));
const ViewerProjectDetailsPage = lazy(
  () => import("./pages/viewerprojectdetails.page"),
);
const ViewerCalendarPage = lazy(() => import("./pages/viewercalendar.page"));
const ViewerAiAssistantPage = lazy(() =>
  import("./pages/aiassist.page").then((module) => ({
    default: module.AiAssistPage,
  })),
);
const ClientManagementPage = lazy(
  () => import("./pages/clientmanagement.page"),
);
const CreateClientPage = lazy(() => import("./pages/createclient.page"));
const ClientDetailPage = lazy(() => import("./pages/clientdetail.page"));
const LeadsPage = lazy(() => import("./pages/leads.page"));
const LeadsWebhooksPage = lazy(() => import("./pages/leads-webhooks.page"));
const LeadsWebhookDetailPage = lazy(
  () => import("./pages/leads-webhook-detail.page"),
);
const SubscriptionsPage = lazy(() => import("./pages/subscriptions.page"));
const AITokenConfirmPage = lazy(() => import("./pages/ai-token-confirm.page"));
const PlanPaymentConfirmPage = lazy(
  () => import("./pages/plan-payment-confirm.page"),
);
const ClientMediaCenterPage = lazy(
  () => import("./pages/clientmediacenter.page"),
);
const ClientPortalSettingsPage = lazy(
  () => import("./pages/clientportalsettings.page"),
);
const ReportsPage = lazy(() => import("./pages/reports.page"));
const RevenuePage = lazy(() => import("./pages/revenue.page"));
const ProjectTemplatesPage = lazy(
  () => import("./pages/projecttemplates.page"),
);

const ClientDashboardPage = lazy(() => import("./pages/clientdashboard.page"));
const ClientProjectsPage = lazy(() => import("./pages/clientprojects.page"));
const ClientTasksPage = lazy(() => import("./pages/clienttasks.page"));
const ClientInvoicesPage = lazy(() => import("./pages/clientinvoices.page"));
const ClientProposalsPage = lazy(() => import("./pages/clientproposals.page"));
const ClientActivityPage = lazy(() => import("./pages/clientactivity.page"));
const ConversationsPage = lazy(() => import("./pages/conversations.page"));
const ClientConversationsPage = lazy(() => import("./pages/client-conversations.page"));
const OrgProposalsPage = lazy(() => import("./pages/proposals.page"));
const CommentsPage = lazy(() =>
  import("./pages/comments.page").then((module) => ({
    default: module.CommentsPage,
  })),
);

// Fires a Meta Pixel PageView on every client-side route change, but only
// once marketing consent has been granted (see CookieConsentBanner /
// loadMetaPixel — the pixel itself isn't loaded at all until then).
const MetaPixelTracker = () => {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!hasConsent("marketing")) return;
    const fbq = (window as any).fbq;
    if (typeof fbq === "function") {
      fbq("track", "PageView");
    }
  }, [pathname]);

  return null;
};

// Force Light Theme on non-dashboard paths
const ThemeWatcher = () => {
  const { setTheme, theme } = useTheme();
  const { pathname } = useLocation();

  useEffect(() => {
    // List of dashboard/CRM route prefixes
    const dashboardPrefixes = [
      "/dashboard",
      "/superadmin",
      "/clients",
      "/viewer",
    ];
    const isDashboard = dashboardPrefixes.some((prefix) =>
      pathname.startsWith(prefix),
    );

    if (!isDashboard) {
      if (theme !== "light") {
        setTheme("light");
      }
    }
  }, [pathname, setTheme, theme]);

  return null;
};

// Main app routes component
const AppRoutes = () => {
  // Track page visits for session persistence
  useSessionPersistence();

  // Handle session restoration for active users
  useSessionRestoration();

  return (
    <Routes>
      <Route path="/portal-invitation" element={<LazyWrapper component={PortalInvitationPage} />} />
      {/* Public routes fixed the workflow route*/}
      <Route path="/" element={<LazyWrapper component={HomePage} />} />
      <Route
        path="/how-it-works"
        element={<LazyWrapper component={HowItWorksPage} />}
      />
      {/* The page used to be called Showcase; old links keep working. */}
      <Route path="/showcase" element={<Navigate to="/how-it-works" replace />} />
      <Route path="/blog" element={<LazyWrapper component={BlogPage} />} />
      <Route
        path="/blog/category/:category"
        element={<LazyWrapper component={BlogPage} />}
      />
      <Route
        path="/blog/:slug"
        element={<LazyWrapper component={BlogPostPage} />}
      />
      <Route
        path="/que-es-flowlio"
        element={<LazyWrapper component={WhatIsFlowlioPage} />}
      />
      <Route
        path="/what-is-flowlio"
        element={<LazyWrapper component={WhatIsFlowlioENPage} />}
      />
      <Route
        path="/o-que-e-flowlio"
        element={<LazyWrapper component={WhatIsFlowlioPTPage} />}
      />
      <Route
        path="/mah-ze-flowlio"
        element={<LazyWrapper component={WhatIsFlowlioHEPage} />}
      />
      <Route
        path="/pricing"
        element={<LazyWrapper component={PricingPage} />}
      />
      {/* Prospecting landing; links may carry ?lang= and ?nicho= */}
      <Route path="/agencias" element={<LazyWrapper component={AgencyLandingPage} />} />
      <Route path="/agencies" element={<LazyWrapper component={AgencyLandingPage} />} />
      <Route
        path="/workflow"
        element={<LazyWrapper component={WorkFlowPage} />}
      />
      <Route
        path="/insights"
        element={<LazyWrapper component={InsightsPage} />}
      />
      <Route
        path="/privacy-policy"
        element={<LazyWrapper component={PrivacyPolicyPage} />}
      />
      <Route
        path="/terms-of-service"
        element={<LazyWrapper component={TermsOfServicePage} />}
      />

      {/* Authentication layout - no authentication required */}
      <Route
        path="/auth"
        element={<LazyWrapper component={AuthenticationLayout} />}
      >
        <Route path="signin" element={<LazyWrapper component={SigninPage} />} />
        <Route
          path="signin-otp"
          element={<LazyWrapper component={SignInOTPPage} />}
        />
        <Route
          path="verify-email"
          element={<LazyWrapper component={VerifyEmailPage} />}
        />
        <Route
          path="verify-code"
          element={<LazyWrapper component={VerifyCodePage} />}
        />
        <Route
          path="reset-password"
          element={<LazyWrapper component={ResetpasswordPage} />}
        />
        <Route
          path="password-reset-success"
          element={<LazyWrapper component={PasswordresetsucessPage} />}
        />
        <Route path="signup" element={<LazyWrapper component={SignupPage} />} />
      </Route>

      {/* Unsubscribe page - public, no auth layout */}
      <Route
        path="/unsubscribe"
        element={<LazyWrapper component={UnsubscribePage} />}
      />

      {/* Checkout page - no auth layout, just the page */}
      <Route
        path="/checkout"
        element={<LazyWrapper component={CheckoutPage} />}
      />

      {/* Public briefing form - no auth, opened by prospects from the agency's link */}
      <Route path="/b/:orgSlug/:slug" element={<LazyWrapper component={PublicBriefingPage} />} />

      {/* Public payment link page - no auth, client-facing */}
      <Route
        path="/pay/:id"
        element={<LazyWrapper component={PaymentLinkPublicPage} />}
      />
      {/* Alias: backend currently generates /payment/:id links */}
      <Route
        path="/payment/:id"
        element={<LazyWrapper component={PaymentLinkPublicPage} />}
      />

      {/* Dashboard layout - requires authentication and role-based access */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requiredRole="user">
            <LazyWrapper component={DashboardLayout} />
          </ProtectedRoute>
        }
      >
        <Route
          element={<LazyWrapper component={TaskManagementPage} />}
          path="task-management"
        />
        <Route
          element={<LazyWrapper component={CreateTaskPage} />}
          path="task-management/create-task"
        />
        <Route
          element={<LazyWrapper component={ProjectsPage} />}
          path="project"
        />
        <Route
          element={<LazyWrapper component={CreateProjectPage} />}
          path="project/create-project"
        />
        <Route
          element={<LazyWrapper component={CreateProjectPage} />}
          path="project/edit/:id"
        />
        <Route
          element={<LazyWrapper component={ProjectTemplatesPage} />}
          path="project/templates"
        />
        <Route path="project/plan" element={<LazyWrapper component={ProjectPlannerPage} />} />
        <Route
          element={<LazyWrapper component={ProjectViewPage} />}
          path="project/view/:id"
        />
        <Route path="project/view/:id/profitability" element={<LazyWrapper component={ProjectProfitabilityPage} />} />
        <Route path="project/view/:id/docs" element={<LazyWrapper component={ProjectDocsPage} />} />
        <Route path="project/view/:id/pending" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={ClientPendingPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="project/view/:id/changes" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={ScopeChangesPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="client-management/:clientId/contracts" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={RetainersPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="attention" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={AttentionPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="settings/audit" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={AuditPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="team-capacity/scenarios" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={CapacityScenariosPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="team-capacity" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={TeamCapacityPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route
          element={<LazyWrapper component={CalenderPage} />}
          path="calender"
        />
        {/* The correctly spelled address, used by the dashboard's week view and Google Calendar's return. */}
        <Route element={<LazyWrapper component={CalenderPage} />} path="calendar" />

        <Route path="whiteboards" element={<LazyWrapper component={WhiteboardsPage} />} />
        <Route path="whiteboards/:id" element={<LazyWrapper component={WhiteboardPage} />} />
        <Route path="dashboards" element={<LazyWrapper component={DashboardsPage} />} />
        <Route path="dashboards/:id" element={<LazyWrapper component={DashboardBoardPage} />} />
        <Route path="proofs" element={<LazyWrapper component={ProofsPage} />} />
        <Route path="proofs/:id" element={<LazyWrapper component={ProofsPage} />} />
        <Route path="briefings" element={<LazyWrapper component={BriefingsPage} />} />
        <Route path="briefings/:id" element={<LazyWrapper component={BriefingPage} />} />
        <Route
          element={<LazyWrapper component={AiAssistPage} />}
          path="ai-assist"
        />
        <Route
          element={<LazyWrapper component={SettingsPage} />}
          path="settings"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={AutomationsPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="settings/automations"
        />
        <Route path="settings/workflows" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={WorkflowsPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="settings/client-reports" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={ClientReportsPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="settings/task-automations" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={TaskAutomationsPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route path="settings/operations" element={<AdminManagerOrOrgOwnerRoute><LazyWrapper component={OperationsPage} /></AdminManagerOrOrgOwnerRoute>} />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={IntegrationsPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="settings/integrations"
        />
        <Route
          element={<LazyWrapper component={NotificationsPage} />}
          path="notifications"
        />
        <Route
          element={<LazyWrapper component={TimeTrackingPage} />}
          path="time-tracking"
        />
        <Route element={<LazyWrapper component={UserLayout} />} path="user" />
        <Route
          element={
            <OrgOwnerOnlyRoute>
              <LazyWrapper component={AddUserMembersPage} />
            </OrgOwnerOnlyRoute>
          }
          path="user-management/add-user-members"
        />
        <Route
          element={
            <OrgOwnerOnlyRoute>
              <LazyWrapper component={UserManagementPage} />
            </OrgOwnerOnlyRoute>
          }
          path="user-management"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={PaymentLinksPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="payment-links"
        />
        <Route
          element={<LazyWrapper component={SupportPage} />}
          path="support"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={InvoicePage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="invoice"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={ClientManagementPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="client-management"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={CreateClientPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="client-management/create-client"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={ClientDetailPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="client-management/:clientId"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={LeadsPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="leads"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={LeadsWebhooksPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="leads/webhooks"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={LeadsWebhookDetailPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="leads/webhooks/:id"
        />
        <Route
          element={<LazyWrapper component={SubscriptionsPage} />}
          path="subscription"
        />
        <Route
          element={<LazyWrapper component={AITokenConfirmPage} />}
          path="ai-tokens/confirm"
        />
        <Route
          element={<LazyWrapper component={ClientMediaCenterPage} />}
          path="client-management/media-center"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={ReportsPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="reports"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={RevenuePage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="revenue"
        />
        <Route
          element={
            <AdminManagerOrOrgOwnerRoute>
              <LazyWrapper component={OrgProposalsPage} />
            </AdminManagerOrOrgOwnerRoute>
          }
          path="proposals"
        />
        <Route
          element={<LazyWrapper component={CommentsPage} />}
          path="comments"
        />
        <Route path="conversations" element={<LazyWrapper component={ConversationsPage} />} />
        <Route element={<LazyWrapper component={InboxPage} />} path="inbox" />
        <Route index element={<LazyWrapper component={DashboardPage} />} />
        <Route path="*" element={<LazyWrapper component={NotFound} />} />
      </Route>

      {/* Super admin layout - requires subadmin role or higher */}
      <Route
        path="/superadmin"
        element={
          <SubAdminRoute>
            <LazyWrapper component={SuperAdminLayout} />
          </SubAdminRoute>
        }
      >
        <Route
          path="companies"
          element={<LazyWrapper component={SuperAdminCompaniesPage} />}
        />
        <Route
          path="companies/details/:slug"
          element={<LazyWrapper component={CompanyViewDetailsPage} />}
        />
        <Route
          path="sub-admin"
          element={<LazyWrapper component={SuperAdminSubAdminPage} />}
        />
        <Route
          path="sub-admin/create-sub-admin"
          element={
            <SuperAdminRoute>
              <LazyWrapper component={CreateSubAdmin} />
            </SuperAdminRoute>
          }
        />
        <Route
          path="subscriptions"
          element={<LazyWrapper component={SuperAdminSubscriptionsPage} />}
        />
        <Route
          path="newsletter"
          element={<LazyWrapper component={SuperAdminNewsletterPage} />}
        />
        <Route
          path="blog"
          element={<LazyWrapper component={SuperAdminBlogPage} />}
        />
        <Route
          path="blog/new"
          element={<LazyWrapper component={BlogPostEditorPage} />}
        />
        <Route
          path="blog/edit/:id"
          element={<LazyWrapper component={BlogPostEditorPage} />}
        />
        <Route
          path="blog/analytics/:id"
          element={<LazyWrapper component={BlogPostAnalyticsPage} />}
        />
        <Route
          path="support-tickets"
          element={<LazyWrapper component={SuperAdminSupportTicketPage} />}
        />
        <Route
          path="notifications"
          element={<LazyWrapper component={NotificationsPage} />}
        />
        <Route
          path="settings"
          element={<LazyWrapper component={SuperAdminSettingsPage} />}
        />
        <Route
          path="demo-accounts"
          element={<LazyWrapper component={SuperAdminDemoAccountsPage} />}
        />
        <Route path="operations" element={<SuperAdminRoute><LazyWrapper component={OperationsPage} /></SuperAdminRoute>} />
        <Route
          path="ai-monitoring"
          element={<LazyWrapper component={SuperAdminAIMonitoringPage} />}
        />
        <Route
          path="automations"
          element={<LazyWrapper component={SuperAdminAutomationsPage} />}
        />
        <Route
          path="users"
          element={<LazyWrapper component={SuperAdminUsersPage} />}
        />
        <Route
          index
          element={<LazyWrapper component={SuperAdminDashboardPage} />}
        />
        <Route path="*" element={<LazyWrapper component={NotFound} />} />
      </Route>

      {/* Client portal - same layout as dashboard (sidebar + navbar), requires client role */}
      <Route
        path="/clients"
        element={
          <ClientRoute>
            <LazyWrapper component={DashboardLayout} />
          </ClientRoute>
        }
      >
        <Route
          index
          element={<LazyWrapper component={ClientDashboardPage} />}
        />
        <Route
          path="projects"
          element={<LazyWrapper component={ClientProjectsPage} />}
        />
        <Route
          path="projects/view/:id"
          element={<LazyWrapper component={ProjectViewPage} />}
        />
        <Route path="pending" element={<LazyWrapper component={ClientPendingPage} />} />
        <Route path="projects/view/:id/changes" element={<LazyWrapper component={ScopeChangesPage} />} />
        <Route path="projects/view/:id/docs" element={<LazyWrapper component={ProjectDocsPage} />} />
        <Route path="contracts" element={<LazyWrapper component={RetainersPage} />} />
        <Route
          path="tasks"
          element={<LazyWrapper component={ClientTasksPage} />}
        />
        <Route
          path="invoices"
          element={<LazyWrapper component={ClientInvoicesPage} />}
        />
        <Route
          path="proposals"
          element={<LazyWrapper component={ClientProposalsPage} />}
        />
        <Route
          path="activity"
          element={<LazyWrapper component={ClientActivityPage} />}
        />
        <Route path="conversations" element={<LazyWrapper component={ClientConversationsPage} />} />
        <Route path="approvals" element={<LazyWrapper component={ClientApprovalsPage} />} />
        <Route path="approvals/:id" element={<LazyWrapper component={ClientApprovalsPage} />} />
        <Route
          path="media-center"
          element={<LazyWrapper component={ClientMediaCenterPage} />}
        />
        <Route
          path="settings"
          element={<LazyWrapper component={ClientPortalSettingsPage} />}
        />
      </Route>

      {/* Viewer layout - requires viewer role */}
      <Route
        path="/viewer"
        element={
          <ViewerRoute>
            <LazyWrapper component={ViewerLayout} />
          </ViewerRoute>
        }
      >
        <Route
          index
          element={<LazyWrapper component={ViewerDashboardPage} />}
        />
        <Route
          path="my-projects"
          element={<LazyWrapper component={ViewermyProjectsPage} />}
        />
        <Route
          path="projects/:id"
          element={<LazyWrapper component={ViewerProjectDetailsPage} />}
        />
        <Route
          path="my-tasks"
          element={<LazyWrapper component={ViewermyTasksPage} />}
        />
        <Route
          path="calendar"
          element={<LazyWrapper component={ViewerCalendarPage} />}
        />
        <Route
          path="ai-assistant"
          element={<LazyWrapper component={ViewerAiAssistantPage} />}
        />
        <Route
          path="viewer-support"
          element={<LazyWrapper component={ViewerSupportsPage} />}
        />
        <Route
          path="notifications"
          element={<LazyWrapper component={NotificationsPage} />}
        />
        <Route
          path="inbox"
          element={<LazyWrapper component={NotificationsPage} />}
        />
        <Route
          path="viewer-settings"
          element={<LazyWrapper component={ViewerSettingsPage} />}
        />
        <Route
          path="time-tracking"
          element={<LazyWrapper component={TimeTrackingPage} />}
        />
        <Route path="*" element={<LazyWrapper component={NotFound} />} />
      </Route>

      {/* Public — PayPal redirect after on-demand plan payment */}
      <Route
        path="/plan-payment/confirm"
        element={<LazyWrapper component={PlanPaymentConfirmPage} />}
      />

      {/* Error pages */}
      <Route
        path="/forbidden"
        element={<LazyWrapper component={ForbiddenPage} />}
      />
      <Route path="*" element={<LazyWrapper component={NotFound} />} />
    </Routes>
  );
};

export const AppRouter = () => {
  return (
    <>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <ThemeWatcher />
        <MetaPixelTracker />
        <CookieConsentBanner />
        <AppRoutes />
      </ThemeProvider>
    </>
  );
};
