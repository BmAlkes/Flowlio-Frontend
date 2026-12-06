import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorCode, useBriefing, useBriefingResponses, useUpdateBriefing, type BriefingForm, type Step } from "@/features/briefings/api";
import { FormEditor } from "@/features/briefings/FormEditor";
import { SettingsPanel } from "@/features/briefings/SettingsPanel";
import { Responses } from "@/features/briefings/Responses";

type Draft = Pick<BriefingForm, "title" | "steps" | "destination" | "notifyUserIds">;
const KNOWN_ERRORS = ["OPTIONS_REQUIRED", "TOO_MANY_QUESTIONS", "DUPLICATE_QUESTION", "SLUG_TAKEN", "FORBIDDEN"];

/** Empty labels and options are the usual mistakes; they are caught here with a clear message. */
const problem = (draft: Draft) => {
  if (!draft.title.trim()) return "TITLE_REQUIRED";
  if (draft.steps.some(step => !step.title.trim() || step.questions.some(q => !q.label.trim() || q.options?.some(option => !option.trim())))) return "EMPTY_FIELD";
  if (!draft.steps.some(step => step.questions.length)) return "NO_QUESTIONS";
  return null;
};

export default function BriefingPage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "responses" ? "responses" : "questions";
  const { data: form, isLoading, isError } = useBriefing(id);
  const { data: responses } = useBriefingResponses(id);
  const save = useUpdateBriefing(id);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (form && !dirty) setDraft({ title: form.title, steps: form.steps, destination: form.destination, notifyUserIds: form.notifyUserIds });
  }, [form, dirty]);
  useEffect(() => { document.title = `${form?.title ?? t("briefings.title")} - Flowlio`; }, [form?.title, t]);

  const change = (next: Partial<Draft>) => { setDraft(current => (current ? { ...current, ...next } : current)); setDirty(true); };
  const persist = async (status?: BriefingForm["status"]) => {
    if (!draft) return;
    const issue = problem(draft);
    if (issue) { toast.error(t(`briefings.errors.${issue}`)); return; }
    try {
      await save.mutateAsync({ title: draft.title.trim(), steps: draft.steps, destination: draft.destination, notifyUserIds: draft.notifyUserIds, ...(status ? { status } : {}) });
      setDirty(false);
      toast.success(t(status === "published" ? "briefings.published" : status === "draft" ? "briefings.unpublished" : "briefings.saved"));
    } catch (error) {
      const code = errorCode(error);
      toast.error(t(`briefings.errors.${KNOWN_ERRORS.includes(code) ? code : "generic"}`));
    }
  };
  const setTab = (value: string) => { const next = new URLSearchParams(params); next.set("tab", value); next.delete("r"); setParams(next, { replace: true }); };

  if (isLoading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("briefings.loading")} /></div>;
  if (isError || !form || !draft) {
    return (
      <div className="space-y-3 py-16 text-center">
        <p role="alert" className="text-sm text-muted-foreground">{t("briefings.notFound")}</p>
        <Button asChild variant="outline"><Link to="/dashboard/briefings">{t("briefings.back")}</Link></Button>
      </div>
    );
  }
  const published = form.status === "published";
  const questionCount = draft.steps.reduce((sum, step) => sum + step.questions.length, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          <Button asChild variant="ghost" size="icon" className="size-9 shrink-0"><Link to="/dashboard/briefings" aria-label={t("briefings.back")}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /></Link></Button>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Input aria-label={t("briefings.formTitle")} className="h-10 max-w-xl text-xl font-semibold" maxLength={200} value={draft.title} onChange={event => change({ title: event.target.value })} />
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${published ? "bg-[#008300]/15 text-[#0d4a2c] dark:text-[#7fd68f]" : "bg-muted text-muted-foreground"}`}>{t(`briefings.status.${form.status}`)}</span>
            </div>
            <p className="text-sm text-muted-foreground">{t("briefings.summary", { steps: draft.steps.length, count: questionCount })}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {dirty && <Button variant="outline" disabled={save.isPending} onClick={() => void persist()}>{t("briefings.save")}</Button>}
          {published
            ? <Button variant="outline" disabled={save.isPending} onClick={() => void persist("draft")}>{t("briefings.unpublish")}</Button>
            : <Button className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={save.isPending} onClick={() => void persist("published")}>{t("briefings.publish")}</Button>}
        </div>
      </div>

      <div role="tablist" aria-label={t("briefings.sections")} className="flex gap-1 border-b border-border">
        {(["questions", "responses"] as const).map(value => (
          <button key={value} role="tab" type="button" aria-selected={tab === value} onClick={() => setTab(value)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === value ? "border-[#1797b9] font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {t(`briefings.tabs.${value}`)}
            {value === "responses" && !!responses?.length && <span className="ms-2 rounded-full bg-[#1797b9]/15 px-2 py-0.5 text-xs">{responses.length}</span>}
          </button>
        ))}
      </div>

      {tab === "responses" ? <Responses formId={form.id} /> : (
        <div className="flex flex-wrap items-start gap-6">
          <div className="min-w-0 flex-[999_1_32rem]">
            <FormEditor steps={draft.steps} onChange={(steps: Step[]) => change({ steps })} />
          </div>
          <div className="w-full flex-[1_1_20rem] lg:max-w-sm">
            <SettingsPanel form={form} value={{ destination: draft.destination, notifyUserIds: draft.notifyUserIds }} onChange={value => change(value)} />
          </div>
        </div>
      )}
    </div>
  );
}
