import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, FileSearch } from "lucide-react";
import { useReviews, type ReviewSummary } from "./api";

/** Review state per file URL, from every version of every review the person can see. */
export function useReviewByFile() {
  const { data } = useReviews();
  return useMemo(() => {
    const byUrl = new Map<string, ReviewSummary>();
    for (const review of data ?? []) {
      for (const url of review.fileUrls ?? [review.fileUrl]) {
        const current = byUrl.get(url);
        if (!current || current.updatedAt < review.updatedAt) byUrl.set(url, review);
      }
    }
    return byUrl;
  }, [data]);
}

/** "Em revisão" or "Aprovado vN" on a Media Center card. */
export function MediaReviewBadge({ review }: { review: ReviewSummary | undefined }) {
  const { t } = useTranslation();
  if (!review) return null;
  const approved = review.status === "approved";
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-bold shadow-sm ${approved ? "bg-green-600 text-white" : "bg-[#1797b9] text-white"}`}>
      {approved ? <CheckCircle2 className="size-3" aria-hidden="true" /> : <FileSearch className="size-3" aria-hidden="true" />}
      {approved ? t("proofing.media.approved", { version: review.version }) : t("proofing.media.inReview")}
    </span>
  );
}
