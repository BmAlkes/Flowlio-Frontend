import { expect, it } from "vitest";
import pt from "@/locales/client-reports/pt.json";
import en from "@/locales/client-reports/en.json";
import es from "@/locales/client-reports/es.json";
import he from "@/locales/client-reports/he.json";
import { defaultConfig, DEFAULT_SECTIONS, type ProjectRow } from "./api";

const keys = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

it("has the same keys in every language", () => {
  const base = keys(pt).sort();
  for (const other of [en, es, he]) expect(keys(other).sort()).toEqual(base);
});

it("starts a new report on Friday at 17:00 for the client's e-mail, in the app's language", () => {
  const row: ProjectRow = { projectId: "p1", projectName: "Site", status: null, clientName: "Padaria", clientEmail: "Marina@Padaria.test", report: null, lastRun: null };
  const config = defaultConfig(row, "es-AR");
  expect(config).toMatchObject({ enabled: true, weekday: 5, hour: 17, language: "es", recipients: ["marina@padaria.test"], sections: DEFAULT_SECTIONS, review: false });
  expect(defaultConfig({ ...row, clientEmail: null }, "fr").recipients).toEqual([]);
  expect(defaultConfig({ ...row, clientEmail: null }, "fr").language).toBe("pt");
});
