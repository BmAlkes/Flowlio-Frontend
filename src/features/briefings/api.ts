import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export const QUESTION_TYPES = ["short", "long", "single", "multi", "date", "file"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export type Question = { id: string; label: string; help?: string; type: QuestionType; required: boolean; options?: string[] };
export type Step = { title: string; questions: Question[] };
export type BriefingForm = {
  id: string; title: string; slug: string; intro: string; steps: Step[]; destination: "lead" | "project";
  notifyUserIds: string[]; status: "draft" | "published"; createdAt: string; updatedAt: string;
};
export type FormListItem = BriefingForm & { responseCount: number; newCount: number };
export type FormDetail = BriefingForm & { orgSlug: string; members: { id: string; name: string }[] };
export type Answer = { questionId: string; label: string; type: QuestionType; value: string | string[] };
export type ResponseFile = { questionId: string; name: string; url: string; type: string; size: number };
export type BriefingResponse = {
  id: string; formId: string; name: string; email: string; phone: string | null; answers: Answer[]; files: ResponseFile[];
  leadId: string | null; projectId: string | null; status: "new" | "lead" | "project" | "archived"; createdAt: string; formTitle?: string;
};
export type PublicForm = { title: string; intro: string; steps: Step[]; organizationName: string; organizationLogo: string | null };
export type Submission = {
  name: string; email: string; phone?: string; consent: true; website?: string;
  answers: Record<string, string | string[]>; files: Record<string, { name: string; data: string }[]>;
};

export const LIMITS = { files: 5, totalBytes: 7 * 1024 * 1024, steps: 10, questions: 60, options: 20 };
export const FILE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf";

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;
export const errorCode = (error: unknown) => (error as { response?: { data?: { code?: string } } })?.response?.data?.code ?? "";

/** The address people open: the app's own origin, the organization slug and the form slug. */
export const publicUrl = (orgSlug: string, slug: string) => `${window.location.origin}/b/${orgSlug}/${slug}`;

export function useBriefings() {
  const scope = useDataScope();
  return useQuery({ queryKey: ["briefings", scope], queryFn: async () => unwrap<{ orgSlug: string; forms: FormListItem[] }>(await axios.get("/briefings")) });
}

export function useBriefing(id: string | undefined) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["briefing", scope, id], enabled: !!id, queryFn: async () => unwrap<FormDetail>(await axios.get(`/briefings/${encodeURIComponent(id!)}`)) });
}

export function useBriefingResponses(id: string | undefined) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["briefing-responses", scope, id], enabled: !!id, queryFn: async () => unwrap<BriefingResponse[]>(await axios.get(`/briefings/${encodeURIComponent(id!)}/responses`)) });
}

export function useBriefingResponse(id: string | null) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["briefing-response", scope, id], enabled: !!id, queryFn: async () => unwrap<BriefingResponse>(await axios.get(`/briefings/responses/${encodeURIComponent(id!)}`)) });
}

export function useCreateBriefing() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: { title: string; steps: Step[]; intro?: string }) => unwrap<BriefingForm>(await axios.post("/briefings", input)),
    onSuccess: () => client.invalidateQueries({ queryKey: ["briefings"] }),
  });
}

export function useUpdateBriefing(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Pick<BriefingForm, "title" | "intro" | "slug" | "steps" | "destination" | "notifyUserIds" | "status">>) =>
      unwrap<BriefingForm>(await axios.put(`/briefings/${encodeURIComponent(id)}`, input)),
    onSuccess: () => { client.invalidateQueries({ queryKey: ["briefing"] }); client.invalidateQueries({ queryKey: ["briefings"] }); },
  });
}

export function useDeleteBriefing() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await axios.delete(`/briefings/${encodeURIComponent(id)}`)),
    onSuccess: () => client.invalidateQueries({ queryKey: ["briefings"] }),
  });
}

function useResponseAction<I>(request: (input: I) => Promise<BriefingResponse>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["briefing-responses"] });
      client.invalidateQueries({ queryKey: ["briefing-response"] });
      client.invalidateQueries({ queryKey: ["briefings"] });
    },
  });
}

export const useResponseLead = () => useResponseAction(async (id: string) => unwrap<BriefingResponse>(await axios.post(`/briefings/responses/${encodeURIComponent(id)}/lead`)));
export const useUpdateResponse = () => useResponseAction(async ({ id, ...input }: { id: string; status?: BriefingResponse["status"]; projectId?: string | null }) =>
  unwrap<BriefingResponse>(await axios.patch(`/briefings/responses/${encodeURIComponent(id)}`, input)));

export function usePublicBriefing(orgSlug: string | undefined, slug: string | undefined) {
  return useQuery({
    queryKey: ["public-briefing", orgSlug, slug], enabled: !!orgSlug && !!slug, retry: false,
    queryFn: async () => unwrap<PublicForm>(await axios.get(`/public/briefings/${encodeURIComponent(orgSlug!)}/${encodeURIComponent(slug!)}`)),
  });
}

export function useSubmitBriefing(orgSlug: string, slug: string) {
  return useMutation({
    mutationFn: async (input: Submission) => unwrap(await axios.post(`/public/briefings/${encodeURIComponent(orgSlug)}/${encodeURIComponent(slug)}`, input)),
  });
}

/** The answers as plain text, for the Lio planner and for copying. */
export function answersAsText(response: Pick<BriefingResponse, "answers" | "files">, filesLabel: string) {
  const lines = response.answers.map(answer => `${answer.label}: ${Array.isArray(answer.value) ? answer.value.join(", ") : answer.value}`);
  if (response.files.length) lines.push(`${filesLabel}: ${response.files.map(file => file.name).join(", ")}`);
  return lines.join("\n");
}

export const newQuestionId = () => `q${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
