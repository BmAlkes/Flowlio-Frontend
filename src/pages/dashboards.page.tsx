import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { BarChart3, Loader2, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useUser } from "@/providers/user.provider";
import { useDashboardCatalog, useDashboards, useDeleteDashboard, useSaveDashboard, type Dashboard } from "@/features/dashboards/api";
import { availableTemplates } from "@/features/dashboards/templates";

export default function DashboardsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { data: session } = useUser();
  const canCreate = ["superadmin", "subadmin", "user", "operator"].includes(session?.user?.role ?? "");
  const { data: dashboards, isLoading, isError } = useDashboards();
  const { data: catalog } = useDashboardCatalog();
  const save = useSaveDashboard();
  const remove = useDeleteDashboard();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("delivery");
  const [deleting, setDeleting] = useState<Dashboard | null>(null);
  const templates = availableTemplates(catalog);

  useEffect(() => { document.title = `${t("customDashboards.title")} - Flowlio`; }, [t]);

  const submit = async () => {
    const chosen = templates.find(item => item.id === template) ?? templates[0];
    try {
      const dashboard = await save.mutateAsync({ draft: { title: title.trim(), widgets: chosen?.widgets() ?? [] } });
      navigate(`/dashboard/dashboards/${dashboard.id}${chosen?.id === "blank" ? "?edit=1" : ""}`);
    } catch {
      toast.error(t("customDashboards.createFailed"));
    }
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    try { await remove.mutateAsync(deleting.id); setDeleting(null); } catch { toast.error(t("customDashboards.deleteFailed")); }
  };
  const when = (value: string) => new Date(value).toLocaleDateString(i18n.language, { dateStyle: "medium" });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("customDashboards.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("customDashboards.subtitle")}</p>
        </div>
        {canCreate && <Button onClick={() => { setTitle(""); setTemplate(templates.some(item => item.id === "delivery") ? "delivery" : "blank"); setCreating(true); }}><Plus className="size-4" aria-hidden="true" />{t("customDashboards.new")}</Button>}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("customDashboards.loading")} /></div>
      ) : isError ? (
        <p role="alert" className="text-sm text-destructive">{t("customDashboards.loadFailed")}</p>
      ) : !dashboards?.length ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <BarChart3 className="size-8 text-[#1797B9]" aria-hidden="true" />
          <p className="font-medium">{t("customDashboards.emptyTitle")}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t("customDashboards.emptyText")}</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {dashboards.map(dashboard => (
            <li key={dashboard.id} className="relative rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-md">
              <Link to={`/dashboard/dashboards/${dashboard.id}`} className="block space-y-2 focus-visible:outline-2 focus-visible:outline-[#1797ba]">
                <span className="flex items-center gap-2 pe-8 font-semibold"><BarChart3 className="size-4 shrink-0 text-[#1797B9]" aria-hidden="true" />{dashboard.title}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {t("customDashboards.widgetCount", { count: dashboard.widgets.length })}
                  {dashboard.shared && <span className="inline-flex items-center gap-1 rounded-full bg-[#1797B9]/10 px-2 py-0.5 text-[#11718c] dark:text-[#55bdd9]"><Users className="size-3" aria-hidden="true" />{t("customDashboards.sharedBadge")}</span>}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {dashboard.ownerId === session?.user?.id ? t("customDashboards.updatedMine", { when: when(dashboard.updatedAt) }) : t("customDashboards.updatedBy", { when: when(dashboard.updatedAt), who: dashboard.ownerName ?? "—" })}
                </span>
              </Link>
              {dashboard.canDelete && (
                <Button variant="ghost" size="icon" className="absolute end-2 top-2 size-8 text-muted-foreground hover:text-destructive" aria-label={t("customDashboards.delete", { title: dashboard.title })} onClick={() => setDeleting(dashboard)}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {creating && (
        <Dialog open onOpenChange={setCreating}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("customDashboards.new")}</DialogTitle>
              <DialogDescription>{t("customDashboards.newHint")}</DialogDescription>
            </DialogHeader>
            <form className="space-y-4" onSubmit={event => { event.preventDefault(); void submit(); }}>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">{t("customDashboards.nameLabel")}</span>
                <Input autoFocus required maxLength={120} value={title} placeholder={t("customDashboards.namePlaceholder")} onChange={event => setTitle(event.target.value)} />
              </label>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("customDashboards.startFrom")}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {templates.map(item => (
                    <label key={item.id} className={`flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-sm ${template === item.id ? "border-[#1797b9] bg-[#1797b9]/10" : "border-border hover:bg-muted"}`}>
                      <span className="flex items-center gap-2 font-medium">
                        <input type="radio" name="template" className="accent-[#1797b9]" checked={template === item.id} onChange={() => setTemplate(item.id)} />
                        {t(`customDashboards.templates.${item.id}.name`)}
                      </span>
                      <span className="text-xs text-muted-foreground">{t(`customDashboards.templates.${item.id}.text`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreating(false)}>{t("customDashboards.cancel")}</Button>
                <Button type="submit" disabled={!title.trim() || save.isPending}>{save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{t("customDashboards.create")}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {deleting && (
        <Dialog open onOpenChange={open => { if (!open) setDeleting(null); }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("customDashboards.deleteTitle")}</DialogTitle>
              <DialogDescription>{t("customDashboards.deleteText", { title: deleting.title })}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleting(null)}>{t("customDashboards.cancel")}</Button>
              <Button variant="destructive" disabled={remove.isPending} onClick={() => void confirmDelete()}>{t("customDashboards.deleteConfirm")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
