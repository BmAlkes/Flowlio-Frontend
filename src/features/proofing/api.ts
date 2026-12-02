import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export type ReviewStatus = "draft" | "sent" | "approved" | "changes";
export type Version = {
  id: string; number: number; fileUrl: string; fileName: string; mimeType: string; pageCount: number; createdAt: string;
  uploadedByName: string | null; decision: "approved" | "changes" | null; decidedAt: string | null; decidedByName: string | null; decisionNote: string | null;
};
export type Comment = {
  id: string; versionId: string; parentId: string | null; number: number | null; x: number | null; y: number | null; page: number; body: string;
  authorKind: "member" | "client"; authorName: string | null; authorId: string | null; visibility: "internal" | "client"; status: "open" | "resolved";
  taskId: string | null; createdAt: string; resolvedAt: string | null;
};
export type Review = {
  id: string; title: string; status: ReviewStatus; projectId: string; projectName: string; taskId: string | null; taskTitle: string | null; hasClient: boolean;
  versions: Version[]; comments: Comment[]; access: { comment: boolean; manage: boolean; decide: boolean; client: boolean; createTasks: boolean };
};
export type ReviewSummary = {
  id: string; title: string; status: ReviewStatus; projectId: string; projectName: string; taskId: string | null; taskTitle: string | null;
  version: number; fileUrl: string; fileUrls?: string[]; mimeType: string; fileName: string; openPins: number; updatedAt: string; canDecide: boolean;
};
export type FileInput = { data: string; name: string } | { attachmentUrl: string; name: string };

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;
export const MAX_FILE_BYTES = 7 * 1024 * 1024;
export const ACCEPTED = "image/png,image/jpeg,image/webp,image/gif,application/pdf";

export function useReviews(filter: { taskId?: string; projectId?: string } = {}) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["proofs", scope, filter], queryFn: async () => unwrap<ReviewSummary[]>(await axios.get("/proofs", { params: filter })) });
}

export function useReview(id: string | undefined) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["proof", scope, id], enabled: !!id, refetchInterval: 20_000, queryFn: async () => unwrap<Review>(await axios.get(`/proofs/${encodeURIComponent(id!)}`)) });
}

/** Every change returns (or leads to) the fresh review; the list is refreshed too. */
function useReviewMutation<I, O>(run: (input: I) => Promise<O>, reviewId?: string) {
  const cache = useQueryClient();
  const scope = useDataScope();
  return useMutation({
    mutationFn: run,
    onSuccess: result => {
      if (result && typeof result === "object" && "versions" in result) cache.setQueryData(["proof", scope, (result as unknown as Review).id], result);
      else if (reviewId) void cache.invalidateQueries({ queryKey: ["proof", scope, reviewId] });
      void cache.invalidateQueries({ queryKey: ["proofs"] });
    },
  });
}

const path = (id: string) => `/proofs/${encodeURIComponent(id)}`;
export const useCreateReview = () => useReviewMutation(async (input: { projectId: string; taskId?: string | null; title: string; file: FileInput }) => unwrap<{ id: string }>(await axios.post("/proofs", input, { timeout: 120_000 })));
export const useNewVersion = (id: string) => useReviewMutation(async (file: FileInput) => unwrap<Review>(await axios.post(`${path(id)}/versions`, { file }, { timeout: 120_000 })), id);
export const useSendReview = (id: string) => useReviewMutation(async () => unwrap<Review>(await axios.post(`${path(id)}/send`)), id);
export const useDecide = (id: string) => useReviewMutation(async (input: { decision: "approved" | "changes"; note?: string }) => unwrap<Review>(await axios.post(`${path(id)}/decision`, input)), id);
export const useAddComment = (id: string) => useReviewMutation(async (input: { versionId: string; body: string; parentId?: string; x?: number; y?: number; page?: number; visibility?: "internal" | "client" }) => unwrap<{ id: string; number: number | null }>(await axios.post(`${path(id)}/comments`, input)), id);
export const useCommentStatus = (id: string) => useReviewMutation(async ({ commentId, status }: { commentId: string; status: "open" | "resolved" }) => unwrap<{ id: string }>(await axios.patch(`${path(id)}/comments/${encodeURIComponent(commentId)}`, { status })), id);
export const useCommentToTask = (id: string) => useReviewMutation(async (commentId: string) => unwrap<{ taskId: string }>(await axios.post(`${path(id)}/comments/${encodeURIComponent(commentId)}/task`)), id);
export const useDeleteReview = () => useReviewMutation(async (id: string) => unwrap<{ id: string }>(await axios.delete(path(id))));

export const isPdf = (mimeType: string) => mimeType === "application/pdf";

/** Cloudinary renders any PDF page as an image: /upload/pg_N/... with a .jpg extension. Other hosts get the file as is. */
export function pageImage(url: string, page: number) {
  if (!/res\.cloudinary\.com\/.+\/upload\//.test(url)) return url;
  return url.replace("/upload/", `/upload/pg_${page}/`).replace(/\.pdf(\?.*)?$/i, ".jpg$1");
}

export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const errorCode = (error: unknown) => (error as { response?: { data?: { code?: string } } })?.response?.data?.code ?? "UNKNOWN";
