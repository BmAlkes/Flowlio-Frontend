import { createContext, useContext } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { isDone, type LinkedTask } from "./api";

/** Live title and status of the tasks a document mentions, given by the page. */
export const TaskStatusContext = createContext<{ tasks: Map<string, LinkedTask>; taskLink: (id: string) => string | null }>({ tasks: new Map(), taskLink: () => null });

const STATUS_CLASS = {
  done: "bg-[#008300]/15 text-[#0d4a2c] dark:text-[#7fd68f]",
  active: "bg-[#1797b9]/15 text-[#0b4a5b] dark:text-[#7fd0e6]",
  todo: "bg-muted text-foreground",
};

export function statusKind(status: string) {
  if (isDone(status)) return "done" as const;
  return ["in_progress", "in-progress", "inprogress", "review", "ongoing"].includes(status.toLowerCase()) ? "active" as const : "todo" as const;
}

function TaskChip({ node }: ReactNodeViewProps) {
  const { t } = useTranslation();
  const { tasks, taskLink } = useContext(TaskStatusContext);
  const taskId = String(node.attrs.taskId ?? "");
  const task = tasks.get(taskId);
  const title = task?.title ?? String(node.attrs.title ?? "");
  const kind = task ? statusKind(task.status) : "todo";
  const label = task ? `${title} · ${t(`projectDocs.taskStatus.${kind}`)}` : t("projectDocs.taskUnavailable");
  const href = task ? taskLink(taskId) : null;
  const className = `inline-flex items-center gap-1 rounded-full px-2 py-0.5 align-baseline text-xs font-medium ${task ? STATUS_CLASS[kind] : "bg-muted text-muted-foreground line-through"}`;
  return (
    <NodeViewWrapper as="span" contentEditable={false} data-task-ref={taskId}>
      {href ? <a href={href} className={`${className} no-underline`}>{label}</a> : <span className={className}>{label}</span>}
    </NodeViewWrapper>
  );
}

/** An inline mention of a task of the project: `{ type: "taskRef", attrs: { taskId, title } }`. */
export const TaskRef = Node.create({
  name: "taskRef",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return { taskId: { default: null }, title: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "span[data-task-ref]", getAttrs: element => ({ taskId: (element as HTMLElement).getAttribute("data-task-ref") }) }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-task-ref": node.attrs.taskId }), node.attrs.title || ""];
  },
  addNodeView() {
    return ReactNodeViewRenderer(TaskChip);
  },
});
