import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEditRun, useRun, useSendRun, useSkipRun } from "./api";
import { EmailFrame } from "./ConfigPanel";

/** A prepared week waiting for review: edit Lio's paragraph, send now or skip the week. */
export function ReviewDialog({ runId, onClose }: { runId: string | null; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const run = useRun(runId);
  const edit = useEditRun();
  const skip = useSkipRun();
  const send = useSendRun();
  const [summary, setSummary] = useState("");
  useEffect(() => { if (run.data) setSummary(run.data.summary); }, [run.data]);
  const draft = run.data?.status === "draft";
  const busy = edit.isPending || skip.isPending || send.isPending;
  const when = (value: string) => new Date(value).toLocaleString(i18n.language, { weekday: "long", hour: "2-digit", minute: "2-digit" });

  const act = async (action: "save" | "send" | "skip") => {
    if (!runId) return;
    try {
      if (summary !== run.data?.summary) await edit.mutateAsync({ id: runId, summary });
      if (action === "send") { await send.mutateAsync(runId); toast.success(t("clientReports.runSent")); onClose(); }
      else if (action === "skip") { await skip.mutateAsync(runId); toast.success(t("clientReports.runSkipped")); onClose(); }
      else toast.success(t("clientReports.runSaved"));
    } catch {
      toast.error(t("clientReports.errors.generic"));
    }
  };

  return (
    <Dialog open={!!runId} onOpenChange={value => !value && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{run.data?.subject ?? t("clientReports.reviewTitle")}</DialogTitle>
          <DialogDescription>
            {run.data ? (draft ? t("clientReports.reviewWhen", { when: when(run.data.sendAt), to: run.data.recipients.join(", ") }) : t(`clientReports.runStatus.${run.data.status}`)) : ""}
          </DialogDescription>
        </DialogHeader>
        {run.isLoading ? <div className="flex justify-center py-10"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("clientReports.loading")} /></div>
          : run.isError || !run.data ? <p role="alert" className="text-sm text-muted-foreground">{t("clientReports.runNotFound")}</p>
          : (
            <div className="space-y-3">
              {draft && (
                <label className="flex flex-col gap-1 text-sm font-medium">{t("clientReports.summaryLabel")}
                  <textarea className="min-h-24 rounded-md border border-border bg-background p-3 text-sm font-normal" maxLength={3000} value={summary} onChange={event => setSummary(event.target.value)} />
                  <span className="text-xs font-normal text-muted-foreground">{t("clientReports.summaryHint")}</span>
                </label>
              )}
              <EmailFrame html={run.data.html} title={t("clientReports.preview")} />
            </div>
          )}
        {draft && (
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => void act("skip")}>{t("clientReports.skip")}</Button>
            <Button variant="outline" disabled={busy || summary === run.data?.summary} onClick={() => void act("save")}>{t("clientReports.saveSummary")}</Button>
            <Button className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={busy} onClick={() => void act("send")}>{t("clientReports.sendNow")}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
