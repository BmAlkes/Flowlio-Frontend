import type { JSONContent } from "@tiptap/react";
import type { TFunction } from "i18next";

export const DOC_TEMPLATES = ["blank", "meeting", "scope", "brand", "delivery"] as const;
export type DocTemplate = (typeof DOC_TEMPLATES)[number];

const text = (value: string): JSONContent[] => (value ? [{ type: "text", text: value }] : []);
const heading = (value: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: text(value) });
const paragraph = (value = ""): JSONContent => ({ type: "paragraph", content: text(value) });
const bullets = (items: string[]): JSONContent => ({ type: "bulletList", content: items.map(item => ({ type: "listItem", content: [paragraph(item)] })) });
const checks = (items: string[]): JSONContent => ({ type: "taskList", content: items.map(item => ({ type: "taskItem", attrs: { checked: false }, content: [paragraph(item)] })) });
const list = (t: TFunction, key: string) => t(key, { returnObjects: true }) as string[];

/** Starting content for a new page, in the language of whoever creates it. Saved as plain content afterwards. */
export function templateContent(template: DocTemplate, t: TFunction): JSONContent {
  const k = (key: string) => `projectDocs.templates.${template}.${key}`;
  switch (template) {
    case "meeting":
      return { type: "doc", content: [heading(t(k("who"))), bullets([""]), heading(t(k("agenda"))), bullets([""]), heading(t(k("decisions"))), bullets([""]), heading(t(k("next"))), checks([""])] };
    case "scope":
      return { type: "doc", content: [heading(t(k("goal"))), paragraph(), heading(t(k("included"))), bullets([""]), heading(t(k("excluded"))), bullets([""]), heading(t(k("deadlines"))), paragraph()] };
    case "brand":
      return { type: "doc", content: [heading(t(k("voice"))), paragraph(), heading(t(k("colors"))), bullets([""]), heading(t(k("fonts"))), bullets([""]), heading(t(k("dos"))), bullets([""])] };
    case "delivery":
      return { type: "doc", content: [heading(t(k("before"))), checks(list(t, k("items")))] };
    default:
      return { type: "doc", content: [paragraph()] };
  }
}
