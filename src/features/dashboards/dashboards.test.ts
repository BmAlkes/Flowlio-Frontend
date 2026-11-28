import { describe, expect, it } from "vitest";
import type { TFunction } from "i18next";
import { colorsFor, foldOthers, total } from "./WidgetChart";
import { normalizeWidget } from "./WidgetEditor";
import { autoTitle, formatValue, rowLabel } from "./labels";
import { queryOf, type Catalog, type Widget } from "./api";
import { availableTemplates } from "./templates";

const t = ((key: string, options?: Record<string, unknown>) => {
  if (key === "customDashboards.titleBy") return `${options?.what} by ${options?.by}`;
  return String(options?.defaultValue ?? key);
}) as unknown as TFunction;

const catalog: Catalog = {
  tasks: { measures: ["count", "estimated_hours"], units: { count: "count", estimated_hours: "hours" }, groups: ["none", "status", "assignee", "week", "month"], dates: ["created", "due"], filters: { status: true, project: true, assignee: true }, customFields: true },
  clients: { measures: ["count"], units: { count: "count" }, groups: ["none", "status"], dates: ["created"], filters: { status: true, project: false, assignee: true }, customFields: false },
};
const widget = (patch: Partial<Widget> = {}): Widget => ({ id: "w", title: "", source: "tasks", measure: "count", agg: "sum", groupBy: "status", chart: "bar", size: "md", filters: { period: "all" }, ...patch });

describe("dashboard charts", () => {
  it("keeps each entity's color when other slices disappear", () => {
    const all = colorsFor([{ key: "todo", name: "", value: 5 }, { key: "done", name: "", value: 3 }, { key: "late", name: "", value: 1 }]);
    const filtered = colorsFor([{ key: "todo", name: "", value: 5 }, { key: "late", name: "", value: 1 }]);
    expect(filtered.get("todo")).toBe(all.get("todo"));
    expect(new Set(all.values()).size).toBe(3);
  });

  it("folds slices beyond the seventh into Others", () => {
    const points = Array.from({ length: 10 }, (_, i) => ({ key: `k${i}`, name: `k${i}`, value: 10 - i }));
    const folded = foldOthers(points, "Others");
    expect(folded).toHaveLength(8);
    expect(folded.at(-1)).toEqual({ key: "__other", name: "Others", value: 3 + 2 + 1 });
    expect(foldOthers(points.slice(0, 8), "Others")).toHaveLength(8);
  });

  it("totals sum the groups, an average stays an average", () => {
    const result = { rows: [{ key: "a", label: null, value: 2 }, { key: "b", label: null, value: 3 }], truncated: false, unit: "count" as const, byTime: false, dateField: "created" };
    expect(total(result, "sum")).toBe(5);
    expect(total({ ...result, rows: [{ key: null, label: null, value: 4.5 }] }, "avg")).toBe(4.5);
  });

  it("formats units", () => {
    expect(formatValue(3.25, "hours", "en")).toBe("3.3 h");
    expect(formatValue(1500, "money", "en", "USD")).toBe("$1,500");
    expect(formatValue(null, "count", "en")).toBe("—");
  });
});

describe("widget editor rules", () => {
  it("a big number has no grouping and a time series is not a pie", () => {
    expect(normalizeWidget(widget({ chart: "number" }), catalog).groupBy).toBe("none");
    expect(normalizeWidget(widget({ groupBy: "week", chart: "pie" }), catalog).chart).toBe("column");
  });

  it("drops measures, groupings and filters the new source does not have", () => {
    const next = normalizeWidget(widget({ source: "clients", measure: "estimated_hours", groupBy: "assignee", filters: { period: "30d", projectId: "p1" } }), catalog);
    expect(next).toMatchObject({ measure: "count", groupBy: "none", chart: "number" });
    expect(next.filters).toEqual({ period: "30d" });
  });

  it("only the query part is sent", () => {
    expect(queryOf(widget({ title: "x", chart: "pie", filters: { period: "all", status: [] } }))).toEqual({ source: "tasks", measure: "count", agg: "sum", groupBy: "status", filters: { period: "all" } });
  });

  it("templates need their sources", () => {
    expect(availableTemplates(catalog).map(template => template.id)).toEqual(["blank", "delivery"]);
  });
});

describe("labels", () => {
  it("names groups and empty values", () => {
    const query = widget({ groupBy: "month" });
    expect(rowLabel(t, { key: null, label: null, value: 1 }, query, "en")).toBe("customDashboards.noValue");
    expect(rowLabel(t, { key: "2026-11", label: "2026-11", value: 1 }, query, "en")).toBe("Nov 26");
    expect(rowLabel(t, { key: "u1", label: "Ana", value: 1 }, widget({ groupBy: "assignee" }), "en")).toBe("Ana");
    expect(autoTitle(t, widget())).toBe("count by status");
  });
});
