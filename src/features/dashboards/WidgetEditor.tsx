import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BarChart3, ChartColumn, Hash, Loader2, PieChart, Table2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CustomFieldDefinition } from "@/hooks/usecustomfields";
import { CHARTS, PERIODS, TIME_GROUPS, useWidgetData, type Catalog, type Chart, type Source, type Widget } from "./api";
import { autoTitle, groupLabel, measureLabel } from "./labels";
import { WidgetChart } from "./WidgetChart";

const NUMERIC = ["number", "currency", "rating", "progress"];
const GROUPABLE = ["select", "boolean", "rating", "person", "text"];
const CHART_ICONS: Record<Chart, ReactNode> = {
  bar: <BarChart3 className="size-4" aria-hidden="true" />, column: <ChartColumn className="size-4" aria-hidden="true" />,
  pie: <PieChart className="size-4" aria-hidden="true" />, line: <TrendingUp className="size-4" aria-hidden="true" />,
  number: <Hash className="size-4" aria-hidden="true" />, table: <Table2 className="size-4" aria-hidden="true" />,
};
const isTime = (groupBy: string) => (TIME_GROUPS as readonly string[]).includes(groupBy);
const selectClass = "h-9 w-full rounded-md border border-border bg-background px-2 text-sm";

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{label}</span>{children}</label>;
}

/** Keeps a widget consistent after one choice changes: a big number has no grouping, a pie is not a time series. */
export function normalizeWidget(widget: Widget, catalog: Catalog): Widget {
  const source = catalog[widget.source];
  if (!source) return widget;
  const next = { ...widget, filters: { ...widget.filters } };
  if (!source.measures.includes(next.measure) && !next.measure.startsWith("field:")) next.measure = "count";
  if (!source.groups.includes(next.groupBy) && !next.groupBy.startsWith("field:")) next.groupBy = "none";
  if (next.chart === "number") next.groupBy = "none";
  else if (next.groupBy === "none") next.chart = "number";
  if (isTime(next.groupBy) && next.chart === "pie") next.chart = "column";
  if (next.dateField && !source.dates.includes(next.dateField)) delete next.dateField;
  if (!source.filters.project) delete next.filters.projectId;
  if (!source.filters.assignee) delete next.filters.assignee;
  if (!source.filters.status) delete next.filters.status;
  return next;
}

