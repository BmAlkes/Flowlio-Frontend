import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight, Loader2, Pencil, Table2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CustomFieldDefinition } from "@/hooks/usecustomfields";
import { useWidgetData, type Widget } from "./api";
import { autoTitle, formatValue, rowLabel } from "./labels";
import { DataTable, WidgetChart } from "./WidgetChart";

const SPAN = { sm: "md:col-span-1", md: "md:col-span-1 xl:col-span-2", lg: "md:col-span-2 xl:col-span-4" } as const;

export function periodText(t: (key: string) => string, widget: Widget) {
  return t(`customDashboards.periods.${widget.filters?.period ?? "all"}`);
}

export function WidgetCard({ widget, fields, currency, editing, first, last, onEdit, onRemove, onMove }: {
  widget: Widget; fields: CustomFieldDefinition[]; currency?: string | null; editing: boolean; first: boolean; last: boolean;
  onEdit: () => void; onRemove: () => void; onMove: (step: -1 | 1) => void;
}) {
  const { t, i18n } = useTranslation();
  const { data, isLoading, isError, isFetching } = useWidgetData(widget);
  const [asTable, setAsTable] = useState(false);
  const title = widget.title || autoTitle(t, widget, fields);
  const canTable = widget.chart !== "number" && widget.chart !== "table";

  return (
    <section aria-label={title} className={`flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4 ${SPAN[widget.size] ?? SPAN.md}`}>
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <p className="text-xs text-muted-foreground">{periodText(t, widget)}{isFetching && !isLoading ? " · …" : ""}</p>
        </div>
        {canTable && !editing && (
          <Button variant="ghost" size="icon" className="size-8" aria-pressed={asTable} aria-label={t("customDashboards.showTable")} onClick={() => setAsTable(value => !value)}>
            <Table2 className="size-4" aria-hidden="true" />
          </Button>
        )}
        {editing && (
          <div className="flex shrink-0 items-center">
            <Button variant="ghost" size="icon" className="size-8" disabled={first} aria-label={t("customDashboards.moveBack")} onClick={() => onMove(-1)}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon" className="size-8" disabled={last} aria-label={t("customDashboards.moveForward")} onClick={() => onMove(1)}><ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon" className="size-8" aria-label={t("customDashboards.editWidget", { title })} onClick={onEdit}><Pencil className="size-4" aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon" className="size-8 hover:text-destructive" aria-label={t("customDashboards.removeWidget", { title })} onClick={onRemove}><Trash2 className="size-4" aria-hidden="true" /></Button>
          </div>
        )}
      </header>
      <div className="min-h-0 flex-1">
        {isLoading ? (
          <div className="flex min-h-32 items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" aria-label={t("customDashboards.loading")} /></div>
        ) : isError || !data ? (
          <p role="alert" className="flex min-h-32 items-center justify-center text-center text-sm text-destructive">{t("customDashboards.widgetFailed")}</p>
        ) : asTable && canTable ? (
          <DataTable
            points={data.rows.map(row => ({ key: row.key, name: rowLabel(t, row, widget, i18n.language), value: row.value ?? 0 }))}
            format={value => formatValue(value, data.unit, i18n.language, currency)}
          />
        ) : (
          <WidgetChart query={widget} chart={widget.chart} result={data} currency={currency} />
        )}
        {data?.truncated && <p className="mt-2 text-xs text-muted-foreground">{t("customDashboards.truncated")}</p>}
      </div>
    </section>
  );
}
