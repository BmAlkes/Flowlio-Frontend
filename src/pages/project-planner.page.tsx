import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorCode, nextMonday, planOnly, useApplyPlan, useDraftPlan, usePlannerSources, type Draft, type Schedule } from "@/features/project-planner/api";
import { Insights, PlanReview } from "@/features/project-planner/PlanReview";
import { answersAsText, useBriefingResponse, useUpdateResponse } from "@/features/briefings/api";

const fieldClass = "h-9 w-full rounded-md border border-border bg-background px-2 text-sm";
const KNOWN_ERRORS = ["BRIEFING_TOO_SHORT", "DEADLINE_BEFORE_START", "INVALID_AI_OUTPUT", "AI_PROVIDER_UNAVAILABLE", "PLAN_LIMIT_REACHED", "PROPOSAL_NOT_FOUND", "FORBIDDEN"];

export default function ProjectPlannerPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: sources, isLoading } = usePlannerSources();
  const draftPlan = useDraftPlan();
  const applyPlan = useApplyPlan();
  const [briefing, setBriefing] = useState("");
  const [name, setName] = useState("");
  const [proposalId, setProposalId] = useState(params.get("proposalId") ?? "");
  const [clientId, setClientId] = useState(params.get("clientId") ?? "");
  const [startDate, setStartDate] = useState(nextMonday());
  const [deadline, setDeadline] = useState("");
  const [team, setTeam] = useState<string[] | null>(null);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [pending, setPending] = useState(false);
  // Opened from a briefing answer: its answers become the briefing text, and the project is linked back to it.
  const briefingId = params.get("briefing");
  const { data: fromBriefing } = useBriefingResponse(briefingId);
  const linkBriefing = useUpdateResponse();
  useEffect(() => {
    if (!fromBriefing) return;
    setBriefing(current => current || answersAsText(fromBriefing, t("briefings.responses.files")));
    setName(current => current || (fromBriefing.formTitle ? `${fromBriefing.formTitle} · ${fromBriefing.name}` : fromBriefing.name));
    const date = fromBriefing.answers.find(answer => answer.type === "date" && typeof answer.value === "string")?.value as string | undefined;
    if (date && date >= nextMonday()) setDeadline(current => current || date);
  }, [fromBriefing, t]);
  const members = sources?.members ?? [];
  const chosen = team ?? members.map(member => member.id);

  useEffect(() => { document.title = `${t("projectPlanner.title")} - Flowlio`; }, [t]);

  const fail = (error: unknown) => {
    const code = errorCode(error);
    toast.error(t(`projectPlanner.errors.${KNOWN_ERRORS.includes(code) ? code : "generic"}`));
  };
  const generate = async () => {
    try {
      const result = await draftPlan.mutateAsync({
        briefing: briefing.trim(), name: name.trim() || undefined, proposalId: proposalId || null, clientId: clientId || null,
        startDate, deadline: deadline || null, memberIds: chosen, language: i18n.language.slice(0, 2),
      });
      setDraft(result);
      setSchedule(result);
      setName(result.name);
      if (result.clientId && !clientId) setClientId(result.clientId);
    } catch (error) { fail(error); }
  };
  const create = async () => {
    if (!draft || !schedule) return;
    try {
      const result = await applyPlan.mutateAsync({
        name: name.trim() || draft.name, description: draft.summary, clientId: clientId || null, visibility,
        startDate: draft.startDate, deadline: draft.deadline, phases: planOnly(schedule.phases),
      });
      if (briefingId) await linkBriefing.mutateAsync({ id: briefingId, projectId: result.projectId }).catch(() => undefined);
      toast.success(t("projectPlanner.created", { count: result.tasks }));
      navigate(`/dashboard/project/view/${result.projectId}`);
    } catch (error) { fail(error); }
  };

  if (isLoading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("projectPlanner.loading")} /></div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start gap-3">
        <Button asChild variant="ghost" size="icon" className="size-9 shrink-0"><Link to="/dashboard/project" aria-label={t("projectPlanner.back")}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /></Link></Button>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-2xl font-semibold"><Sparkles className="size-5 text-[#1797b9]" aria-hidden="true" />{t("projectPlanner.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("projectPlanner.subtitle")}</p>
        </div>
      </div>

      {!draft ? (
        <form className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]" onSubmit={event => { event.preventDefault(); void generate(); }}>
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            {(sources?.proposals.length ?? 0) > 0 && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">{t("projectPlanner.form.proposal")}</span>
                <select className={fieldClass} value={proposalId} onChange={event => {
                  setProposalId(event.target.value);
                  const proposal = sources!.proposals.find(item => item.id === event.target.value);
                  if (proposal) { if (!name) setName(proposal.title ?? ""); if (proposal.clientId) setClientId(proposal.clientId); }
                }}>
                  <option value="">{t("projectPlanner.form.noProposal")}</option>
                  {sources!.proposals.map(item => <option key={item.id} value={item.id}>{item.title}{item.clientName ? ` · ${item.clientName}` : ""}</option>)}
                </select>
              </label>
            )}
            <div className="flex flex-col gap-1 text-sm">
              <label htmlFor="planner-briefing" className="font-medium">{t("projectPlanner.form.briefing")}</label>
              <textarea id="planner-briefing" aria-describedby="planner-briefing-hint" className="min-h-56 rounded-md border border-border bg-background p-3 text-sm leading-relaxed" maxLength={20000} value={briefing}
                placeholder={t("projectPlanner.form.briefingPlaceholder")} onChange={event => setBriefing(event.target.value)} required={!proposalId} minLength={proposalId ? undefined : 20} />
              <span id="planner-briefing-hint" className="text-xs text-muted-foreground">{t(proposalId ? "projectPlanner.form.briefingWithProposal" : "projectPlanner.form.briefingHint")}</span>
            </div>
          </div>
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium">{t("projectPlanner.form.name")}</span>
              <Input maxLength={200} value={name} placeholder={t("projectPlanner.form.namePlaceholder")} onChange={event => setName(event.target.value)} />
            </label>
            {(sources?.clients.length ?? 0) > 0 && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">{t("projectPlanner.form.client")}</span>
                <select className={fieldClass} value={clientId} onChange={event => setClientId(event.target.value)}>
                  <option value="">{t("projectPlanner.form.noClient")}</option>
                  {sources!.clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("projectPlanner.form.start")}</span>
                <Input type="date" required value={startDate} onChange={event => setStartDate(event.target.value)} /></label>
              <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("projectPlanner.form.deadline")}</span>
                <Input type="date" min={startDate} value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">{t("projectPlanner.form.team")}</legend>
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {members.map(member => (
                  <label key={member.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="size-4 accent-[#1797b9]" checked={chosen.includes(member.id)}
                      onChange={event => setTeam(event.target.checked ? [...chosen, member.id] : chosen.filter(id => id !== member.id))} />
                    <span className="flex-1">{member.name}</span>
                    <span className="text-xs text-muted-foreground">{member.weeklyHours ? t("projectPlanner.form.capacity", { hours: Math.round(member.weeklyHours) }) : t("projectPlanner.form.noCapacity")}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" className="w-full bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={draftPlan.isPending || (!proposalId && briefing.trim().length < 20)}>
              {draftPlan.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
              {draftPlan.isPending ? t("projectPlanner.form.thinking") : t("projectPlanner.form.generate")}
            </Button>
            <p className="text-xs text-muted-foreground">{t("projectPlanner.form.privacy")}</p>
          </div>
        </form>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4">
              <label className="flex min-w-60 flex-1 flex-col gap-1 text-sm"><span className="font-medium">{t("projectPlanner.form.name")}</span>
                <Input maxLength={200} value={name} onChange={event => setName(event.target.value)} /></label>
              <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("projectPlanner.review.visibility")}</span>
                <select className={fieldClass} value={visibility} onChange={event => setVisibility(event.target.value as "public" | "private")}>
                  <option value="public">{t("projectPlanner.review.public")}</option>
                  <option value="private">{t("projectPlanner.review.private")}</option>
                </select></label>
              <Button variant="outline" onClick={() => { setDraft(null); setSchedule(null); }}><RotateCcw className="size-4" aria-hidden="true" />{t("projectPlanner.review.again")}</Button>
              <Button className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={applyPlan.isPending || pending || !name.trim()} onClick={() => void create()}>
                {applyPlan.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{t("projectPlanner.review.create")}
              </Button>
            </div>
            {draft.summary && <p className="text-sm text-muted-foreground">{draft.summary}</p>}
            <PlanReview draft={draft} schedule={schedule ?? draft} members={members} onChange={(next, busy) => { setSchedule(next); setPending(busy); }} />
          </div>
          <Insights draft={draft} schedule={schedule ?? draft} />
        </div>
      )}
    </div>
  );
}
