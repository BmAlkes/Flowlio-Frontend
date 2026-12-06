import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Chart, QueryResult, WidgetQuery } from "./api";
import { formatValue, OTHER_COLOR, rowLabel, SERIES_COLORS } from "./labels";

export type Point = { key: string | null; name: string; value: number };

const MAX_SLICES = 7;
const axis = { fontSize: 12, fill: "var(--muted-foreground)" };
const hash = (text: string) => [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);

/**
 * Colors follow the entity (its key), not its rank, so a filter that removes a slice does not repaint the others.
 * Keys pick a slot by hash; a taken slot moves to the next free one, in key order so the result is stable.
 */
export function colorsFor(points: Point[]) {
  const taken = new Set<number>();
  const colors = new Map<string, string>();
  for (const point of [...points].sort((a, b) => String(a.key).localeCompare(String(b.key)))) {
    if (point.key === "__other") { colors.set(point.key, OTHER_COLOR); continue; }
    let slot = hash(String(point.key)) % SERIES_COLORS.length;
    for (let tries = 0; taken.has(slot) && tries < SERIES_COLORS.length; tries++) slot = (slot + 1) % SERIES_COLORS.length;
    taken.add(slot);
    colors.set(String(point.key), SERIES_COLORS[slot]);
  }
  return colors;
}

/** Slices beyond the seventh fold into one "Others" slice; a pie never gets a ninth hue. */
export function foldOthers(points: Point[], otherLabel: string) {
  if (points.length <= MAX_SLICES + 1) return points;
  const rest = points.slice(MAX_SLICES).reduce((sum, point) => sum + point.value, 0);
  return [...points.slice(0, MAX_SLICES), { key: "__other", name: otherLabel, value: rest }];
}

export function total(result: QueryResult | undefined, agg: WidgetQuery["agg"]) {
  if (!result?.rows.length) return 0;
  if (agg === "avg" && result.rows.length === 1) return result.rows[0].value ?? 0;
  return result.rows.reduce((sum, row) => sum + (row.value ?? 0), 0);
}

export function WidgetChart({ query, chart, result, currency, height = 240 }: { query: WidgetQuery; chart: Chart; result: QueryResult; currency?: string | null; height?: number }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const points = useMemo<Point[]>(
    () => result.rows.map(row => ({ key: row.key, name: rowLabel(t, row, query, locale), value: row.value ?? 0 })),
    [result.rows, t, query, locale],
  );
  const format = (value: number, compact = false) => formatValue(value, result.unit, locale, currency, compact);
  const rtl = i18n.dir() === "rtl";

  if (chart === "number") {
    const value = total(result, query.agg);
    return (
      <div className="flex h-full min-h-24 flex-col justify-center">
        <span className="text-4xl font-semibold tabular-nums tracking-tight">{format(value)}</span>
      </div>
    );
  }

  if (!points.length) return <p className="flex min-h-32 items-center justify-center text-sm text-muted-foreground">{t("customDashboards.empty")}</p>;

  if (chart === "table") return <DataTable points={points} format={format} />;

  const tooltip = (
    <Tooltip
      cursor={{ fill: "var(--muted)", opacity: 0.5 }}
      contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" }}
      formatter={(value: number) => [format(value), ""]}
      separator=""
    />
  );

  if (chart === "pie") {
    const slices = foldOthers(points, t("customDashboards.others"));
    const colors = colorsFor(slices);
    const sum = slices.reduce((acc, point) => acc + point.value, 0) || 1;
    return (
      <div className="flex flex-wrap items-center gap-4">
        <div className="h-44 w-44 shrink-0" aria-hidden="true">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="100%" paddingAngle={1} stroke="var(--card)" strokeWidth={2} isAnimationActive={false}>
                {slices.map(point => <Cell key={String(point.key)} fill={colors.get(String(point.key))} />)}
              </Pie>
              {tooltip}
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="min-w-40 flex-1 space-y-1.5 text-sm" aria-label={t("customDashboards.legend")}>
          {slices.map(point => (
            <li key={String(point.key)} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: colors.get(String(point.key)) }} aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{point.name}</span>
              <span className="tabular-nums text-muted-foreground">{format(point.value, true)}</span>
              <span className="w-10 text-end tabular-nums text-muted-foreground">{Math.round((point.value / sum) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (chart === "line") {
    return (
      <div style={{ height }} role="img" aria-label={t("customDashboards.chartAria", { count: points.length })}>
        <ResponsiveContainer>
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={{ stroke: "var(--border)" }} reversed={rtl} minTickGap={12} />
            <YAxis tick={axis} tickLine={false} axisLine={false} width={56} tickFormatter={value => format(value, true)} orientation={rtl ? "right" : "left"} />
            <Tooltip
              contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--popover-foreground)" }}
              formatter={(value: number) => [format(value), ""]} separator=""
            />
            <Line type="monotone" dataKey="value" stroke={SERIES_COLORS[0]} strokeWidth={2} dot={points.length <= 24 ? { r: 4, strokeWidth: 2, stroke: "var(--card)", fill: SERIES_COLORS[0] } : false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const horizontal = chart === "bar";
  const barHeight = horizontal ? Math.max(height, points.length * 30 + 24) : height;
  return (
    <div style={{ height: barHeight }} role="img" aria-label={t("customDashboards.chartAria", { count: points.length })}>
      <ResponsiveContainer>
        <BarChart data={points} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 8, right: 12, bottom: 0, left: 0 }} barCategoryGap={horizontal ? 6 : "20%"}>
          <CartesianGrid horizontal={!horizontal} vertical={horizontal} stroke="var(--border)" />
          {horizontal ? (
            <>
              <XAxis type="number" tick={axis} tickLine={false} axisLine={false} tickFormatter={value => format(value, true)} reversed={rtl} />
              <YAxis type="category" dataKey="name" tick={axis} tickLine={false} axisLine={false} width={110} orientation={rtl ? "right" : "left"} />
            </>
          ) : (
            <>
              <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={{ stroke: "var(--border)" }} reversed={rtl} minTickGap={8} />
              <YAxis tick={axis} tickLine={false} axisLine={false} width={56} tickFormatter={value => format(value, true)} orientation={rtl ? "right" : "left"} />
            </>
          )}
          {tooltip}
          <Bar dataKey="value" fill={SERIES_COLORS[0]} radius={horizontal ? (rtl ? [4, 0, 0, 4] : [0, 4, 4, 0]) : [4, 4, 0, 0]} maxBarSize={horizontal ? 22 : 40} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DataTable({ points, format }: { points: Point[]; format: (value: number) => string }) {
  const { t } = useTranslation();
  return (
    <div className="max-h-72 overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-card text-start text-xs text-muted-foreground">
          <tr><th className="py-1.5 text-start font-medium">{t("customDashboards.item")}</th><th className="py-1.5 text-end font-medium">{t("customDashboards.value")}</th></tr>
        </thead>
        <tbody>
          {points.map(point => (
            <tr key={String(point.key)} className="border-t border-border">
              <td className="py-1.5 pe-3">{point.name}</td>
              <td className="py-1.5 text-end tabular-nums">{format(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
