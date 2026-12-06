import { describe, expect, it } from "vitest";
import i18next from "i18next";
import pt from "@/locales/briefings/pt.json";
import en from "@/locales/briefings/en.json";
import es from "@/locales/briefings/es.json";
import he from "@/locales/briefings/he.json";
import { answersAsText } from "./api";
import { TEMPLATE_IDS, templateSteps } from "./templates";

const keys = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

describe("briefing templates", () => {
  it.each([["pt", pt], ["en", en], ["es", es], ["he", he]])("build complete questions in %s", async (language, resources) => {
    const instance = i18next.createInstance();
    await instance.init({ lng: language, resources: { [language]: { translation: { briefings: resources } } } });
    for (const id of TEMPLATE_IDS) {
      const steps = templateSteps(id, instance.t);
      expect(steps.length).toBeGreaterThan(0);
      for (const step of steps) {
        expect(step.title).not.toMatch(/^briefings\./);
        for (const question of step.questions) {
          expect(question.label).not.toMatch(/^briefings\./);
          for (const option of question.options ?? []) expect(option).not.toMatch(/^briefings\./);
          if (question.type === "single" || question.type === "multi") expect(question.options!.length).toBeGreaterThanOrEqual(2);
        }
      }
      const ids = steps.flatMap(step => step.questions.map(q => q.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("has the same keys in every language", () => {
    const base = keys(pt).sort();
    for (const other of [en, es, he]) expect(keys(other).sort()).toEqual(base);
  });

  it("keeps the budget question optional", async () => {
    const instance = i18next.createInstance();
    await instance.init({ lng: "pt", resources: { pt: { translation: { briefings: pt } } } });
    const budget = templateSteps("site", instance.t).flatMap(step => step.questions).find(q => q.label === pt.templates.questions.budget);
    expect(budget?.required).toBe(false);
  });
});

it("turns answers into plain text for the Lio planner", () => {
  const text = answersAsText({
    answers: [
      { questionId: "a", label: "Objetivo", type: "single", value: "Gerar contatos" },
      { questionId: "b", label: "Páginas", type: "multi", value: ["Home", "Blog"] },
    ],
    files: [{ questionId: "c", name: "moodboard.pdf", url: "https://x", type: "application/pdf", size: 1 }],
  }, "Arquivos");
  expect(text).toBe("Objetivo: Gerar contatos\nPáginas: Home, Blog\nArquivos: moodboard.pdf");
});
