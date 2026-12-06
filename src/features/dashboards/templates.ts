import { newWidgetId, type Catalog, type Widget } from "./api";

type Draft = Omit<Widget, "id" | "title" | "agg" | "size" | "filters"> & Partial<Pick<Widget, "agg" | "size" | "filters">>;
const widget = (draft: Draft): Widget => ({ id: newWidgetId(), title: "", agg: "sum", size: "md", ...draft, filters: { period: "all", ...draft.filters } });

/** Starting points offered when creating a dashboard; every widget can be changed afterwards. */
export const TEMPLATES: { id: string; needs: (keyof Catalog)[]; widgets: () => Widget[] }[] = [
  { id: "blank", needs: [], widgets: () => [] },
  {
    id: "delivery", needs: ["tasks"],
    widgets: () => [
      widget({ source: "tasks", measure: "count", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "tasks", measure: "overdue", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "tasks", measure: "estimated_hours", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "tasks", measure: "count", groupBy: "status", chart: "pie" }),
      widget({ source: "tasks", measure: "count", groupBy: "assignee", chart: "bar" }),
      widget({ source: "tasks", measure: "count", groupBy: "week", dateField: "due", chart: "column", size: "lg", filters: { period: "90d" } }),
    ],
  },
  {
    id: "sales", needs: ["leads"],
    widgets: () => [
      widget({ source: "leads", measure: "count", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "leads", measure: "value", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "leads", measure: "weighted_value", groupBy: "none", chart: "number", size: "sm" }),
      widget({ source: "leads", measure: "count", groupBy: "status", chart: "bar" }),
      widget({ source: "leads", measure: "count", groupBy: "temperature", chart: "pie" }),
      widget({ source: "leads", measure: "count", groupBy: "month", chart: "line", size: "lg", filters: { period: "12m" } }),
    ],
  },
  {
    id: "time", needs: ["time"],
    widgets: () => [
      widget({ source: "time", measure: "hours", groupBy: "none", chart: "number", size: "sm", filters: { period: "30d" } }),
      widget({ source: "time", measure: "billable_hours", groupBy: "none", chart: "number", size: "sm", filters: { period: "30d" } }),
      widget({ source: "time", measure: "hours", groupBy: "billable", chart: "pie", size: "sm", filters: { period: "30d" } }),
      widget({ source: "time", measure: "hours", groupBy: "person", chart: "bar", filters: { period: "30d" } }),
      widget({ source: "time", measure: "hours", groupBy: "project", chart: "bar", filters: { period: "30d" } }),
      widget({ source: "time", measure: "hours", groupBy: "week", chart: "line", size: "lg", filters: { period: "90d" } }),
    ],
  },
  {
    id: "finance", needs: ["invoices"],
    widgets: () => [
      widget({ source: "invoices", measure: "amount", groupBy: "none", chart: "number", size: "sm", filters: { period: "ytd" } }),
      widget({ source: "invoices", measure: "amount", groupBy: "status", chart: "pie", size: "sm", filters: { period: "ytd" } }),
      widget({ source: "invoices", measure: "count", groupBy: "none", chart: "number", size: "sm", filters: { period: "ytd", status: ["pending", "overdue"] } }),
      widget({ source: "invoices", measure: "amount", groupBy: "month", chart: "column", size: "lg", filters: { period: "12m" } }),
      widget({ source: "invoices", measure: "amount", groupBy: "client", chart: "bar", size: "lg", filters: { period: "ytd" } }),
    ],
  },
];

export const availableTemplates = (catalog: Catalog | undefined) => TEMPLATES.filter(template => template.needs.every(source => catalog?.[source]));
