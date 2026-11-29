import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CalendarRange, Clock, HelpCircle, Info, ListChecks, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { planOnly, useSchedulePlan, type Draft, type Member, type Phase, type Schedule, type Warning } from "./api";

const fieldClass = "h-9 rounded-md border border-border bg-background px-2 text-sm";

export function warningText(t: (key: string, options?: Record<string, unknown>) => string, warning: Warning, date: (day: string) => string) {
  switch (warning.code) {
    case "DEADLINE_AT_RISK": return t("projectPlanner.warnings.deadline", { end: date(warning.endDate), deadline: date(warning.deadline), count: warning.lateDays });
    case "OVERLOADED": return t("projectPlanner.warnings.overloaded", { name: warning.name, planned: warning.plannedHours, available: warning.availableHours });
    case "UNASSIGNED": return t("projectPlanner.warnings.unassigned", { count: warning.count });
    case "NO_HISTORY": return t("projectPlanner.warnings.noHistory");
    case "DEPENDENCY_CYCLE": return t("projectPlanner.warnings.cycle");
  }
}

let counter = 0;
const newRef = () => `n${Date.now().toString(36)}${counter++}`;

/** The editable plan. Every edit is re-scheduled by the server, so dates and warnings always match what will be created. */
export function PlanReview({ draft, schedule, members, onChange }: { draft: Draft; schedule: Schedule; members: Member[]; onChange: (schedule: Schedule, pending: boolean) => void }) {
  const { t, i18n } = useTranslation();
  const scheduler = useSchedulePlan();
  const [phases, setPhases] = useState<Phase[]>(draft.phases);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const date = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(i18n.language, { day: "2-digit", month: "short" });
  const name = (id: string | null) => members.find(member => member.id === id)?.name;
  const titles = new Map(phases.flatMap(phase => phase.tasks.map(task => [task.ref, task.title] as const)));

  useEffect(() => { setPhases(draft.phases); }, [draft.phases]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const edit = (next: Phase[]) => {
    setPhases(next);
    onChange({ ...schedule, phases: next }, true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      scheduler.mutate({ startDate: draft.startDate, deadline: draft.deadline, phases: planOnly(next) }, {
        onSuccess: result => { setPhases(result.phases); onChange(result, false); },
        onError: () => onChange({ ...schedule, phases: next }, false),
      });
    }, 600);
  };
  const updateTask = (phase: number, index: number, patch: Partial<Phase["tasks"][number]>) =>
    edit(phases.map((item, p) => (p !== phase ? item : { ...item, tasks: item.tasks.map((task, i) => (i === index ? { ...task, ...patch } : task)) })));
  const removeTask = (phase: number, index: number) => {
    const ref = phases[phase].tasks[index].ref;
    edit(phases.map((item, p) => ({ ...item, tasks: item.tasks.filter((_, i) => !(p === phase && i === index)).map(task => ({ ...task, dependsOn: task.dependsOn.filter(dep => dep !== ref) })) })));
  };
  const addTask = (phase: number) => {
    const previous = phases[phase].tasks.at(-1);
    edit(phases.map((item, p) => (p !== phase ? item : {
      ...item,
      tasks: [...item.tasks, { ref: newRef(), title: t("projectPlanner.review.newTask"), description: "", estimatedHours: 4, assigneeId: null, dependsOn: previous ? [previous.ref] : [], startDate: previous?.endDate ?? draft.startDate, endDate: previous?.endDate ?? draft.startDate, workDays: 1 }],
    })));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground" aria-live="polite">
        <span className="inline-flex items-center gap-1.5"><ListChecks className="size-4" aria-hidden="true" />{t("projectPlanner.review.tasks", { count: phases.flatMap(phase => phase.tasks).length })}</span>
        <span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden="true" />{t("projectPlanner.review.hours", { hours: Math.round(phases.flatMap(phase => phase.tasks).reduce((sum: number, task) => sum + Number(task.estimatedHours || 0), 0) * 10) / 10 })}</span>
        {scheduler.isPending && <Loader2 className="size-4 animate-spin" aria-label={t("projectPlanner.review.rescheduling")} />}
      </div>
      {phases.map((phase, p) => (
        <section key={p} className="rounded-xl border border-border bg-card" aria-label={phase.name}>
          <header className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
            <span className="grid size-6 place-items-center rounded-full bg-[#1797b9] text-xs font-bold text-white">{p + 1}</span>
            <Input aria-label={t("projectPlanner.review.phaseName")} className="h-8 max-w-xs border-transparent font-semibold shadow-none hover:border-border" value={phase.name} maxLength={120}
              onChange={event => setPhases(phases.map((item, i) => (i === p ? { ...item, name: event.target.value } : item)))} onBlur={() => edit(phases)} />
            {phase.tasks.length > 0 && (
              <span className="ms-auto inline-flex items-center gap-1 text-xs text-muted-foreground"><CalendarRange className="size-3.5" aria-hidden="true" />
                {date(phase.tasks.reduce((min, task) => (task.startDate < min ? task.startDate : min), phase.tasks[0].startDate))} – {date(phase.tasks.reduce((max, task) => (task.endDate > max ? task.endDate : max), phase.tasks[0].endDate))}
              </span>
            )}
          </header>
          <ul className="divide-y divide-border">
            {phase.tasks.map((task, i) => (
              <li key={task.ref} className="grid gap-2 px-4 py-3 md:grid-cols-[minmax(0,1fr)_88px_170px_120px_36px] md:items-center">
                <div className="min-w-0 space-y-1">
                  <Input aria-label={t("projectPlanner.review.taskTitle")} className="h-9" maxLength={200} value={task.title} onChange={event => setPhases(phases.map((item, x) => (x !== p ? item : { ...item, tasks: item.tasks.map((it, y) => (y === i ? { ...it, title: event.target.value } : it)) })))} onBlur={() => edit(phases)} />
                  {(task.description || task.dependsOn.length > 0) && (
                    <p className="text-xs text-muted-foreground">
                      {task.description}
                      {task.dependsOn.length > 0 && <span className="block">{t("projectPlanner.review.after", { tasks: task.dependsOn.map(ref => titles.get(ref) ?? ref).join(", ") })}</span>}
                    </p>
                  )}
                </div>
                <label className="flex items-center gap-1 text-sm">
                  <Input type="number" min={0.5} max={400} step={0.5} className="h-9 w-20" aria-label={t("projectPlanner.review.hoursFor", { title: task.title })} value={task.estimatedHours}
                    onChange={event => updateTask(p, i, { estimatedHours: Math.max(0.5, Number(event.target.value) || 0.5) })} />h
                </label>
                <select className={fieldClass} aria-label={t("projectPlanner.review.assigneeFor", { title: task.title })} value={task.assigneeId ?? ""} onChange={event => updateTask(p, i, { assigneeId: event.target.value || null })}>
                  <option value="">{t("projectPlanner.review.nobody")}</option>
                  {members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
                </select>
                <span className="text-xs tabular-nums text-muted-foreground" title={name(task.assigneeId) ?? undefined}>{date(task.startDate)} – {date(task.endDate)}</span>
                <Button variant="ghost" size="icon" className="size-8 hover:text-destructive" aria-label={t("projectPlanner.review.remove", { title: task.title })} onClick={() => removeTask(p, i)}><Trash2 className="size-4" aria-hidden="true" /></Button>
              </li>
            ))}
          </ul>
          <div className="px-4 py-2"><Button variant="ghost" size="sm" onClick={() => addTask(p)}><Plus className="size-4" aria-hidden="true" />{t("projectPlanner.review.addTask")}</Button></div>
        </section>
      ))}
    </div>
  );
}

export function Insights({ draft, schedule }: { draft: Draft; schedule: Schedule }) {
  const { t, i18n } = useTranslation();
  const date = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString(i18n.language, { day: "2-digit", month: "short", year: "numeric" });
  const percent = Math.round((draft.calibration.factor - 1) * 100);
  const blocks: { key: string; icon: typeof Info; items: string[] }[] = [
    { key: "assumptions", icon: Info, items: draft.assumptions },
    { key: "questions", icon: HelpCircle, items: draft.questions },
    { key: "risks", icon: AlertTriangle, items: draft.risks },
  ];
  return (
    <aside className="space-y-3" aria-label={t("projectPlanner.review.insights")}>
      <section className="rounded-xl border border-border bg-card p-4 text-sm">
        <p className="font-semibold">{date(schedule.startDate)} → {date(schedule.endDate)}</p>
        {schedule.deadline && <p className="text-muted-foreground">{t("projectPlanner.review.deadline", { date: date(schedule.deadline) })}</p>}
        <p className="mt-2 text-muted-foreground">
          {draft.calibration.sample < 8 ? t("projectPlanner.review.calibrationNone")
            : percent === 0 ? t("projectPlanner.review.calibrationSame", { count: draft.calibration.sample })
            : t(percent > 0 ? "projectPlanner.review.calibrationUp" : "projectPlanner.review.calibrationDown", { percent: Math.abs(percent), count: draft.calibration.sample })}
        </p>
      </section>
      {schedule.warnings.length > 0 && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100" role="status">
          <h3 className="mb-1 flex items-center gap-1.5 font-semibold"><AlertTriangle className="size-4" aria-hidden="true" />{t("projectPlanner.review.warnings")}</h3>
          <ul className="list-disc space-y-1 ps-5">{schedule.warnings.map((warning, index) => <li key={index}>{warningText(t, warning, date)}</li>)}</ul>
        </section>
      )}
      {blocks.filter(block => block.items.length).map(block => (
        <section key={block.key} className="rounded-xl border border-border bg-card p-4 text-sm">
          <h3 className="mb-1 flex items-center gap-1.5 font-semibold"><block.icon className="size-4 text-[#1797b9]" aria-hidden="true" />{t(`projectPlanner.review.${block.key}`)}</h3>
          <ul className="list-disc space-y-1 ps-5 text-muted-foreground">{block.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </section>
      ))}
    </aside>
  );
}
