import {
  DropdownMenu,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuSeparator,
} from "../../ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  useNotifications,
  useUnreadNotificationsCount,
  useMarkNotificationAsRead,
  useDeleteAllNotifications,
} from "@/hooks/useNotifications";
import { IoChatboxEllipsesOutline } from "react-icons/io5";
import { Link, useNavigate } from "react-router";
import { conversationLink } from "@/features/conversations/links";
import {
  Bell, InboxIcon, Ticket, Users, AlertCircle, MessageCircleMore, AlertTriangle,
  ClipboardX, ShieldAlert, BarChart3, Receipt, Link2, Webhook, UserX, UserMinus, Gauge, AtSign,
} from "lucide-react";
import { Button } from "../../ui/button";
import { Center } from "../../ui/center";
import { Badge } from "../../ui/badge";
import { Flex } from "../../ui/flex";
import { Box } from "../../ui/box";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { useUser } from "@/providers/user.provider";

export const NotificationsDropdown: React.FC<{ className?: string }> = ({
  className,
}) => {
  const { data: user } = useUser(); // Used in handleNotificationClick and Link components
  const { data: notificationsData, isLoading } = useNotifications({ limit: 5 });
  const { data: unreadCount = 0 } = useUnreadNotificationsCount();
  const markAsReadMutation = useMarkNotificationAsRead();
  const deleteAllMutation = useDeleteAllNotifications();
  const navigate = useNavigate();

  const notifications = notificationsData?.data?.notifications || [];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "support_ticket_assigned":
      case "support_ticket_organization":
      case "support_ticket_created":
        return <Ticket className="h-4 w-4" />;
      case "message":
        return <IoChatboxEllipsesOutline className="h-4 w-4" />;
      case "system":
        return <AlertCircle className="h-4 w-4" />;
      case "organization":
        return <Users className="h-4 w-4" />;
      case "client_interaction":
        return <InboxIcon className="h-4 w-4" />;
      case "project_comment":
      case "client_message":
        return <MessageCircleMore className="h-4 w-4" />;
      case "comment_mention":
        return <AtSign className="h-4 w-4" />;
      case "follow_up_scheduled":
        return <Bell className="h-4 w-4" />;
      case "lead_followup_due":
      case "lead_followup_overdue":
        return <AlertTriangle className="h-4 w-4" />;
      case "task_overdue":
        return <ClipboardX className="h-4 w-4" />;
      case "project_risk":
        return <ShieldAlert className="h-4 w-4" />;
      case "weekly_summary":
        return <BarChart3 className="h-4 w-4" />;
      case "invoice_overdue":
        return <Receipt className="h-4 w-4" />;
      case "payment_link_reminder":
        return <Link2 className="h-4 w-4" />;
      case "webhook_issue":
        return <Webhook className="h-4 w-4" />;
      case "lead_not_contacted":
        return <UserX className="h-4 w-4" />;
      case "client_inactive":
        return <UserMinus className="h-4 w-4" />;
      case "support_ticket_unanswered":
        return <Ticket className="h-4 w-4" />;
      case "trial_ending":
      case "plan_usage_limit":
        return <Gauge className="h-4 w-4" />;
      default:
        return <InboxIcon className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "support_ticket_assigned":
      case "support_ticket_organization":
      case "support_ticket_created":
        return "bg-blue-500";
      case "message":
        return "bg-green-500";
      case "system":
        return "bg-orange-500";
      case "organization":
        return "bg-purple-500";
      case "client_interaction":
        return "bg-cyan-500";
      case "project_comment":
        return "bg-blue-500";
      case "client_message":
        return "bg-indigo-500";
      case "comment_mention":
        return "bg-violet-500";
      case "follow_up_scheduled":
        return "bg-indigo-500";
      case "lead_followup_due":
      case "lead_followup_overdue":
        return "bg-amber-500";
      case "task_overdue":
        return "bg-rose-500";
      case "project_risk":
        return "bg-rose-500";
      case "weekly_summary":
        return "bg-emerald-500";
      case "invoice_overdue":
        return "bg-rose-500";
      case "payment_link_reminder":
        return "bg-amber-500";
      case "webhook_issue":
        return "bg-rose-500";
      case "lead_not_contacted":
        return "bg-amber-500";
      case "client_inactive":
        return "bg-orange-500";
      case "support_ticket_unanswered":
        return "bg-blue-500";
      case "trial_ending":
      case "plan_usage_limit":
        return "bg-purple-500";
      default:
        return "bg-muted/500";
    }
  };

  const handleNotificationClick = (notification: any, e?: React.MouseEvent) => {
    // Prevent default behavior and stop propagation to avoid page refresh
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    // Mark as read if not already read
    if (!notification.read) {
      markAsReadMutation.mutate(notification.id);
    }

    const ticketId = notification.data?.ticketId;
    const userRole = user?.user.role;
    const conversation = conversationLink(notification.data, userRole);
    if (conversation && userRole !== "viewer") {
      navigate(conversation);
      return;
    }
    if (typeof notification.data?.clientReportRunId === "string" && userRole !== "client" && userRole !== "viewer") {
      navigate(`/dashboard/settings/client-reports?run=${encodeURIComponent(notification.data.clientReportRunId)}`);
      return;
    }
    if (typeof notification.data?.briefingId === "string" && userRole !== "client" && userRole !== "viewer") {
      const responseId = typeof notification.data.responseId === "string" ? `&r=${encodeURIComponent(notification.data.responseId)}` : "";
      navigate(`/dashboard/briefings/${encodeURIComponent(notification.data.briefingId)}?tab=responses${responseId}`);
      return;
    }
    if (userRole === "client" && typeof notification.data?.clientRequestId === "string") {
      navigate(`/clients/pending?requestId=${encodeURIComponent(notification.data.clientRequestId)}`);
      return;
    }

    if (ticketId && notification.type.includes("support_ticket")) {
      if (userRole === "superadmin" || userRole === "subadmin") {
        navigate(`/superadmin/support-tickets?ticketId=${ticketId}`);
      } else if (userRole === "viewer") {
        navigate(`/viewer/viewer-support?ticketId=${ticketId}`);
      } else {
        navigate(`/dashboard/support?ticketId=${ticketId}`);
      }
      return;
    }

    const clientId = notification.data?.clientId;
    if (clientId && notification.type === "client_interaction") {
      if (userRole === "client") {
        navigate("/clients/activity");
      } else {
        navigate(`/dashboard/client-management?clientId=${clientId}`);
      }
      return;
    }

    if (
      notification.type === "project_comment" ||
      notification.type === "client_message" ||
      notification.type === "comment_mention"
    ) {
      const projectId = notification.data?.projectId;
      if (userRole === "viewer") {
        navigate(projectId ? `/viewer/projects/${projectId}` : "/viewer/inbox");
      } else {
        navigate(
          notification.type === "client_message" ? "/dashboard/comments?tab=messages" : "/dashboard/comments",
        );
      }
      return;
    }

    if (notification.type === "task_overdue") {
      navigate(userRole === "viewer" ? "/viewer/my-tasks" : "/dashboard/task-management");
      return;
    }

    if (notification.type === "project_risk") {
      navigate("/dashboard/project");
      return;
    }

    if (notification.type === "lead_followup_due" || notification.type === "lead_followup_overdue") {
      navigate("/dashboard/leads");
      return;
    }

    if (notification.type === "weekly_summary") {
      navigate("/dashboard");
      return;
    }

    if (notification.type === "invoice_overdue") {
      navigate("/dashboard/invoice");
      return;
    }

    if (notification.type === "payment_link_reminder") {
      navigate("/dashboard/payment-links");
      return;
    }

    if (notification.type === "webhook_issue") {
      const webhookId = notification.data?.webhookId;
      navigate(webhookId ? `/dashboard/leads/webhooks/${webhookId}` : "/dashboard/leads/webhooks");
      return;
    }

    if (notification.type === "lead_not_contacted") {
      navigate("/dashboard/leads");
      return;
    }

    if (notification.type === "client_inactive") {
      navigate("/dashboard/client-management");
      return;
    }

    if (notification.type === "trial_ending" || notification.type === "plan_usage_limit") {
      navigate("/dashboard/subscription");
      return;
    }

    // Default redirection if no ticketId
    if (userRole === "superadmin" || userRole === "subadmin") {
      navigate("/superadmin/notifications");
    } else if (userRole === "viewer") {
      navigate("/viewer/inbox");
    } else {
      navigate("/dashboard/inbox");
    }
  };

  return (
    <DropdownMenu>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon"
                className={cn(
                  "p-5 relative bg-background text-foreground hover:bg-card border border-border rounded-full cursor-pointer",
                  className
                )}
              >
                <Bell className="font-extralight" />
                {unreadCount > 0 && (
                  <Badge className="absolute -top-2 left-5.5 size-6 rounded-full bg-red-500 text-white text-xs font-medium border-2 border-border">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent className="mt-2">
            <p>Notifications</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <DropdownMenuContent
        align="end"
        className="max-w-[26rem] max-sm:w-[19rem] p-2"
      >
        <DropdownMenuLabel className="mb-2">
          <Flex className="justify-between items-center">
            <span className="text-lg font-medium">Notifications</span>
            <Flex className="gap-2">
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs text-red-600 hover:text-red-800 p-1 h-auto cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteAllMutation.mutate();
                  }}
                  disabled={deleteAllMutation.isPending}
                >
                  Clear All
                </Button>
              )}
              <Link
                to={
                  user?.user.role === "viewer"
                    ? "/viewer/viewer-support"
                    : user?.user.role === "superadmin"
                    ? "/superadmin/support-tickets"
                    : "/dashboard/support"
                }
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Support Center
              </Link>
            </Flex>
          </Flex>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-2" />
        <Box className="space-y-1 max-h-[400px] overflow-y-auto">
          {isLoading ? (
            <Box className="text-center py-4 text-muted-foreground">
              Loading notifications...
            </Box>
          ) : notifications.length > 0 ? (
            notifications.map((notification) => (
              <Flex
                key={notification.id}
                className={cn(
                  "gap-3 items-start p-2 rounded-lg cursor-pointer hover:bg-muted/50",
                  !notification.read && "bg-blue-50"
                )}
                onClick={(e) => handleNotificationClick(notification, e)}
              >
                <Center
                  className={cn(
                    "h-8 w-8 rounded-full text-white",
                    getTypeColor(notification.type)
                  )}
                >
                  {getTypeIcon(notification.type)}
                </Center>
                <Box className="flex-1 space-y-1">
                  <p
                    className={cn(
                      "text-sm font-medium",
                      !notification.read && "text-blue-600"
                    )}
                  >
                    {notification.title}
                  </p>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {notification.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(notification.createdAt), "PPp")}
                  </p>
                </Box>
              </Flex>
            ))
          ) : (
            <Box className="text-center py-4 text-muted-foreground">
              No notifications
            </Box>
          )}
        </Box>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
