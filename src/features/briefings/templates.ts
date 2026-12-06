import type { TFunction } from "i18next";
import type { Question, QuestionType, Step } from "./api";

type QuestionSpec = { key: string; type: QuestionType; required?: boolean; options?: number };
type TemplateSpec = { id: string; steps: { key: string; questions: QuestionSpec[] }[] };

/**
 * Starting points. Labels and options come from the locale in the language of whoever creates the form,
 * and are then saved as plain text, so later edits never depend on translations.
 * The budget question is optional: agencies that do not want it just delete it.
 */
const SPECS: TemplateSpec[] = [
  {
    id: "site",
    steps: [
      { key: "about", questions: [{ key: "company", type: "short", required: true }] },
      { key: "project", questions: [
        { key: "goal", type: "single", required: true, options: 4 },
        { key: "deadline", type: "date" },
        { key: "budget", type: "single", options: 3 },
        { key: "references", type: "file" },
      ] },
      { key: "content", questions: [{ key: "pages", type: "multi", options: 6 }, { key: "audience", type: "long" }] },
    ],
  },
  {
    id: "social",
    steps: [
      { key: "about", questions: [{ key: "company", type: "short", required: true }, { key: "handles", type: "short" }] },
      { key: "project", questions: [
        { key: "networks", type: "multi", required: true, options: 5 },
        { key: "frequency", type: "single", options: 3 },
        { key: "budget", type: "single", options: 3 },
      ] },
      { key: "content", questions: [{ key: "audience", type: "long" }, { key: "references", type: "file" }] },
    ],
  },
  {
    id: "branding",
    steps: [
      { key: "about", questions: [{ key: "company", type: "short", required: true }, { key: "story", type: "long" }] },
      { key: "project", questions: [
        { key: "deliverables", type: "multi", required: true, options: 5 },
        { key: "deadline", type: "date" },
        { key: "budget", type: "single", options: 3 },
      ] },
      { key: "content", questions: [{ key: "personality", type: "long" }, { key: "references", type: "file" }] },
    ],
  },
  { id: "blank", steps: [{ key: "about", questions: [{ key: "company", type: "short", required: true }] }] },
];

export const TEMPLATE_IDS = SPECS.map(spec => spec.id);

export function templateSteps(id: string, t: TFunction): Step[] {
  const spec = SPECS.find(item => item.id === id) ?? SPECS[SPECS.length - 1];
  const base = `briefings.templates.questions`;
  return spec.steps.map((step, stepIndex) => ({
    title: t(`briefings.templates.steps.${step.key}`),
    questions: step.questions.map((question, questionIndex): Question => ({
      id: `${question.key}${stepIndex}${questionIndex}`,
      label: t(`${base}.${question.key}`),
      type: question.type,
      required: question.required ?? false,
      ...(question.options ? { options: Array.from({ length: question.options }, (_, n) => t(`${base}.${question.key}Options.${n}`)) } : {}),
    })),
  }));
}
