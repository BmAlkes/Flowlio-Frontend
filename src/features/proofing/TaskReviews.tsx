import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { FileCheck2, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useUser } from "@/providers/user.provider";
import { ACCEPTED, errorCode, MAX_FILE_BYTES, readFile, useCreateReview, useReviews, type FileInput } from "./api";
import { StatusBadge } from "./ReviewView";

const REVIEWABLE = /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/;

/** The "Revisões" block in task details: reviews of this task and the button that starts one. */
export function TaskReviews({ taskId, projectId, taskTitle, attachments }: { taskId: string; projectId: string; taskTitle: string; attachments?: { name: string; url: string; type: string }[] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: session } = useUser();
  const canCreate = ["superadmin", "subadmin", "user", "operator"].includes(session?.user?.role ?? "");
  const { data: reviews } = useReviews({ taskId });
  const create = useCreateReview();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [choice, setChoice] = useState<string>("");
  const [upload, setUpload] = useState<File | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const files = (attachments ?? []).filter(item => REVIEWABLE.test(item.type) && item.url);

  if (!canCreate && !reviews?.length) return null;

  const start = () => { setTitle(taskTitle); setChoice(files[0]?.url ?? ""); setUpload(null); setOpen(true); };
  const submit = async () => {
    try {
      let file: FileInput;
      if (upload) {
        if (upload.size > MAX_FILE_BYTES) { toast.error(t("proofing.errors.FILE_TOO_LARGE")); return; }
        file = { data: await readFile(upload), name: upload.name };
      } else {
        const attachment = files.find(item => item.url === choice);
        if (!attachment) return;
        file = { attachmentUrl: attachment.url, name: attachment.name };
      }
      const review = await create.mutateAsync({ projectId, taskId, title: title.trim(), file });
      navigate(`/dashboard/proofs/${review.id}`);
    } catch (error) {
      toast.error(t(`proofing.errors.${errorCode(error)}`, { defaultValue: t("proofing.errors.generic") }));
    }
  };

  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4" aria-label={t("proofing.taskSection")}>
      <div className="flex items-center gap-2">
        <FileCheck2 className="size-4 text-[#1797b9]" aria-hidden="true" />
        <h3 className="flex-1 text-sm font-semibold">{t("proofing.taskSection")}</h3>
        {canCreate && <Button size="sm" variant="outline" onClick={start}>{t("proofing.sendForApproval")}</Button>}
      </div>
      {reviews?.length ? (
        <ul className="space-y-1.5">
          {reviews.map(review => (
            <li key={review.id}>
              <Link to={`/dashboard/proofs/${review.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                <span className="min-w-0 flex-1 truncate">{review.title} · v{review.version}</span>
                {review.openPins > 0 && <span className="text-xs text-muted-foreground">{t("proofing.openPins", { count: review.openPins })}</span>}
                <StatusBadge status={review.status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="text-xs text-muted-foreground">{t("proofing.taskEmpty")}</p>}

      {open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{t("proofing.sendForApproval")}</DialogTitle>
              <DialogDescription>{t("proofing.createHint")}</DialogDescription>
            </DialogHeader>
            <form className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(); }}>
              <label className="flex flex-col gap-1 text-sm"><span className="font-medium">{t("proofing.titleLabel")}</span>
                <Input required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} /></label>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium">{t("proofing.whichFile")}</legend>
                {files.map(item => (
                  <label key={item.url} className="flex items-center gap-2 text-sm">
                    <input type="radio" name="proof-file" className="accent-[#1797b9]" checked={!upload && choice === item.url} onChange={() => { setUpload(null); setChoice(item.url); }} />
                    <span className="truncate">{item.name}</span>
                  </label>
                ))}
                <input ref={picker} type="file" accept={ACCEPTED} className="hidden" onChange={event => { const file = event.target.files?.[0]; if (file) setUpload(file); event.target.value = ""; }} />
                <Button type="button" variant="outline" size="sm" onClick={() => picker.current?.click()}><Upload className="size-4" aria-hidden="true" />{upload ? upload.name : t("proofing.uploadNew")}</Button>
                <p className="text-xs text-muted-foreground">{t("proofing.fileRules")}</p>
              </fieldset>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("proofing.cancel")}</Button>
                <Button type="submit" className="bg-[#1797b9] text-white hover:bg-[#11718c]" disabled={!title.trim() || (!upload && !choice) || create.isPending}>
                  {create.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}{t("proofing.create")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
