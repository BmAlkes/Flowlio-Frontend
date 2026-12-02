import type { LucideIcon } from "lucide-react";
import {
  BookOpen, Calendar, CheckSquare, ClipboardList, Clock, FileSignature, FileText, FolderKanban, FolderOpen,
  Images, Mail, MessagesSquare, PenTool, Receipt, Users, UserPlus, Zap,
} from "lucide-react";

/**
 * One first-visit tip per screen. The text lives in locales/tips under screens.<key>; `tour` lists the
 * data-tour ids the "Show me" tour walks through, in order (missing ones are skipped).
 */
export interface TipDef {
  key: string;
  icon: LucideIcon;
  match: (path: string) => boolean;
  tour?: string[];
}

const clean = (path: string) => path.replace(/\/+$/, "") || "/";
const is = (...paths: string[]) => (path: string) => paths.includes(clean(path));
const like = (pattern: RegExp) => (path: string) => pattern.test(clean(path));

export const PORTAL_WELCOME = "portal-welcome";

export const TIPS: TipDef[] = [
  { key: "projects", icon: FolderKanban, match: is("/dashboard/project"), tour: ["project-create", "project-plan", "project-templates"] },
  { key: "project-view", icon: FolderOpen, match: like(/^\/dashboard\/project\/view\/[^/]+$/) },
  { key: "project-docs", icon: BookOpen, match: like(/^\/dashboard\/project\/view\/[^/]+\/docs$/) },
  { key: "tasks", icon: CheckSquare, match: is("/dashboard/task-management"), tour: ["tasks-new", "tasks-view", "tasks-filters"] },
  { key: "leads", icon: UserPlus, match: is("/dashboard/leads"), tour: ["leads-new", "leads-view", "leads-webhooks"] },
  { key: "clients", icon: Users, match: is("/dashboard/client-management") },
  { key: "conversations", icon: MessagesSquare, match: is("/dashboard/conversations") },
  { key: "automations", icon: Zap, match: is("/dashboard/settings/automations"), tour: ["automations-nav", "automation-toggle", "automation-history"] },
  { key: "briefings", icon: ClipboardList, match: is("/dashboard/briefings") },
  { key: "proofs", icon: Images, match: is("/dashboard/proofs") },
  { key: "time", icon: Clock, match: is("/dashboard/time-tracking", "/viewer/time-tracking") },
  { key: "invoices", icon: Receipt, match: is("/dashboard/invoice") },
  { key: "proposals", icon: FileSignature, match: is("/dashboard/proposals") },
  { key: "whiteboards", icon: PenTool, match: is("/dashboard/whiteboards") },
  { key: "calendar", icon: Calendar, match: is("/dashboard/calendar", "/dashboard/calender", "/viewer/calendar") },
  { key: "client-reports", icon: Mail, match: is("/dashboard/settings/client-reports") },
  { key: "my-tasks", icon: CheckSquare, match: is("/viewer/my-tasks") },
  // Client portal. The portal's home shows a welcome sheet instead of a card.
  { key: PORTAL_WELCOME, icon: FolderOpen, match: is("/clients") },
  { key: "portal-approvals", icon: Images, match: is("/clients/approvals") },
  { key: "portal-project", icon: FileText, match: like(/^\/clients\/projects\/view\/[^/]+$/) },
];

export function tipFor(path: string): TipDef | null {
  return TIPS.find(tip => tip.match(path)) ?? null;
}
