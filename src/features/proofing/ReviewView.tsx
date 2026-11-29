import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Check, ExternalLink, ListTodo, Loader2, RotateCcw, Send, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  ACCEPTED, errorCode, isPdf, MAX_FILE_BYTES, readFile, useAddComment, useCommentStatus, useCommentToTask, useDecide, useNewVersion, useSendReview,
  type Comment, type Review,
} from "./api";
import { PinMarker, ProofCanvas, type Draft } from "./ProofCanvas";

const STATUS_STYLE: Record<Review["status"], string> = {
  draft: "bg-muted text-muted-foreground",
  sent: "bg-[#1797b9]/10 text-[#0c5568] dark:text-[#55bdd9]",
  changes: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  approved: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
};

export function StatusBadge({ status }: { status: Review["status"] }) {
  const { t } = useTranslation();
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}>{t(`proofing.status.${status}`)}</span>;
}

export function ReviewView({ review, taskLink }: { review: Review; taskLink: (taskId: string) => string | null }) {
  const { t, i18n } = useTranslation();
  const latest = review.versions.at(-1)!;
  const [versionId, setVersionId] = useState(latest.id);
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [askingChanges, setAskingChanges] = useState(false);
  const upload = useRef<HTMLInputElement>(null);
  const addComment = useAddComment(review.id);
  const setStatus = useCommentStatus(review.id);
  const toTask = useCommentToTask(review.id);
  const decide = useDecide(review.id);
  const send = useSendReview(review.id);
  const newVersion = useNewVersion(review.id);
  const version = review.versions.find(item => item.id === versionId) ?? latest;
  const isLatest = version.id === latest.id;
  const when = (value: string) => new Date(value).toLocaleString(i18n.language, { dateStyle: "short", timeStyle: "short" });
  const fail = (error: unknown) => toast.error(t(`proofing.errors.${errorCode(error)}`, { defaultValue: t("proofing.errors.generic") }));

  // A new version opens on arrival; refetches of the same versions keep the one the person is looking at.
  const latestId = latest.id;
  useEffect(() => { setVersionId(latestId); }, [latestId]);
  useEffect(() => { setPage(1); setDraft(null); }, [versionId]);

  const pins = useMemo(() => review.comments.filter(comment => !comment.parentId && comment.versionId === version.id)
    .sort((a, b) => (a.status === b.status ? (a.number ?? 0) - (b.number ?? 0) : a.status === "open" ? -1 : 1)), [review.comments, version.id]);
  const repliesOf = (pin: Comment) => review.comments.filter(comment => comment.parentId === pin.id);
  const openCount = pins.filter(pin => pin.status === "open").length;
  const canPin = review.access.comment && isLatest && review.status !== "approved";

  const submitPin = (body: string, visibility: "internal" | "client") => {
    if (!draft) return;
    addComment.mutate({ versionId: version.id, body, x: draft.x, y: draft.y, page, visibility }, {
      onSuccess: result => { setDraft(null); setActive(result.id); }, onError: fail,
    });
  };
  const uploadVersion = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) { toast.error(t("proofing.errors.FILE_TOO_LARGE")); return; }
    try { await newVersion.mutateAsync({ data: await readFile(file), name: file.name }); toast.success(t("proofing.versionUploaded")); } catch (error) { fail(error); }
  };

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground" aria-label={t("proofing.breadcrumb")}>
        <span>{review.projectName}</span>
        {review.taskTitle && <><span aria-hidden="true">/</span>{review.taskId && taskLink(review.taskId) ? <Link className="text-[#11718c] hover:underline dark:text-[#55bdd9]" to={taskLink(review.taskId)!}>{review.taskTitle}</Link> : <span>{review.taskTitle}</span>}</>}
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{review.title}</h1>
        <StatusBadge status={review.status} />
        <div role="tablist" aria-label={t("proofing.versions")} className="ms-auto flex gap-1 rounded-lg border border-border bg-card p-1">
          {review.versions.map(item => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === version.id} onClick={() => setVersionId(item.id)}
              className={`min-h-8 rounded-md px-3 text-sm ${item.id === version.id ? "bg-[#1797b9] font-semibold text-white" : "text-muted-foreground hover:bg-muted"}`}>
              v{item.number}{item.id === latest.id ? ` · ${t("proofing.current")}` : ""}
            </button>
          ))}
        </div>
        {review.access.manage && review.status !== "approved" && (
          <>
            <input ref={upload} type="file" accept={ACCEPTED} className="hidden" onChange={event => { void uploadVersion(event.target.files?.[0]); event.target.value = ""; }} />
            <Button variant="outline" disabled={newVersion.isPending} onClick={() => upload.current?.click()}>
              {newVersion.isPending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Upload className="size-4" aria-hidden="true" />}{t("proofing.uploadVersion", { number: latest.number + 1 })}
            </Button>
          </>
        )}
        {review.access.manage && review.status === "draft" && review.hasClient && (
          <Button className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={send.isPending} onClick={() => send.mutate(undefined, { onSuccess: () => toast.success(t("proofing.sent")), onError: fail })}>
            <Send className="size-4" aria-hidden="true" />{t("proofing.sendToClient")}
          </Button>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label={t("proofing.file")} className="min-w-0 space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="flex-1">{canPin ? t(review.access.client ? "proofing.hintClient" : "proofing.hintTeam") : !isLatest ? t("proofing.oldVersion") : null}</span>
            {isPdf(version.mimeType) && version.pageCount > 1 && (
              <label className="flex items-center gap-2">{t("proofing.page")}
                <select className="h-8 rounded-md border border-border bg-background px-2" value={page} onChange={event => { setPage(Number(event.target.value)); setDraft(null); }}>
                  {Array.from({ length: version.pageCount }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
                </select>
              </label>
            )}
            <a href={version.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#11718c] hover:underline dark:text-[#55bdd9]">{version.fileName}<ExternalLink className="size-3.5" aria-hidden="true" /></a>
          </div>
          <ProofCanvas version={version} page={page} pins={pins.filter(pin => pin.page === page)} activeId={active} canPin={canPin} draft={draft} onDraft={setDraft}
            onSelect={id => setActive(id)} onSubmitDraft={submitPin} showInternalToggle={!review.access.client} submitting={addComment.isPending} />
        </section>

        <aside className="space-y-3" aria-label={t("proofing.pins")}>
          {review.access.decide && isLatest && (
            <section className="space-y-2 rounded-xl border border-border bg-card p-4">
              <h2 className="font-semibold">{t("proofing.decision.title", { number: latest.number })}</h2>
              {!askingChanges ? (
                <>
                  <Button className="h-11 w-full bg-[#15803d] text-white hover:bg-[#166534]" disabled={decide.isPending} onClick={() => decide.mutate({ decision: "approved" }, { onSuccess: () => toast.success(t("proofing.decision.approvedToast")), onError: fail })}>
                    <Check className="size-4" aria-hidden="true" />{t("proofing.decision.approve")}
                  </Button>
                  <Button variant="outline" className="h-11 w-full" onClick={() => setAskingChanges(true)}>{t("proofing.decision.changes", { count: openCount })}</Button>
                </>
              ) : (
                <form className="space-y-2" onSubmit={event => { event.preventDefault(); decide.mutate({ decision: "changes", note: note.trim() || undefined }, { onSuccess: () => { setAskingChanges(false); setNote(""); }, onError: fail }); }}>
                  <label className="flex flex-col gap-1 text-sm">{t("proofing.decision.note")}
                    <textarea rows={3} maxLength={2000} value={note} onChange={event => setNote(event.target.value)} className="rounded-md border border-border bg-background p-2" />
                  </label>
                  <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => setAskingChanges(false)}>{t("proofing.cancel")}</Button><Button type="submit" disabled={decide.isPending}>{t("proofing.decision.sendChanges")}</Button></div>
                </form>
              )}
              <p className="text-xs text-muted-foreground">{t("proofing.decision.record")}</p>
            </section>
          )}
          {version.decision && (
            <p className={`rounded-xl p-3 text-sm ${version.decision === "approved" ? "bg-green-50 text-green-900 dark:bg-green-900/30 dark:text-green-100" : "bg-amber-50 text-amber-950 dark:bg-amber-900/30 dark:text-amber-100"}`} role="status">
              {t(`proofing.decision.${version.decision}Line`, { who: version.decidedByName ?? "—", when: version.decidedAt ? when(version.decidedAt) : "" })}
              {version.decisionNote && <span className="mt-1 block">“{version.decisionNote}”</span>}
            </p>
          )}

          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-baseline gap-2"><h2 className="font-semibold">{t("proofing.pins")}</h2>
              <span className="text-xs text-muted-foreground">{t("proofing.pinCounts", { open: openCount, resolved: pins.length - openCount })}</span></div>
            {!pins.length && <p className="text-sm text-muted-foreground">{t(canPin ? "proofing.noPinsYet" : "proofing.noPins")}</p>}
            {pins.map(pin => (
              <PinCard key={pin.id} pin={pin} replies={repliesOf(pin)} review={review} active={pin.id === active} onSelect={() => { setActive(pin.id); setPage(pin.page); }}
                when={when} taskLink={taskLink} onReply={body => addComment.mutate({ versionId: version.id, body, parentId: pin.id }, { onError: fail })}
                onStatus={status => setStatus.mutate({ commentId: pin.id, status }, { onError: fail })}
                onTask={() => toTask.mutate(pin.id, { onSuccess: () => toast.success(t("proofing.taskCreated")), onError: fail })} busy={toTask.isPending} />
            ))}
          </section>
          <p className="text-xs text-muted-foreground">
            {t("proofing.history")}: {review.versions.map(item => t("proofing.historyItem", { number: item.number, when: when(item.createdAt), who: item.uploadedByName ?? "—" })).join(" · ")}
          </p>
        </aside>
      </div>
    </div>
  );
}

function PinCard({ pin, replies, review, active, onSelect, when, taskLink, onReply, onStatus, onTask, busy }: {
  pin: Comment; replies: Comment[]; review: Review; active: boolean; onSelect: () => void; when: (value: string) => string; taskLink: (taskId: string) => string | null;
  onReply: (body: string) => void; onStatus: (status: "open" | "resolved") => void; onTask: () => void; busy: boolean;
}) {
  const { t } = useTranslation();
  const [replying, setReplying] = useState(false);
  const [body, setBody] = useState("");
  const resolved = pin.status === "resolved";
  const who = (comment: Comment) => `${comment.authorName ?? "—"} · ${t(comment.authorKind === "client" ? "proofing.client" : "proofing.team")}`;
  return (
    <article className={`space-y-2 rounded-xl border p-3 ${active ? "border-[#1797b9] bg-[#1797b9]/5" : resolved ? "border-border opacity-80" : "border-[#b6dfe9] bg-[#f0f9fb] dark:border-[#1797b9]/40 dark:bg-[#1797b9]/10"}`}>
      <button type="button" className="flex w-full items-start gap-2 text-start" onClick={onSelect}>
        <PinMarker number={pin.number ?? 0} resolved={resolved} label={t("proofing.showPin", { number: pin.number })} />
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">
          <strong className="text-foreground">{who(pin)}</strong> · {when(pin.createdAt)}
          {pin.visibility === "internal" && <span className="ms-1 rounded bg-muted px-1.5 py-0.5 text-[11px]">{t("proofing.internalBadge")}</span>}
        </span>
      </button>
      <p className={`whitespace-pre-wrap text-sm ${resolved ? "text-muted-foreground line-through" : ""}`}>{pin.body}</p>
      {replies.map(reply => (
        <p key={reply.id} className="border-s-2 border-border ps-2 text-sm"><strong>{reply.authorName ?? "—"}</strong> <span className="whitespace-pre-wrap">{reply.body}</span></p>
      ))}
      {pin.taskId && taskLink(pin.taskId) && (
        <Link to={taskLink(pin.taskId)!} className="flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs text-blue-900 dark:bg-blue-900/30 dark:text-blue-100"><ListTodo className="size-3.5" aria-hidden="true" />{t("proofing.becameTask")}</Link>
      )}
      {replying ? (
        <form className="space-y-2" onSubmit={event => { event.preventDefault(); if (body.trim()) { onReply(body.trim()); setBody(""); setReplying(false); } }}>
          <textarea autoFocus rows={2} maxLength={4000} aria-label={t("proofing.replyTo", { number: pin.number })} value={body} onChange={event => setBody(event.target.value)} className="w-full rounded-md border border-border bg-background p-2 text-sm" />
          <div className="flex gap-2"><Button type="button" size="sm" variant="outline" onClick={() => setReplying(false)}>{t("proofing.cancel")}</Button><Button type="submit" size="sm" disabled={!body.trim()}>{t("proofing.reply")}</Button></div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {review.access.comment && <Button size="sm" variant="outline" onClick={() => setReplying(true)}>{t("proofing.reply")}</Button>}
          {review.access.createTasks && !pin.taskId && <Button size="sm" variant="outline" disabled={busy} onClick={onTask}>{t("proofing.toTask")}</Button>}
          {review.access.manage && (resolved
            ? <Button size="sm" variant="ghost" onClick={() => onStatus("open")}><RotateCcw className="size-3.5" aria-hidden="true" />{t("proofing.reopen")}</Button>
            : <Button size="sm" className="bg-[#15803d] text-white hover:bg-[#166534]" onClick={() => onStatus("resolved")}>{t("proofing.resolve")}</Button>)}
        </div>
      )}
    </article>
  );
}
