import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { FileCheck2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isPdf, pageImage, useReview, useReviews, type ReviewSummary } from "@/features/proofing/api";
import { ReviewView, StatusBadge } from "@/features/proofing/ReviewView";

/** Reviews list. `portal` is the client's "Aprovações": what waits for them first. */
export function ProofsList({ portal = false }: { portal?: boolean }) {
  const { t, i18n } = useTranslation();
  const { data: reviews, isLoading, isError } = useReviews();
  const base = portal ? "/clients/approvals" : "/dashboard/proofs";
  useEffect(() => { document.title = `${t("proofing.title")} - Flowlio`; }, [t]);
  const sorted = [...(reviews ?? [])].sort((a, b) => Number(b.canDecide) - Number(a.canDecide));
  const when = (value: string) => new Date(value).toLocaleDateString(i18n.language, { dateStyle: "medium" });
  const thumb = (review: ReviewSummary) => (isPdf(review.mimeType) ? pageImage(review.fileUrl, 1) : review.fileUrl);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t("proofing.title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t(portal ? "proofing.subtitleClient" : "proofing.subtitle")}</p>
      </div>
      {isLoading ? <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("proofing.loading")} /></div>
        : isError ? <p role="alert" className="text-sm text-destructive">{t("proofing.loadFailed")}</p>
        : !sorted.length ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
            <FileCheck2 className="size-8 text-[#1797B9]" aria-hidden="true" />
            <p className="font-medium">{t(portal ? "proofing.emptyClient" : "proofing.empty")}</p>
            {!portal && <p className="max-w-md text-sm text-muted-foreground">{t("proofing.emptyHint")}</p>}
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {sorted.map(review => (
              <li key={review.id}>
                <Link to={`${base}/${review.id}`} className="block overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-[#1797ba]">
                  <img src={thumb(review)} alt="" className="h-36 w-full bg-muted object-cover" loading="lazy" />
                  <div className="space-y-1.5 p-3">
                    <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-semibold">{review.title}</span><StatusBadge status={review.status} /></div>
                    <p className="truncate text-xs text-muted-foreground">{review.projectName}{review.taskTitle ? ` · ${review.taskTitle}` : ""}</p>
                    <p className="text-xs text-muted-foreground">v{review.version} · {when(review.updatedAt)}{review.openPins ? ` · ${t("proofing.openPins", { count: review.openPins })}` : ""}</p>
                    {review.canDecide && <p className="text-xs font-semibold text-[#11718c] dark:text-[#55bdd9]">{t("proofing.waitingYou")}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
    </div>
  );
}

export function ProofDetail({ portal = false }: { portal?: boolean }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const { data: review, isLoading, isError } = useReview(id);
  const back = portal ? "/clients/approvals" : "/dashboard/proofs";
  useEffect(() => { document.title = `${review?.title ?? t("proofing.title")} - Flowlio`; }, [review?.title, t]);
  if (isLoading) return <div className="flex justify-center py-24"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-label={t("proofing.loading")} /></div>;
  if (isError || !review) {
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-center">
        <p role="alert" className="font-medium">{t("proofing.notFound")}</p>
        <Button asChild variant="outline"><Link to={back}>{t("proofing.back")}</Link></Button>
      </div>
    );
  }
  return <ReviewView review={review} taskLink={taskId => (portal ? null : `/dashboard/task-management?task=${encodeURIComponent(taskId)}`)} />;
}

export default function ProofsPage() {
  const { id } = useParams();
  return id ? <ProofDetail /> : <ProofsList />;
}
