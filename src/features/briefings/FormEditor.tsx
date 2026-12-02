import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LIMITS, newQuestionId, QUESTION_TYPES, type Question, type QuestionType, type Step } from "./api";

const fieldClass = "h-9 rounded-md border border-border bg-background px-2 text-sm";
const move = <T,>(list: T[], from: number, to: number) => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/** Steps of questions, edited in place. The parent saves the whole list. */
export function FormEditor({ steps, onChange, readOnly }: { steps: Step[]; onChange: (steps: Step[]) => void; readOnly?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string | null>(null);
  const total = steps.reduce((sum, step) => sum + step.questions.length, 0);
  let number = 0;

  const setStep = (index: number, step: Step) => onChange(steps.map((item, n) => (n === index ? step : item)));
  const setQuestion = (stepIndex: number, questionIndex: number, question: Question) =>
    setStep(stepIndex, { ...steps[stepIndex], questions: steps[stepIndex].questions.map((item, n) => (n === questionIndex ? question : item)) });
  const addQuestion = (stepIndex: number, type: QuestionType) => {
    const question: Question = { id: newQuestionId(), label: t(`briefings.editor.newLabel.${type}`), type, required: false, ...(type === "single" || type === "multi" ? { options: [t("briefings.editor.optionN", { n: 1 }), t("briefings.editor.optionN", { n: 2 })] } : {}) };
    setStep(stepIndex, { ...steps[stepIndex], questions: [...steps[stepIndex].questions, question] });
    setOpen(question.id);
  };
  const changeType = (question: Question, type: QuestionType): Question => {
    const choice = type === "single" || type === "multi";
    const options = choice ? (question.options?.length ? question.options : [t("briefings.editor.optionN", { n: 1 }), t("briefings.editor.optionN", { n: 2 })]) : undefined;
    const rest: Question = { ...question };
    delete rest.options;
    return { ...rest, type, ...(options ? { options } : {}) };
  };

  return (
    <div className="space-y-5">
      {steps.map((step, stepIndex) => (
        <section key={stepIndex} aria-label={t("briefings.editor.stepN", { n: stepIndex + 1 })} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("briefings.editor.stepN", { n: stepIndex + 1 })}</span>
            <Input aria-label={t("briefings.editor.stepTitle", { n: stepIndex + 1 })} className="h-8 max-w-72 flex-1 text-sm font-medium" maxLength={120} value={step.title} disabled={readOnly}
              onChange={event => setStep(stepIndex, { ...step, title: event.target.value })} />
            {!readOnly && steps.length > 1 && (
              <Button type="button" variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" aria-label={t("briefings.editor.removeStep", { n: stepIndex + 1 })}
                onClick={() => onChange(steps.filter((_, n) => n !== stepIndex))}><Trash2 className="size-4" aria-hidden="true" /></Button>
            )}
          </div>
          <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {step.questions.map((question, questionIndex) => {
              number += 1;
              const expanded = open === question.id;
              return (
                <li key={question.id} className={expanded ? "bg-[#1797b9]/5" : undefined}>
                  <button type="button" className="flex w-full items-start gap-3 px-4 py-3 text-start" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : question.id)}>
                    <span className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold ${expanded ? "bg-[#1797b9] text-white" : "bg-muted text-foreground"}`}>{number}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{question.label || t("briefings.editor.untitled")}</span>
                      <span className="block text-xs text-muted-foreground">{t(`briefings.types.${question.type}`)}{question.options?.length ? ` · ${question.options.join(" · ")}` : ""}</span>
                    </span>
                    {question.required && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{t("briefings.editor.required")}</span>}
                  </button>
                  {expanded && (
                    <div className="space-y-3 px-4 pb-4 ps-13">
                      <label className="flex flex-col gap-1 text-xs text-muted-foreground">{t("briefings.editor.question")}
                        <Input maxLength={300} value={question.label} disabled={readOnly} onChange={event => setQuestion(stepIndex, questionIndex, { ...question, label: event.target.value })} />
                      </label>
                      <label className="flex flex-col gap-1 text-xs text-muted-foreground">{t("briefings.editor.help")}
                        <Input maxLength={500} value={question.help ?? ""} disabled={readOnly} placeholder={t("briefings.editor.helpPlaceholder")}
                          onChange={event => setQuestion(stepIndex, questionIndex, { ...question, help: event.target.value || undefined })} />
                      </label>
                      {question.options && (
                        <fieldset className="space-y-2">
                          <legend className="mb-1 text-xs text-muted-foreground">{t("briefings.editor.options")}</legend>
                          {question.options.map((option, optionIndex) => (
                            <div key={optionIndex} className="flex items-center gap-2">
                              <Input aria-label={t("briefings.editor.optionN", { n: optionIndex + 1 })} maxLength={100} value={option} disabled={readOnly}
                                onChange={event => setQuestion(stepIndex, questionIndex, { ...question, options: question.options!.map((item, n) => (n === optionIndex ? event.target.value : item)) })} />
                              {!readOnly && question.options!.length > 2 && (
                                <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={t("briefings.editor.removeOption", { option })}
                                  onClick={() => setQuestion(stepIndex, questionIndex, { ...question, options: question.options!.filter((_, n) => n !== optionIndex) })}><X className="size-4" aria-hidden="true" /></Button>
                              )}
                            </div>
                          ))}
                          {!readOnly && question.options.length < LIMITS.options && (
                            <Button type="button" variant="outline" size="sm" onClick={() => setQuestion(stepIndex, questionIndex, { ...question, options: [...question.options!, t("briefings.editor.optionN", { n: question.options!.length + 1 })] })}>
                              <Plus className="size-4" aria-hidden="true" />{t("briefings.editor.addOption")}
                            </Button>
                          )}
                        </fieldset>
                      )}
                      {!readOnly && (
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <label className="flex items-center gap-2">{t("briefings.editor.type")}
                            <select className={fieldClass} value={question.type} onChange={event => setQuestion(stepIndex, questionIndex, changeType(question, event.target.value as QuestionType))}>
                              {QUESTION_TYPES.map(type => <option key={type} value={type}>{t(`briefings.types.${type}`)}</option>)}
                            </select>
                          </label>
                          <label className="flex items-center gap-2">
                            <input type="checkbox" className="size-4 accent-[#1797b9]" checked={question.required} onChange={event => setQuestion(stepIndex, questionIndex, { ...question, required: event.target.checked })} />
                            {t("briefings.editor.required")}
                          </label>
                          <span className="ms-auto flex gap-1">
                            <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t("briefings.editor.moveUp")} disabled={questionIndex === 0}
                              onClick={() => setStep(stepIndex, { ...step, questions: move(step.questions, questionIndex, questionIndex - 1) })}><ArrowUp className="size-4" aria-hidden="true" /></Button>
                            <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t("briefings.editor.moveDown")} disabled={questionIndex === step.questions.length - 1}
                              onClick={() => setStep(stepIndex, { ...step, questions: move(step.questions, questionIndex, questionIndex + 1) })}><ArrowDown className="size-4" aria-hidden="true" /></Button>
                            <Button type="button" variant="ghost" size="icon" className="size-8 hover:text-destructive" aria-label={t("briefings.editor.removeQuestion")}
                              onClick={() => setStep(stepIndex, { ...step, questions: step.questions.filter((_, n) => n !== questionIndex) })}><Trash2 className="size-4" aria-hidden="true" /></Button>
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            {!step.questions.length && <li className="px-4 py-3 text-sm text-muted-foreground">{t("briefings.editor.emptyStep")}</li>}
          </ol>
          {!readOnly && total < LIMITS.questions && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border px-4 py-3">
              <span className="me-1 text-sm font-medium">{t("briefings.editor.addQuestion")}</span>
              {QUESTION_TYPES.map(type => (
                <Button key={type} type="button" variant="outline" size="sm" className="h-8 rounded-full" onClick={() => addQuestion(stepIndex, type)}>{t(`briefings.types.${type}`)}</Button>
              ))}
            </div>
          )}
        </section>
      ))}
      {!readOnly && steps.length < LIMITS.steps && (
        <Button type="button" variant="outline" onClick={() => onChange([...steps, { title: t("briefings.editor.stepN", { n: steps.length + 1 }), questions: [] }])}>
          <Plus className="size-4" aria-hidden="true" />{t("briefings.editor.addStep")}
        </Button>
      )}
    </div>
  );
}
