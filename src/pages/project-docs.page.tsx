import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, BookOpen, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { JSONContent } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useUser } from "@/providers/user.provider";
import { useFetchTasks } from "@/hooks/usefetchtasks";
import { errorCode, useCreateDoc, useDeleteDoc, useDoc, useDocList, useSaveDoc, type Doc, type DocSummary, type Visibility } from "@/features/project-docs/api";
import { DocEditor } from "@/features/project-docs/DocEditor";
import { DocSidebar } from "@/features/project-docs/DocSidebar";
import { DocTree } from "@/features/project-docs/DocTree";
import { TaskStatusContext } from "@/features/project-docs/TaskRef";
import { templateContent } from "@/features/project-docs/templates";

type SaveState = "idle" | "pending" | "saving" | "saved" | "conflict" | "error";
const SAVE_DELAY = 1000;

export default function ProjectDocsPage() {
  const { id: projectId = "" } = useParams();
  const { t, i18n } = useTranslation();
  const { data: session } = useUser();
  const portal = session?.user?.role === "client";
  const [params, setParams] = useSearchParams();
  const list = useDocList(projectId);
  const docs = list.data?.docs ?? [];
  const canEdit = !!list.data?.canEdit;
  const selectedId = params.get("doc") ?? docs[0]?.id ?? null;
  const current = useDoc(selectedId);
  const projectTasks = useFetchTasks({ projectId }, { enabled: canEdit && !!projectId });
  const create = useCreateDoc(projectId);
  const save = useSaveDoc();
  const remove = useDeleteDoc();

  const [title, setTitle] = useState("");
  const [state, setState] = useState<SaveState>("idle");
  const [editorKey, setEditorKey] = useState("");
  const [deleting, setDeleting] = useState<DocSummary | null>(null);
  const pending = useRef<{ title?: string; content?: JSONContent }>({});
  const revision = useRef(0);
  const docRef = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const saving = useRef<Promise<void> | null>(null);

  const back = portal ? `/clients/projects/view/${encodeURIComponent(projectId)}` : `/dashboard/project/view/${encodeURIComponent(projectId)}`;
  useEffect(() => { document.title = `${t("projectDocs.title")} · ${list.data?.projectName ?? ""} - Flowlio`; }, [t, list.data?.projectName]);

  // A newly opened page (or a different one) replaces what the editor shows.
  const loaded = current.data;
  useEffect(() => {
    if (!loaded || docRef.current === loaded.id) return;
    docRef.current = loaded.id;
    revision.current = loaded.revision;
    pending.current = {};
    setTitle(loaded.title);
    setEditorKey(`${loaded.id}:${loaded.revision}`);
    setState("idle");
  }, [loaded]);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (saving.current) await saving.current;
    const docId = docRef.current;
    const changes = pending.current;
    if (!docId || (!changes.title && !changes.content)) return;
    pending.current = {};
    setState("saving");
    saving.current = (async () => {
      try {
        const saved = await save.mutateAsync({ id: docId, revision: revision.current, ...changes, ...(changes.title !== undefined && !changes.title.trim() ? { title: undefined } : {}) });
        revision.current = saved.revision;
        setState(Object.keys(pending.current).length ? "pending" : "saved");
      } catch (error) {
        pending.current = { ...changes, ...pending.current };
        setState(errorCode(error) === "DOC_CHANGED" ? "conflict" : "error");
      } finally {
        saving.current = null;
      }
    })();
    await saving.current;
  }, [save]);

  const schedule = (changes: { title?: string; content?: JSONContent }) => {
    if (state === "conflict") return;
    pending.current = { ...pending.current, ...changes };
    setState("pending");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { void flush(); }, SAVE_DELAY);
  };

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (Object.keys(pending.current).length) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => { window.removeEventListener("beforeunload", warn); void flush(); };
  }, [flush]);

  const select = async (docId: string) => {
    await flush();
    docRef.current = null;
    const next = new URLSearchParams(params);
    next.set("doc", docId);
    setParams(next, { replace: true });
  };
  const setVisibility = async (visibility: Visibility) => {
    if (!loaded) return;
    await flush();
    try {
      const saved = await save.mutateAsync({ id: loaded.id, revision: revision.current, visibility });
      revision.current = saved.revision;
      toast.success(t(visibility === "client" ? "projectDocs.sharedWithClient" : "projectDocs.teamOnlyNow"));
    } catch (error) {
      toast.error(t(errorCode(error) === "DOC_CHANGED" ? "projectDocs.errors.changed" : "projectDocs.errors.generic"));
    }
  };
  const reload = async () => {
    pending.current = {};
    docRef.current = null;
    await current.refetch();
  };
  const restored = (doc: Doc) => { docRef.current = null; revision.current = doc.revision; setTitle(doc.title); setEditorKey(`${doc.id}:${doc.revision}`); docRef.current = doc.id; };
  const createPage = async (input: { title: string; parentId: string | null; template: Parameters<typeof templateContent>[0] }) => {
    try {
      const doc = await create.mutateAsync({ title: input.title, parentId: input.parentId, content: templateContent(input.template, t) });
      await select(doc.id);
    } catch (error) {
      toast.error(t(errorCode(error) === "TOO_MANY_DOCS" ? "projectDocs.errors.tooMany" : "projectDocs.errors.generic"));
    }
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      if (deleting.id === selectedId) { docRef.current = null; const next = new URLSearchParams(params); next.delete("doc"); setParams(next, { replace: true }); }
      setDeleting(null);
    } catch { toast.error(t("projectDocs.errors.generic")); }
  };

  const pickable = useMemo(() => (projectTasks.data?.data ?? []).map(task => ({ id: task.id, title: task.title })), [projectTasks.data]);
  const taskContext = useMemo(() => {
    const tasks = new Map((loaded?.tasks ?? []).map(task => [task.id, task]));
    for (const task of projectTasks.data?.data ?? []) tasks.set(task.id, { id: task.id, title: task.title, status: task.status });
    return { tasks, taskLink: (taskId: string) => (portal ? null : `/dashboard/task-management?task=${encodeURIComponent(taskId)}`) };
  }, [loaded?.tasks, projectTasks.data, portal]);

  if (list.isLoading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("projectDocs.loading")} /></div>;
  if (list.isError) {
    return (
      <div className="space-y-3 py-16 text-center">
        <p role="alert" className="text-sm text-muted-foreground">{t("projectDocs.notFound")}</p>
        <Button asChild variant="outline"><Link to={portal ? "/clients/projects" : "/dashboard/project"}>{t("projectDocs.back")}</Link></Button>
      </div>
    );
  }
  const saveLabel = { idle: "", pending: t("projectDocs.saving"), saving: t("projectDocs.saving"), saved: t("projectDocs.saved"), conflict: "", error: t("projectDocs.errors.saveFailed") }[state];
  const editable = canEdit && state !== "conflict";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="size-9 shrink-0"><Link to={back} aria-label={t("projectDocs.back")}><ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" /></Link></Button>
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{list.data?.projectName}</p>
          <h1 className="flex items-center gap-2 text-2xl font-semibold"><BookOpen className="size-5 text-[#1797B9]" aria-hidden="true" />{t("projectDocs.title")}</h1>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <div className="w-full lg:w-64 lg:shrink-0">
          <DocTree docs={docs} selectedId={selectedId} canEdit={canEdit} creating={create.isPending} onSelect={id => void select(id)} onCreate={createPage} onDelete={setDeleting} />
        </div>

        <article className="min-w-0 flex-[999_1_30rem] rounded-xl border border-border bg-card">
          {!selectedId ? (
            <div className="flex flex-col items-center gap-2 px-6 py-20 text-center">
              <BookOpen className="size-8 text-[#1797B9]" aria-hidden="true" />
              <p className="font-medium">{t(canEdit ? "projectDocs.emptyTitle" : "projectDocs.emptyClient")}</p>
              {canEdit && <p className="max-w-md text-sm text-muted-foreground">{t("projectDocs.emptyText")}</p>}
            </div>
          ) : current.isLoading || !loaded || !editorKey ? (
            <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("projectDocs.loading")} /></div>
          ) : (
            <TaskStatusContext.Provider value={taskContext}>
              {state === "conflict" && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eb6834]/40 bg-[#eb6834]/10 px-4 py-3 text-sm text-[#8a3a12] dark:text-[#f4a27c]">
                  {t("projectDocs.conflict")}
                  <Button size="sm" variant="outline" onClick={() => void reload()}>{t("projectDocs.reload")}</Button>
                </div>
              )}
              <DocEditor
                docKey={editorKey}
                content={loaded.content}
                editable={editable}
                tasks={pickable}
                onChange={content => schedule({ content })}
                toolbarEnd={canEdit ? (
                  <div role="radiogroup" aria-label={t("projectDocs.whoSees")} className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">{t("projectDocs.whoSees")}</span>
                    <span className="flex overflow-hidden rounded-md border border-border">
                      {(["team", "client"] as const).map(option => (
                        <button key={option} type="button" role="radio" aria-checked={loaded.visibility === option} onClick={() => loaded.visibility !== option && void setVisibility(option)}
                          className={`px-2.5 py-1.5 font-medium ${loaded.visibility === option ? (option === "client" ? "bg-[#eb6834]/20 text-[#8a3a12] dark:text-[#f4a27c]" : "bg-[#1797b9]/15 text-[#0b4a5b] dark:text-[#7fd0e6]") : "text-muted-foreground"}`}>
                          {t(`projectDocs.visibility.${option}`)}
                        </button>
                      ))}
                    </span>
                  </div>
                ) : undefined}
                header={(
                  <div className="mb-3 space-y-2">
                    <p className="text-xs text-muted-foreground" aria-live="polite">
                      {loaded.updatedByName ? t("projectDocs.editedBy", { who: loaded.updatedByName, when: new Date(loaded.updatedAt).toLocaleString(i18n.language, { dateStyle: "short", timeStyle: "short" }) }) : ""}
                      {saveLabel && <span className="ms-2">· {saveLabel}</span>}
                    </p>
                    {editable
                      ? <input aria-label={t("projectDocs.pageTitle")} maxLength={200} value={title} onChange={event => { setTitle(event.target.value); schedule({ title: event.target.value }); }}
                          className="w-full bg-transparent text-3xl font-bold outline-none placeholder:text-muted-foreground" placeholder={t("projectDocs.pageTitle")} />
                      : <h2 className="text-3xl font-bold">{title}</h2>}
                    {canEdit && loaded.visibility === "client" && <p className="rounded-md bg-[#eb6834]/10 px-3 py-2 text-sm text-[#8a3a12] dark:text-[#f4a27c]">{t("projectDocs.clientNotice")}</p>}
                  </div>
                )}
              />
            </TaskStatusContext.Provider>
          )}
        </article>

        {loaded && selectedId === loaded.id && (
          <div className="w-full lg:w-64 lg:shrink-0">
            <DocSidebar doc={loaded} showHistory={canEdit} onRestored={restored} />
          </div>
        )}
      </div>

      <Dialog open={!!deleting} onOpenChange={value => !value && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("projectDocs.deleteTitle")}</DialogTitle>
            <DialogDescription>{t("projectDocs.deleteText", { title: deleting?.title ?? "" })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>{t("projectDocs.cancel")}</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => void confirmDelete()}>{t("projectDocs.deleteConfirm")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