export function WidgetEditor({ initial, catalog, fields, projects, currency, onSave, onClose }: {
  initial: Widget; catalog: Catalog; fields: CustomFieldDefinition[]; projects: { id: string; name: string }[]; currency?: string | null;
  onSave: (widget: Widget) => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [widget, setWidget] = useState<Widget>(() => normalizeWidget(initial, catalog));
  const source = catalog[widget.source];
  const preview = useWidgetData(widget, !!source);
  const update = (patch: Partial<Widget>) => setWidget(current => normalizeWidget({ ...current, ...patch }, catalog));
  const setFilters = (patch: Partial<Widget["filters"]>) => setWidget(current => ({ ...current, filters: { ...current.filters, ...patch } }));
  const taskFields = source?.customFields ? fields : [];
  const measures = [...(source?.measures ?? []), ...taskFields.filter(field => NUMERIC.includes(field.type)).map(field => `field:${field.id}`)];
  const groups = (source?.groups ?? []).filter(group => !isTime(group)).concat(taskFields.filter(field => GROUPABLE.includes(field.type)).map(field => `field:${field.id}`));
  const timeGroups = (source?.groups ?? []).filter(isTime);

  const changeSource = (next: Source) => {
    const target = catalog[next];
    setWidget(current => normalizeWidget({ ...current, source: next, measure: "count", groupBy: target?.groups.includes("status") ? "status" : "none", chart: current.chart === "number" ? "bar" : current.chart, dateField: undefined, filters: { period: current.filters.period } }, catalog));
  };

  return (
    <Dialog open onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t(initial.title || initial.measure !== "count" || initial.groupBy !== "none" ? "customDashboards.editor.edit" : "customDashboards.editor.add")}</DialogTitle>
          <DialogDescription>{t("customDashboards.editor.hint")}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); onSave(widget); }} id="widget-editor">
            <Labeled label={t("customDashboards.editor.title")}>
              <Input maxLength={120} value={widget.title} placeholder={autoTitle(t, widget, fields)} onChange={event => setWidget(current => ({ ...current, title: event.target.value }))} />
            </Labeled>
            <Labeled label={t("customDashboards.editor.source")}>
              <select className={selectClass} value={widget.source} onChange={event => changeSource(event.target.value as Source)}>
                {Object.keys(catalog).map(key => <option key={key} value={key}>{t(`customDashboards.sources.${key}`)}</option>)}
              </select>
            </Labeled>
            <div className="grid grid-cols-2 gap-3">
              <Labeled label={t("customDashboards.editor.measure")}>
                <select className={selectClass} value={widget.measure} onChange={event => update({ measure: event.target.value })}>
                  {measures.map(measure => <option key={measure} value={measure}>{measureLabel(t, widget.source, measure, fields)}</option>)}
                </select>
              </Labeled>
              {widget.measure !== "count" && (
                <Labeled label={t("customDashboards.editor.agg")}>
                  <select className={selectClass} value={widget.agg} onChange={event => update({ agg: event.target.value as Widget["agg"] })}>
                    <option value="sum">{t("customDashboards.agg.sum")}</option>
                    <option value="avg">{t("customDashboards.agg.avg")}</option>
                  </select>
                </Labeled>
              )}
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">{t("customDashboards.editor.chart")}</legend>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {CHARTS.map(chart => (
                  <button key={chart} type="button" aria-pressed={widget.chart === chart} onClick={() => update({ chart, groupBy: chart === "number" ? "none" : widget.groupBy === "none" ? (groups[0] ?? timeGroups[0] ?? "none") : widget.groupBy })}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-xs transition-colors ${widget.chart === chart ? "border-[#1797b9] bg-[#1797b9]/10 font-semibold text-[#11718c] dark:text-[#55bdd9]" : "border-border hover:bg-muted"}`}>
                    {CHART_ICONS[chart]}{t(`customDashboards.charts.${chart}`)}
                  </button>
                ))}
              </div>
            </fieldset>
            {widget.chart !== "number" && (
              <Labeled label={t("customDashboards.editor.groupBy")}>
                <select className={selectClass} value={widget.groupBy} onChange={event => update({ groupBy: event.target.value })}>
                  <optgroup label={t("customDashboards.editor.byCategory")}>
                    {groups.filter(group => group !== "none").map(group => <option key={group} value={group}>{groupLabel(t, group, fields)}</option>)}
                  </optgroup>
                  <optgroup label={t("customDashboards.editor.byTime")}>
                    {timeGroups.map(group => <option key={group} value={group}>{groupLabel(t, group, fields)}</option>)}
                  </optgroup>
                </select>
              </Labeled>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Labeled label={t("customDashboards.editor.period")}>
                <select className={selectClass} value={widget.filters.period} onChange={event => setFilters({ period: event.target.value as Widget["filters"]["period"] })}>
                  {PERIODS.map(period => <option key={period} value={period}>{t(`customDashboards.periods.${period}`)}</option>)}
                </select>
              </Labeled>
              {(source?.dates.length ?? 0) > 1 && (widget.filters.period !== "all" || isTime(widget.groupBy)) && (
                <Labeled label={t("customDashboards.editor.dateField")}>
                  <select className={selectClass} value={widget.dateField ?? source!.dates[0]} onChange={event => update({ dateField: event.target.value })}>
                    {source!.dates.map(date => <option key={date} value={date}>{t(`customDashboards.dates.${date}`)}</option>)}
                  </select>
                </Labeled>
              )}
            </div>
            {source?.filters.project && (
              <Labeled label={t("customDashboards.editor.project")}>
                <select className={selectClass} value={widget.filters.projectId ?? ""} onChange={event => setFilters({ projectId: event.target.value || undefined })}>
                  <option value="">{t("customDashboards.editor.allProjects")}</option>
                  {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
                </select>
              </Labeled>
            )}
            {source?.filters.assignee && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-[#1797b9]" checked={widget.filters.assignee === "me"} onChange={event => setFilters({ assignee: event.target.checked ? "me" : undefined })} />
                {t(`customDashboards.editor.onlyMine.${widget.source}`, { defaultValue: t("customDashboards.editor.onlyMine.default") })}
              </label>
            )}
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">{t("customDashboards.editor.size")}</legend>
              <div className="flex gap-1.5">
                {(["sm", "md", "lg"] as const).map(size => (
                  <button key={size} type="button" aria-pressed={widget.size === size} onClick={() => setWidget(current => ({ ...current, size }))}
                    className={`flex-1 rounded-lg border px-2 py-1.5 text-xs ${widget.size === size ? "border-[#1797b9] bg-[#1797b9]/10 font-semibold text-[#11718c] dark:text-[#55bdd9]" : "border-border hover:bg-muted"}`}>
                    {t(`customDashboards.sizes.${size}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          </form>
          <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-muted/30 p-4" aria-live="polite">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("customDashboards.editor.preview")}</span>
            <h3 className="text-sm font-semibold">{widget.title || autoTitle(t, widget, fields)}</h3>
            {preview.isLoading ? <div className="flex min-h-40 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" aria-label={t("customDashboards.loading")} /></div>
              : preview.isError || !preview.data ? <p role="alert" className="text-sm text-destructive">{t("customDashboards.widgetFailed")}</p>
              : <WidgetChart query={widget} chart={widget.chart} result={preview.data} currency={currency} />}
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t("customDashboards.cancel")}</Button>
          <Button type="submit" form="widget-editor">{t("customDashboards.editor.save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
