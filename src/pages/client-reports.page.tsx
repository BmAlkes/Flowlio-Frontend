import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useReportsOverview, type ProjectRow } from "@/features/client-reports/api";
import { ConfigPanel } from "@/features/client-reports/ConfigPanel";
import { ReviewDialog } from "@/features/client-reports/ReviewDialog";

const STATUS_CLASS: Record<string, string> = {
  sent: "bg-[#008300]/15 text-[#0d4a2c] dark:text-[#7fd68f]",
  draft: "bg-[#eb6834]/15 text-[#8a3a12] dark:text-[#f4a27c]",
  off: "bg-muted text-muted-foreground",
};

export default function ClientReportsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const overview = useReportsOverview();
  const projects = overview.data?.projects ?? [];
  const selectedId = params.get("project") ?? projects.find(row => row.report?.enabled)?.projectId ?? projects[0]?.projectId ?? null;
  const selected = projects.find(row => row.projectId === selectedId) ?? null;
  const runId = params.get("run");
  useEffect(() => { document.title = `${t("clientReports.title")} - Flowlio`; }, [t]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const weekday = (day: number) => new Date(Date.UTC(2026, 10, 1 + day)).toLocaleDateString(i18n.language, { weekday: "short", timeZone: "UTC" });
  const status = (row: ProjectRow) => {
    if (!row.report?.enabled) return { key: "off", label: t("clientReports.status.off") };
    if (row.lastRun?.status === "draft") return { key: "draft", label: t("clientReports.status.review", { when: new Date(row.lastRun.sendAt).toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" }) }) };
    if (row.report.lastSentAt) return { key: "sent", label: t("clientReports.status.sent", { when: new Date(row.report.lastSentAt).toLocaleDateString(i18n.language, { day: "2-digit", month: "2-digit" }) }) };
    return { key: "off", label: t("clientReports.status.waiting") };
  };

  return (
    <div className="space-y-5">
      <div className="max-w-3xl">
        <h1 className="text-2xl font-semibold">{t("clientReports.title")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("clientReports.subtitle")}</p>
      </div>

      {!!overview.data?.drafts.length && (
        <section aria-label={t("clientReports.waitingReview")} className="space-y-2 rounded-xl border border-[#eb6834]/40 bg-[#eb6834]/10 p-4">
          <h2 className="text-sm font-semibold text-[#8a3a12] dark:text-[#f4a27c]">{t("clientReports.waitingReview")}</h2>
          {overview.data.drafts.map(draft => (
            <div key={draft.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{draft.projectName} · {t("clientReports.goesAt", { when: new Date(draft.sendAt).toLocaleString(i18n.language, { weekday: "short", hour: "2-digit", minute: "2-digit" }) })}</span>
              <Button size="sm" variant="outline" onClick={() => setParam("run", draft.id)}>{t("clientReports.reviewNow")}</Button>
            </div>
          ))}
        </section>
      )}

      {overview.isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("clientReports.loading")} /></div>
      ) : overview.isError ? (
        <p role="alert" className="text-sm text-destructive">{t("clientReports.loadFailed")}</p>
      ) : !projects.length ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-16 text-center">
          <Mail className="size-8 text-[#1797B9]" aria-hidden="true" />
          <p className="font-medium">{t("clientReports.emptyTitle")}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t("clientReports.emptyText")}</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-start gap-6">
          <div className="min-w-0 flex-[999_1_32rem] overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">{t("clientReports.projects")}</caption>
              <thead>
                <tr className="text-start text-xs uppercase tracking-wide text-muted-foreground">
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("clientReports.columns.project")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("clientReports.columns.when")}</th>
                  <th scope="col" className="px-4 py-3 text-start font-semibold">{t("clientReports.columns.status")}</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(row => {
                  const current = status(row);
                  const active = row.projectId === selectedId;
                  return (
                    <tr key={row.projectId} className={`border-t border-border ${active ? "bg-[#1797b9]/10" : ""}`}>
                      <td className="px-4 py-3">
                        <button type="button" className="text-start" aria-current={active ? "true" : undefined} onClick={() => setParam("project", row.projectId)}>
                          <span className="block font-semibold hover:underline">{row.projectName}</span>
                          <span className="block text-xs text-muted-foreground">{row.clientName ?? "—"}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{row.report?.enabled ? `${weekday(row.report.weekday)}, ${String(row.report.hour).padStart(2, "0")}:00` : "—"}</td>
                      <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[current.key]}`}>{current.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {selected && <div className="w-full flex-[1_1_22rem] lg:max-w-md"><ConfigPanel row={selected} members={overview.data?.members ?? []} /></div>}
        </div>
      )}

      <ReviewDialog runId={runId} onClose={() => setParam("run", null)} />
    </div>
  );
}
