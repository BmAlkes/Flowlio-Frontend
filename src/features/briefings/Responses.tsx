import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { Archive, ArchiveRestore, FileText, FolderOpen, Loader2, Sparkles, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorCode, useBriefingResponses, useResponseLead, useUpdateResponse, type BriefingResponse } from "./api";

const STATUS_CLASS: Record<BriefingResponse["status"], string> = {
  new: "bg-[#eb6834]/15 text-[#8a3a12] dark:text-[#f4a27c]",
  lead: "bg-[#1797b9]/15 text-[#0b4a5b] dark:text-[#7fd0e6]",
  project: "bg-[#008300]/15 text-[#0d4a2c] dark:text-[#7fd68f]",
  archived: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: BriefingResponse["status"] }) {
  const { t } = useTranslation();
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_CLASS[status]}`}>{t(`briefings.responses.status.${status}`)}</span>;
}

/** Everyone who answered, newest first, and what to do with each answer. */
export function Responses({ formId }: { formId: string }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const { data: responses, isLoading, isError } = useBriefingResponses(formId);
  const createLead = useResponseLead();
  const update = useUpdateResponse();
  const selectedId = params.get("r") ?? responses?.[0]?.id ?? null;
  const selected = responses?.find(item => item.id === selectedId) ?? null;
  const when = (value: string) => new Date(value).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const select = (id: string) => { const next = new URLSearchParams(params); next.set("r", id); setParams(next, { replace: true }); };

  const lead = async (id: string) => {
    try { await createLead.mutateAsync(id); toast.success(t("briefings.responses.leadCreated")); }
    catch (error) { toast.error(t(errorCode(error) === "LEAD_LIMIT" ? "briefings.errors.LEAD_LIMIT" : "briefings.errors.generic")); }
  };
  const archive = async (response: BriefingResponse) => {
    const status = response.status === "archived" ? (response.projectId ? "project" : response.leadId ? "lead" : "new") : "archived";
    try { await update.mutateAsync({ id: response.id, status }); } catch { toast.error(t("briefings.errors.generic")); }
  };

  if (isLoading) return <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("briefings.loading")} /></div>;
  if (isError) return <p role="alert" className="text-sm text-destructive">{t("briefings.loadFailed")}</p>;
  if (!responses?.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-16 text-center">
        <Users className="size-8 text-[#1797B9]" aria-hidden="true" />
        <p className="font-medium">{t("briefings.responses.empty")}</p>
        <p className="max-w-md text-sm text-muted-foreground">{t("briefings.responses.emptyHint")}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-start gap-5">
      <ul className="w-full divide-y divide-border overflow-hidden rounded-xl border border-border bg-card lg:w-80" aria-label={t("briefings.responses.list")}>
        {responses.map(response => (
          <li key={response.id}>
            <button type="button" aria-current={response.id === selectedId ? "true" : undefined} onClick={() => select(response.id)}
              className={`flex w-full flex-col gap-1 px-4 py-3 text-start ${response.id === selectedId ? "bg-[#1797b9]/10" : "hover:bg-muted/50"}`}>
              <span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-medium">{response.name}</span><StatusBadge status={response.status} /></span>
              <span className="text-xs text-muted-foreground">{when(response.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>

      {selected && (
        <article className="min-w-0 flex-1 basis-96 space-y-5 rounded-xl border border-border bg-card p-5" aria-labelledby="response-title">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="response-title" className="text-lg font-semibold">{selected.name}</h2>
              <p className="text-sm text-muted-foreground"><a href={`mailto:${selected.email}`}>{selected.email}</a>{selected.phone ? ` · ${selected.phone}` : ""} · {when(selected.createdAt)}</p>
            </div>
            <StatusBadge status={selected.status} />
          </header>

          <div className="flex flex-wrap gap-2">
            {selected.leadId ? (
              <Button asChild variant="outline" size="sm"><Link to={`/dashboard/leads?lead=${encodeURIComponent(selected.leadId)}`}><Users className="size-4" aria-hidden="true" />{t("briefings.responses.openLead")}</Link></Button>
            ) : (
              <Button variant="outline" size="sm" disabled={createLead.isPending} onClick={() => void lead(selected.id)}><UserPlus className="size-4" aria-hidden="true" />{t("briefings.responses.createLead")}</Button>
            )}
            {selected.projectId ? (
              <Button asChild variant="outline" size="sm"><Link to={`/dashboard/project/view/${encodeURIComponent(selected.projectId)}`}><FolderOpen className="size-4" aria-hidden="true" />{t("briefings.responses.openProject")}</Link></Button>
            ) : (
              <Button asChild size="sm" className="bg-[#1797b9] text-white hover:bg-[#11718c]"><Link to={`/dashboard/project/plan?briefing=${encodeURIComponent(selected.id)}`}><Sparkles className="size-4" aria-hidden="true" />{t("briefings.responses.plan")}</Link></Button>
            )}
            <Button variant="ghost" size="sm" disabled={update.isPending} onClick={() => void archive(selected)}>
              {selected.status === "archived" ? <ArchiveRestore className="size-4" aria-hidden="true" /> : <Archive className="size-4" aria-hidden="true" />}
              {t(selected.status === "archived" ? "briefings.responses.unarchive" : "briefings.responses.archive")}
            </Button>
          </div>

          <dl className="space-y-4">
            {selected.answers.map(answer => (
              <div key={answer.questionId} className="space-y-1">
                <dt className="text-sm font-medium text-muted-foreground">{answer.label}</dt>
                <dd className="whitespace-pre-wrap text-sm">{Array.isArray(answer.value) ? answer.value.join(", ") : answer.type === "date" ? new Date(`${answer.value}T12:00:00`).toLocaleDateString(i18n.language, { dateStyle: "long" }) : answer.value}</dd>
              </div>
            ))}
            {selected.files.length > 0 && (
              <div className="space-y-2">
                <dt className="text-sm font-medium text-muted-foreground">{t("briefings.responses.files")}</dt>
                <dd className="flex flex-wrap gap-2">
                  {selected.files.map(file => (
                    <a key={file.url} href={file.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted/50">
                      <FileText className="size-4 text-[#1797B9]" aria-hidden="true" />{file.name}
                    </a>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </article>
      )}
    </div>
  );
}
