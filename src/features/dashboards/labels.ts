import type { TFunction } from "i18next";
import type { CustomFieldDefinition } from "@/hooks/usecustomfields";
import { statusLabel } from "@/features/task-automations/describe";
import type { Row, Source, Unit, WidgetQuery } from "./api";

/** Validated categorical order (light and dark) with Flowlio teal first. Assigned in order, never cycled. */
export const SERIES_COLORS = ["#1797b9", "#eb6834", "#6250d6", "#eda100", "#e87ba4", "#008300", "#2a78d6", "#e34948"] as const;
export const OTHER_COLOR = "#898781";

const K = "customDashboards";
export const fieldIdOf = (name: string) => (name.startsWith("field:") ? name.slice(6) : null);

export function measureLabel(t: TFunction, source: Source, measure: string, fields: CustomFieldDefinition[] = []) {
  const id = fieldIdOf(measure);
  if (id) return fields.find(field => field.id === id)?.name ?? t(`${K}.unknownField`);
  return t(`${K}.measures.${source}.${measure}`, { defaultValue: t(`${K}.measures.${measure}`, { defaultValue: measure }) });
}

export function groupLabel(t: TFunction, groupBy: string, fields: CustomFieldDefinition[] = []) {
  const id = fieldIdOf(groupBy);
  if (id) return fields.find(field => field.id === id)?.name ?? t(`${K}.unknownField`);
  return t(`${K}.groups.${groupBy}`, { defaultValue: groupBy });
}

/** A short automatic title, used when the person leaves the title empty. */
export function autoTitle(t: TFunction, query: WidgetQuery, fields: CustomFieldDefinition[] = []) {
  const measure = measureLabel(t, query.source, query.measure, fields);
  const what = query.measure !== "count" && query.agg === "avg" ? t(`${K}.averageOf`, { what: measure.toLowerCase() }) : measure;
  return query.groupBy === "none" ? what : t(`${K}.titleBy`, { what, by: groupLabel(t, query.groupBy, fields).toLowerCase() });
}

function timeKey(key: string, groupBy: string, locale: string) {
  if (groupBy === "month") {
    const [year, month] = key.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(locale, { month: "short", year: "2-digit", timeZone: "UTC" });
  }
  if (groupBy === "day") return new Date(`${key}T00:00:00Z`).toLocaleDateString(locale, { day: "2-digit", month: "short", timeZone: "UTC" });
  if (groupBy === "week") return key.replace(/^(\d{4})-W(\d+)$/, (_, year, week) => `S${Number(week)} ${String(year).slice(2)}`);
  if (groupBy === "quarter") return key.replace(/^(\d{4})-Q(\d)$/, (_, year, q) => `T${q} ${String(year).slice(2)}`);
  return key;
}

/** What a bar or slice is called: names come from the server, codes are translated here. */
export function rowLabel(t: TFunction, row: Row, query: WidgetQuery, locale: string) {
  if (row.key === null) return t(`${K}.noValue`);
  if (row.label && row.label !== row.key) return row.label;
  const key = row.key;
  if ((["day", "week", "month", "quarter", "year"] as string[]).includes(query.groupBy)) return timeKey(key, query.groupBy, locale);
  if (query.groupBy === "status" && query.source === "tasks") return statusLabel(t, key);
  if (["billable", "portal", "temperature", "visibility"].includes(query.groupBy)) return t(`${K}.values.${query.groupBy}.${key}`, { defaultValue: key });
  if (key === "true" || key === "false") return t(`${K}.values.boolean.${key}`);
  if (query.groupBy === "status") return t(`${K}.values.status.${key.toLowerCase()}`, { defaultValue: key });
  return row.label ?? key;
}

export function formatValue(value: number | null, unit: Unit, locale: string, currency?: string | null, compact = false) {
  if (value === null || Number.isNaN(value)) return "—";
  const options: Intl.NumberFormatOptions = compact && Math.abs(value) >= 10000 ? { notation: "compact", maximumFractionDigits: 1 } : {};
  if (unit === "money") {
    try {
      return new Intl.NumberFormat(locale, { style: "currency", currency: currency || "BRL", maximumFractionDigits: Math.abs(value) >= 1000 ? 0 : 2, ...options }).format(value);
    } catch {
      return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value);
    }
  }
  if (unit === "hours") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1, ...options }).format(value)} h`;
  if (unit === "percent") return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)}%`;
  return new Intl.NumberFormat(locale, { maximumFractionDigits: unit === "count" ? 0 : 2, ...options }).format(value);
}
