import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isDone, outlineOf, taskIdsOf, useDocVersions, useRestoreVersion, type Doc, type DocVersion } from "./api";

/** "On this page", the tasks the page mentions and, for the team, earlier versions. */
export function DocSidebar({ doc, showHistory, onRestored }: { doc: Doc; showHistory: boolean; onRestored: (doc: Doc) => void }) {
  const { t, i18n } = useTranslation();
  const outline = outlineOf(doc.content);
  const ids = taskIdsOf(doc.content);
  const known = ids.map(id => doc.tasks.find(task => task.id === id)).filter(Boolean) as Doc["tasks"];
  const done = known.filter(task => isDone(task.status)).length;
  const versions = useDocVersions(doc.id, showHistory);
  const restore = useRestoreVersion();
  const [confirm, setConfirm] = useState<DocVersion | null>(null);
  const when = (value: string) => new Date(value).toLocaleString(i18n.language, { dateStyle: "short", timeStyle: "short" });

  const jump = (index: number) => {
    const headings = document.querySelectorAll(".doc-body h2, .doc-body h3");
    headings[index]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const doRestore = async () => {
    if (!confirm) return;
    try {
      const restored = await restore.mutateAsync({ id: doc.id, versionId: confirm.id, revision: doc.revision });
      onRestored(restored);
      toast.success(t("projectDocs.restored"));
      setConfirm(null);
    } catch {
      toast.error(t("projectDocs.errors.restoreFailed"));
    }
  };

  return (
    <aside aria-label={t("projectDocs.aboutPage")} className="space-y-3">
      {outline.length > 0 && (
        <section className="space-y-1 rounded-xl border border-border bg-card p-4 text-sm">
          <h2 className="mb-1 font-semibold">{t("projectDocs.onThisPage")}</h2>
          {outline.map((item, index) => (
            <button key={index} type="button" className={`block w-full truncate text-start text-[#0f6f8a] hover:underline dark:text-[#7fd0e6] ${item.level === 3 ? "ps-3" : ""}`} onClick={() => jump(index)}>{item.text}</button>
          ))}
        </section>
      )}
      {known.length > 0 && (
        <section className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm">
          <h2 className="font-semibold">{t("projectDocs.linkedTasks")}</h2>
          <p className="text-muted-foreground">{t("projectDocs.linkedCount", { count: known.length, done })}</p>
          <div role="progressbar" aria-label={t("projectDocs.linkedTasks")} aria-valuenow={Math.round((done / known.length) * 100)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-muted">
            <div className="h-full rounded-full bg-[#1797b9]" style={{ width: `${(done / known.length) * 100}%` }} />
          </div>
        </section>
      )}
      {showHistory && (
        <section className="space-y-1.5 rounded-xl border border-border bg-card p-4 text-sm">
          <h2 className="mb-1 font-semibold">{t("projectDocs.history")}</h2>
          <p className="text-muted-foreground">{t("projectDocs.lastEdit", { when: when(doc.updatedAt), who: doc.updatedByName ?? "—" })}</p>
          {(versions.data ?? []).slice(0, 8).map(version => (
            <div key={version.id} className="flex items-center justify-between gap-2">
              <span className="truncate text-muted-foreground">{when(version.createdAt)} · {version.authorName ?? "—"}</span>
              <Button type="button" variant="ghost" size="sm" className="h-7 shrink-0" onClick={() => setConfirm(version)}>{t("projectDocs.restore")}</Button>
            </div>
          ))}
          {versions.data && !versions.data.length && <p className="text-muted-foreground">{t("projectDocs.noVersions")}</p>}
        </section>
      )}

      <Dialog open={!!confirm} onOpenChange={value => !value && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("projectDocs.restoreTitle")}</DialogTitle>
            <DialogDescription>{t("projectDocs.restoreText", { when: confirm ? when(confirm.createdAt) : "" })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>{t("projectDocs.cancel")}</Button>
            <Button disabled={restore.isPending} onClick={() => void doRestore()}>{t("projectDocs.restore")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
