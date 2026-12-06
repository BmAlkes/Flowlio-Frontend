import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, Loader2, Pencil, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useFetchCustomFields } from "@/hooks/usecustomfields";
import { useFetchProjects } from "@/hooks/usefetchprojects";
import { useOrganizationCurrency } from "@/hooks/useOrganizationCurrency";
import { useUser } from "@/providers/user.provider";
import { newWidgetId, useDashboard, useDashboardCatalog, useSaveDashboard, type Dashboard, type Widget } from "@/features/dashboards/api";
import { WidgetCard } from "@/features/dashboards/WidgetCard";
import { WidgetEditor } from "@/features/dashboards/WidgetEditor";

const blankWidget = (): Widget => ({ id: newWidgetId(), title: "", source: "tasks", measure: "count", agg: "sum", groupBy: "status", chart: "bar", size: "md", filters: { period: "all" } });

export default function DashboardBoardPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: session } = useUser();
  const { data: dashboard, isLoading, isError } = useDashboard(id);
  const { data: catalog } = useDashboardCatalog();
  const { data: fieldsResponse } = useFetchCustomFields("task");
  const { data: projectsResponse } = useFetchProjects();
  const { data: currency } = useOrganizationCurrency();
  const save = useSaveDashboard();
  const editing = params.get("edit") === "1" && !!dashboard?.canEdit;
  const [editor, setEditor] = useState<{ widget: Widget; index: number | null } | null>(null);
  const [title, setTitle] = useState("");
  const fields = fieldsResponse?.data ?? [];
  const projects = useMemo(() => (projectsResponse?.data ?? []).map(project => ({ id: project.id, name: project.projectName })), [projectsResponse]);

  useEffect(() => { document.title = `${dashboard?.title ?? t("customDashboards.title")} - Flowlio`; }, [dashboard?.title, t]);
  useEffect(() => { if (dashboard) setTitle(dashboard.title); }, [dashboard]);

  const persist = async (draft: Partial<Pick<Dashboard, "title" | "shared" | "widgets">>) => {
    if (!dashboard) return;
    try { await save.mutateAsync({ id: dashboard.id, draft }); } catch { toast.error(t("customDashboards.saveFailed")); }
  };
  const setEditing = (on: boolean) => setParams(on ? { edit: "1" } : {}, { replace: true });
  const widgets = dashboard?.widgets ?? [];
  const saveWidget = (widget: Widget) => {
    const next = editor?.index === null || editor?.index === undefined ? [...widgets, widget] : widgets.map((item, index) => (index === editor.index ? widget : item));
    setEditor(null);
    void persist({ widgets: next });
  };
  const move = (index: number, step: -1 | 1) => {
    const next = [...widgets];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    void persist({ widgets: next });
  };

  if (isLoading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("customDashboards.loading")} /></div>;
  if (isError || !dashboard) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <p role="alert" className="font-medium">{t("customDashboards.notFound")}</p>
        <Button asChild variant="outline"><Link to="/dashboard/dashboards">{t("customDashboards.back")}</Link></Button>
      </div>
    );
  }
  const isOwner = dashboard.ownerId === session?.user?.id;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="size-9 shrink-0"><Link to="/dashboard/dashboards" aria-label={t("customDashboards.back")}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /></Link></Button>
        {editing ? (
          <form className="min-w-0 flex-1" onSubmit={event => { event.preventDefault(); if (title.trim() && title.trim() !== dashboard.title) void persist({ title: title.trim() }); }}>
            <Input aria-label={t("customDashboards.nameLabel")} className="h-10 max-w-md text-lg font-semibold" maxLength={120} value={title} onChange={event => setTitle(event.target.value)}
              onBlur={() => { if (title.trim() && title.trim() !== dashboard.title) void persist({ title: title.trim() }); }} />
          </form>
        ) : (
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-semibold">{dashboard.title}</h1>
            {!isOwner && <p className="text-xs text-muted-foreground">{t("customDashboards.sharedBy", { who: dashboard.ownerName ?? "—" })}</p>}
          </div>
        )}
        {save.isPending && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-label={t("customDashboards.saving")} />}
        {isOwner && (
          <label className="flex items-center gap-2 text-sm">
            <Users className="size-4 text-muted-foreground" aria-hidden="true" />
            {t("customDashboards.shareWithTeam")}
            <Switch checked={dashboard.shared} onCheckedChange={shared => void persist({ shared })} />
          </label>
        )}
        {dashboard.canEdit && (editing ? (
          <>
            <Button variant="outline" onClick={() => setEditor({ widget: blankWidget(), index: null })} disabled={widgets.length >= 24}><Plus className="size-4" aria-hidden="true" />{t("customDashboards.addWidget")}</Button>
            <Button onClick={() => setEditing(false)}><Check className="size-4" aria-hidden="true" />{t("customDashboards.done")}</Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="size-4" aria-hidden="true" />{t("customDashboards.edit")}</Button>
        ))}
      </div>
      {dashboard.shared && <p className="text-xs text-muted-foreground">{t("customDashboards.sharedNote")}</p>}

      {!widgets.length ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <p className="font-medium">{t("customDashboards.noWidgets")}</p>
          {dashboard.canEdit && <Button onClick={() => { setEditing(true); setEditor({ widget: blankWidget(), index: null }); }}><Plus className="size-4" aria-hidden="true" />{t("customDashboards.addWidget")}</Button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {widgets.map((widget, index) => (
            <WidgetCard key={widget.id} widget={widget} fields={fields} currency={currency?.currencyCode} editing={editing} first={index === 0} last={index === widgets.length - 1}
              onEdit={() => setEditor({ widget, index })} onRemove={() => void persist({ widgets: widgets.filter((_, position) => position !== index) })} onMove={step => move(index, step)} />
          ))}
        </div>
      )}

      {editor && catalog && (
        <WidgetEditor initial={editor.widget} catalog={catalog} fields={fields} projects={projects} currency={currency?.currencyCode} onSave={saveWidget} onClose={() => setEditor(null)} />
      )}
    </div>
  );
}
