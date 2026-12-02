import { useEffect, useMemo, useState } from "react";
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { useTranslation } from "react-i18next";
import { Bold, Heading2, Heading3, Highlighter, Italic, Link2, List, ListChecks, ListOrdered, Quote, Redo2, Table2, Undo2, Underline } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TaskRef } from "./TaskRef";
import "./doc-body.css";

export type PickableTask = { id: string; title: string };

const extensions = (placeholder: string) => [
  StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"] } }),
  Placeholder.configure({ placeholder }),
  Highlight,
  TaskList,
  TaskItem.configure({ nested: true }),
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,
  TaskRef,
];

function ToolButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button type="button" variant="ghost" size="icon" className={`size-8 ${active ? "bg-[#1797b9]/15 text-[#0b4a5b] dark:text-[#7fd0e6]" : ""}`} aria-label={label} aria-pressed={active} onClick={onClick}>
      {children}
    </Button>
  );
}

function TaskPicker({ editor, tasks }: { editor: Editor; tasks: PickableTask[] }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const shown = tasks.filter(task => task.title.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 30);
  const insert = (task: PickableTask) => {
    editor.chain().focus().insertContent([{ type: "taskRef", attrs: { taskId: task.id, title: task.title } }, { type: "text", text: " " }]).run();
    setOpen(false);
    setQuery("");
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button type="button" variant="ghost" size="sm" className="h-8">{t("projectDocs.editor.mentionTask")}</Button></PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-2 p-3">
        <Input autoFocus aria-label={t("projectDocs.editor.searchTask")} placeholder={t("projectDocs.editor.searchTask")} value={query} onChange={event => setQuery(event.target.value)} />
        <ul className="max-h-64 overflow-y-auto">
          {shown.map(task => <li key={task.id}><button type="button" className="w-full rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted" onClick={() => insert(task)}>{task.title}</button></li>)}
          {!shown.length && <li className="px-2 py-1.5 text-sm text-muted-foreground">{t("projectDocs.editor.noTasks")}</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Toolbar({ editor, tasks }: { editor: Editor; tasks: PickableTask[] }) {
  const { t } = useTranslation();
  const [, rerender] = useState(0);
  useEffect(() => {
    const update = () => rerender(n => n + 1);
    editor.on("transaction", update);
    return () => { editor.off("transaction", update); };
  }, [editor]);
  const chain = () => editor.chain().focus();
  const link = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt(t("projectDocs.editor.linkPrompt"), previous ?? "https://");
    if (href === null) return;
    if (!href.trim()) { chain().extendMarkRange("link").unsetLink().run(); return; }
    if (!/^(https?:\/\/|mailto:)/i.test(href.trim())) return;
    chain().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };
  return (
    <div role="toolbar" aria-label={t("projectDocs.editor.formatting")} className="flex flex-wrap items-center gap-0.5">
      <ToolButton label={t("projectDocs.editor.heading2")} active={editor.isActive("heading", { level: 2 })} onClick={() => chain().toggleHeading({ level: 2 }).run()}><Heading2 className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.heading3")} active={editor.isActive("heading", { level: 3 })} onClick={() => chain().toggleHeading({ level: 3 }).run()}><Heading3 className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.bold")} active={editor.isActive("bold")} onClick={() => chain().toggleBold().run()}><Bold className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.italic")} active={editor.isActive("italic")} onClick={() => chain().toggleItalic().run()}><Italic className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.underline")} active={editor.isActive("underline")} onClick={() => chain().toggleUnderline().run()}><Underline className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.highlight")} active={editor.isActive("highlight")} onClick={() => chain().toggleHighlight().run()}><Highlighter className="size-4" /></ToolButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
      <ToolButton label={t("projectDocs.editor.bullets")} active={editor.isActive("bulletList")} onClick={() => chain().toggleBulletList().run()}><List className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.numbers")} active={editor.isActive("orderedList")} onClick={() => chain().toggleOrderedList().run()}><ListOrdered className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.checklist")} active={editor.isActive("taskList")} onClick={() => chain().toggleTaskList().run()}><ListChecks className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.quote")} active={editor.isActive("blockquote")} onClick={() => chain().toggleBlockquote().run()}><Quote className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.table")} active={editor.isActive("table")} onClick={() => (editor.isActive("table") ? chain().addRowAfter().run() : chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}><Table2 className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.link")} active={editor.isActive("link")} onClick={link}><Link2 className="size-4" /></ToolButton>
      <TaskPicker editor={editor} tasks={tasks} />
      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
      <ToolButton label={t("projectDocs.editor.undo")} onClick={() => chain().undo().run()}><Undo2 className="size-4" /></ToolButton>
      <ToolButton label={t("projectDocs.editor.redo")} onClick={() => chain().redo().run()}><Redo2 className="size-4" /></ToolButton>
      {editor.isActive("table") && (
        <span className="ms-2 flex gap-1 text-xs">
          <Button type="button" variant="outline" size="sm" className="h-7" onClick={() => chain().addColumnAfter().run()}>{t("projectDocs.editor.addColumn")}</Button>
          <Button type="button" variant="outline" size="sm" className="h-7" onClick={() => chain().deleteRow().run()}>{t("projectDocs.editor.deleteRow")}</Button>
          <Button type="button" variant="outline" size="sm" className="h-7" onClick={() => chain().deleteTable().run()}>{t("projectDocs.editor.deleteTable")}</Button>
        </span>
      )}
    </div>
  );
}

/** The page body. `docKey` changes when another page (or a restored version) is shown, which reloads the content. */
export function DocEditor({ docKey, content, editable, tasks, onChange, toolbarEnd, header }: {
  docKey: string; content: JSONContent; editable: boolean; tasks: PickableTask[]; onChange?: (content: JSONContent) => void; toolbarEnd?: React.ReactNode; header?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const exts = useMemo(() => extensions(t("projectDocs.editor.placeholder")), [t]);
  const editor = useEditor({
    extensions: exts,
    content,
    editable,
    immediatelyRender: true,
    editorProps: { attributes: { class: "doc-body min-h-80 outline-none", "aria-label": t("projectDocs.editor.body") } },
    onUpdate: ({ editor: current }) => onChange?.(current.getJSON()),
  }, [docKey, editable]);

  if (!editor) return null;
  return (
    <div className="flex flex-col">
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
          <Toolbar editor={editor} tasks={tasks} />
          {toolbarEnd}
        </div>
      )}
      {!editable && toolbarEnd && <div className="flex justify-end border-b border-border px-3 py-2">{toolbarEnd}</div>}
      <div className="px-6 pb-6 pt-5 sm:px-10">
        {header}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
