import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { ClipboardList, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorCode, useBriefings, useCreateBriefing, useDeleteBriefing, type FormListItem } from "@/features/briefings/api";
import { TEMPLATE_IDS, templateSteps } from "@/features/briefings/templates";

export default function BriefingsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useBriefings();
  const create = useCreateBriefing();
  const remove = useDeleteBriefing();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("site");
  const [deleting, setDeleting] = useState<FormListItem | null>(null);

  useEffect(() => { document.title = `${t("briefings.title")} - Flowlio`; }, [t]);

  const submit = async () => {
    try {
      const form = await create.mutateAsync({ title: title.trim(), steps: templateSteps(template, t) });
      navigate(`/dashboard/briefings/${form.id}`);
    } catch (error) {
      toast.error(t(errorCode(error) === "TOO_MANY_FORMS" ? "briefings.errors.TOO_MANY_FORMS" : "briefings.errors.generic"));
    }
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    try { await remove.mutateAsync(deleting.id); setDeleting(null); } catch { toast.error(t("briefings.errors.generic")); }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t("briefings.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("briefings.subtitle")}</p>
        </div>
        <Button onClick={() => { setTitle(""); setTemplate("site"); setCreating(true); }}><Plus className="size-4" aria-hidden="true" />{t("briefings.new")}</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("briefings.loading")} /></div>
      ) : isError ? (
        <p role="alert" className="text-sm text-destructive">{t("briefings.loadFailed")}</p>
      ) : !data?.forms.length ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <ClipboardList className="size-8 text-[#1797B9]" aria-hidden="true" />
          <p className="font-medium">{t("briefings.emptyTitle")}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t("briefings.emptyText")}</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.forms.map(form => (
            <li key={form.id} className="relative rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-md">
              <Link to={`/dashboard/briefings/${form.id}`} className="block space-y-2 focus-visible:outline-2 focus-visible:outline-[#1797ba]">
                <span className="flex items-center gap-2 pe-8 font-semibold"><ClipboardList className="size-4 shrink-0 text-[#1797B9]" aria-hidden="true" />{form.title}</span>
                <span className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`rounded-full px-2 py-0.5 font-medium ${form.status === "published" ? "bg-[#008300]/15 text-[#0d4a2c] dark:text-[#7fd68f]" : "bg-muted text-muted-foreground"}`}>{t(`briefings.status.${form.status}`)}</span>
                  <span className="text-muted-foreground">{t("briefings.responseCount", { count: form.responseCount })}</span>
                  {form.newCount > 0 && <span className="rounded-full bg-[#eb6834]/15 px-2 py-0.5 font-medium text-[#8a3a12] dark:text-[#f4a27c]">{t("briefings.newCount", { count: form.newCount })}</span>}
                </span>
              </Link>
              <Button variant="ghost" size="icon" className="absolute end-2 top-2 size-8 text-muted-foreground hover:text-destructive" aria-label={t("briefings.delete", { title: form.title })} onClick={() => setDeleting(form)}>
                <Trash2 className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <form onSubmit={event => { event.preventDefault(); void submit(); }} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{t("briefings.new")}</DialogTitle>
              <DialogDescription>{t("briefings.newHint")}</DialogDescription>
            </DialogHeader>
            <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("briefings.formTitle")}</span>
              <Input required maxLength={200} value={title} placeholder={t("briefings.formTitlePlaceholder")} onChange={event => setTitle(event.target.value)} /></label>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium">{t("briefings.template")}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TEMPLATE_IDS.map(id => (
                  <label key={id} className={`flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-sm ${template === id ? "border-[#1797b9] bg-[#1797b9]/5" : "border-border"}`}>
                    <span className="flex items-center gap-2 font-medium"><input type="radio" name="briefing-template" className="size-4 accent-[#1797b9]" checked={template === id} onChange={() => setTemplate(id)} />{t(`briefings.templates.${id}.title`)}</span>
                    <span className="text-xs text-muted-foreground">{t(`briefings.templates.${id}.description`)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreating(false)}>{t("briefings.cancel")}</Button>
              <Button type="submit" disabled={!title.trim() || create.isPending}>{t("briefings.create")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={value => !value && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("briefings.deleteTitle")}</DialogTitle>
            <DialogDescription>{t("briefings.deleteText", { title: deleting?.title ?? "", count: deleting?.responseCount ?? 0 })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>{t("briefings.cancel")}</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => void confirmDelete()}>{t("briefings.deleteConfirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
