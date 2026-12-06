import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "pt" } }) }));
const { DocEditor } = await import("./DocEditor");
const { TaskStatusContext } = await import("./TaskRef");
afterEach(cleanup);

const content = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Entregas" }] },
    { type: "paragraph", content: [{ type: "text", text: "Home: " }, { type: "taskRef", attrs: { taskId: "t1", title: "Layout" } }, { type: "text", text: " " }, { type: "taskRef", attrs: { taskId: "gone", title: "Apagada" } }] },
    { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph", content: [{ type: "text", text: "Domínio" }] }] }] },
  ],
};

it("shows the page read only, with the live status of mentioned tasks", async () => {
  const tasks = new Map([["t1", { id: "t1", title: "Layout da home", status: "in_progress" }]]);
  render(
    <TaskStatusContext.Provider value={{ tasks, taskLink: id => `/dashboard/task-management?task=${id}` }}>
      <DocEditor docKey="d1" content={content} editable={false} tasks={[]} />
    </TaskStatusContext.Provider>,
  );
  expect(await screen.findByRole("heading", { name: "Entregas" })).toBeInTheDocument();
  expect(await screen.findByRole("link", { name: "Layout da home · projectDocs.taskStatus.active" })).toHaveAttribute("href", "/dashboard/task-management?task=t1");
  expect(screen.getByText("projectDocs.taskUnavailable")).toBeInTheDocument();
  expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
});

it("shows the formatting toolbar when editable", async () => {
  render(<DocEditor docKey="d1" content={content} editable tasks={[{ id: "t1", title: "Layout" }]} />);
  expect(await screen.findByRole("toolbar", { name: "projectDocs.editor.formatting" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "projectDocs.editor.mentionTask" })).toBeInTheDocument();
});
