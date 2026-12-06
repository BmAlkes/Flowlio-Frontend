import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import pt from "@/locales/project-docs/pt.json";
import en from "@/locales/project-docs/en.json";
import es from "@/locales/project-docs/es.json";
import he from "@/locales/project-docs/he.json";
import { outlineOf, taskIdsOf } from "./api";
import { DOC_TEMPLATES, templateContent } from "./templates";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "pt" } }) }));
const { DocTree } = await import("./DocTree");
afterEach(cleanup);

const keys = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

describe("project docs helpers", () => {
  it("lists the headings and the mentioned tasks", () => {
    const content = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Escopo" }] },
        { type: "paragraph", content: [{ type: "taskRef", attrs: { taskId: "t1" } }, { type: "text", text: " e " }, { type: "taskRef", attrs: { taskId: "t1" } }] },
        { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Prazos" }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "taskRef", attrs: { taskId: "t2" } }] }] }] },
        { type: "heading", attrs: { level: 2 }, content: [] },
      ],
    };
    expect(outlineOf(content).map(item => [item.level, item.text])).toEqual([[2, "Escopo"], [3, "Prazos"]]);
    expect(taskIdsOf(content)).toEqual(["t1", "t2"]);
  });

  it.each([["pt", pt], ["en", en], ["es", es], ["he", he]])("builds every template in %s", async (language, resources) => {
    const instance = i18next.createInstance();
    await instance.init({ lng: language, resources: { [language]: { translation: { projectDocs: resources } } } });
    for (const template of DOC_TEMPLATES) {
      const json = JSON.stringify(templateContent(template, instance.t));
      expect(json).not.toContain("projectDocs.");
    }
    const delivery = templateContent("delivery", instance.t);
    expect(delivery.content?.[1].type).toBe("taskList");
    expect(delivery.content?.[1].content?.length).toBe(4);
  });

  it("has the same keys in every language", () => {
    const base = keys(pt).sort();
    for (const other of [en, es, he]) expect(keys(other).sort()).toEqual(base);
  });
});

describe("DocTree", () => {
  const docs = [
    { id: "a", parentId: null, title: "Escopo", visibility: "client" as const, position: 0, source: null, updatedAt: "", updatedByName: null },
    { id: "b", parentId: "a", title: "Ata 12/11", visibility: "team" as const, position: 1, source: null, updatedAt: "", updatedByName: null },
    { id: "c", parentId: null, title: "Guia da marca", visibility: "team" as const, position: 2, source: null, updatedAt: "", updatedByName: null },
  ];

  it("shows pages under their parent, filters by search and creates from a template", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onCreate = vi.fn().mockResolvedValue(undefined);
    render(<DocTree docs={docs} selectedId="a" canEdit creating={false} onSelect={onSelect} onCreate={onCreate} onDelete={vi.fn()} />);
    expect(screen.getByRole("button", { name: /Escopo/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByText("projectDocs.clientBadge")).toBeInTheDocument();

    await user.type(screen.getByLabelText("projectDocs.search"), "ata");
    expect(screen.getByRole("button", { name: /Ata 12\/11/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Escopo/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Guia da marca/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ata 12\/11/ }));
    expect(onSelect).toHaveBeenCalledWith("b");

    await user.click(screen.getByRole("button", { name: /projectDocs.newPage/ }));
    await user.click(screen.getByRole("radio", { name: "projectDocs.templates.meeting.title" }));
    await user.selectOptions(screen.getByRole("combobox"), "a");
    await user.click(screen.getByRole("button", { name: "projectDocs.create" }));
    expect(onCreate).toHaveBeenCalledWith({ title: "projectDocs.templates.meeting.title", parentId: "a", template: "meeting" });
  });

  it("is read only for clients", () => {
    render(<DocTree docs={docs.slice(0, 1)} selectedId={null} canEdit={false} creating={false} onSelect={vi.fn()} onCreate={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /projectDocs.newPage/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /projectDocs.delete/ })).not.toBeInTheDocument();
  });
});
