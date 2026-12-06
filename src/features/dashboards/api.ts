import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export const SOURCES = ["tasks", "projects", "leads", "clients", "time", "invoices"] as const;
export const PERIODS = ["7d", "30d", "90d", "12m", "ytd", "all"] as const;
export const CHARTS = ["bar", "column", "pie", "line", "number", "table"] as const;
export const TIME_GROUPS = ["day", "week", "month", "quarter", "year"] as const;
export type Source = (typeof SOURCES)[number];
export type Period = (typeof PERIODS)[number];
export type Chart = (typeof CHARTS)[number];
export type Unit = "count" | "hours" | "money" | "number" | "percent";

export type WidgetQuery = {
  source: Source;
  measure: string;
  agg: "sum" | "avg";
  groupBy: string;
  dateField?: string;
  filters: { period: Period; projectId?: string; assignee?: string; status?: string[] };
};
export type Widget = WidgetQuery & { id: string; title: string; chart: Chart; size: "sm" | "md" | "lg" };
export type Dashboard = {
  id: string; title: string; shared: boolean; widgets: Widget[]; ownerId: string; ownerName: string | null;
  createdAt: string; updatedAt: string; canEdit: boolean; canDelete: boolean;
};
export type SourceCatalog = {
  measures: string[]; units: Record<string, Unit>; groups: string[]; dates: string[];
  filters: { status: boolean; project: boolean; assignee: boolean }; customFields: boolean;
};
export type Catalog = Partial<Record<Source, SourceCatalog>>;
export type Row = { key: string | null; label: string | null; value: number | null };
export type QueryResult = { rows: Row[]; truncated: boolean; unit: Unit; byTime: boolean; dateField: string };

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;
const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "UTC"; } };

export function useDashboards() {
  const scope = useDataScope();
  return useQuery({ queryKey: ["dashboards", scope], queryFn: async () => unwrap<Dashboard[]>(await axios.get("/dashboards")) });
}

export function useDashboard(id: string | undefined) {
  const scope = useDataScope();
  return useQuery({
    queryKey: ["dashboard", scope, id], enabled: !!id,
    queryFn: async () => unwrap<Dashboard>(await axios.get(`/dashboards/${encodeURIComponent(id!)}`)),
  });
}

export function useDashboardCatalog() {
  const scope = useDataScope();
  return useQuery({ queryKey: ["dashboard-catalog", scope], staleTime: 5 * 60_000, queryFn: async () => unwrap<Catalog>(await axios.get("/dashboards/catalog")) });
}

/** Only the query part is sent, so renaming a widget or changing its chart does not refetch. */
export const queryOf = (widget: WidgetQuery): WidgetQuery => ({
  source: widget.source, measure: widget.measure, agg: widget.agg, groupBy: widget.groupBy,
  ...(widget.dateField ? { dateField: widget.dateField } : {}),
  filters: {
    period: widget.filters?.period ?? "all",
    ...(widget.filters?.projectId ? { projectId: widget.filters.projectId } : {}),
    ...(widget.filters?.assignee ? { assignee: widget.filters.assignee } : {}),
    ...(widget.filters?.status?.length ? { status: widget.filters.status } : {}),
  },
});

export function useWidgetData(widget: WidgetQuery, enabled = true) {
  const scope = useDataScope();
  const query = queryOf(widget);
  return useQuery({
    queryKey: ["dashboard-widget", scope, query], enabled, staleTime: 60_000, placeholderData: keepPreviousData,
    queryFn: async () => unwrap<QueryResult>(await axios.post("/dashboards/query", { ...query, timeZone: timeZone() })),
  });
}

export type DashboardDraft = { title?: string; shared?: boolean; widgets?: Widget[] };

export function useSaveDashboard() {
  const cache = useQueryClient();
  const scope = useDataScope();
  return useMutation({
    mutationFn: async ({ id, draft }: { id?: string; draft: DashboardDraft }) =>
      unwrap<Dashboard>(id ? await axios.put(`/dashboards/${encodeURIComponent(id)}`, draft) : await axios.post("/dashboards", draft)),
    onSuccess: dashboard => {
      cache.setQueryData(["dashboard", scope, dashboard.id], dashboard);
      void cache.invalidateQueries({ queryKey: ["dashboards"] });
    },
  });
}

export function useDeleteDashboard() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap<{ id: string }>(await axios.delete(`/dashboards/${encodeURIComponent(id)}`)),
    onSuccess: () => void cache.invalidateQueries({ queryKey: ["dashboards"] }),
  });
}

export const newWidgetId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`).slice(0, 36);
