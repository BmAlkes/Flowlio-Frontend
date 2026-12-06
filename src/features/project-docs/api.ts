import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { JSONContent } from "@tiptap/react";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export type Visibility = "team" | "client";
export type DocSummary = {
  id: string; parentId: string | null; title: string; visibility: Visibility; position: number;
  source: string | null; updatedAt: string; updatedByName: string | null;
};
export type DocList = { canEdit: boolean; projectName: string; docs: DocSummary[] };
export type LinkedTask = { id: string; title: string; status: string };
export type Doc = {
  id: string; projectId: string; parentId: string | null; title: string; content: JSONContent; visibility: Visibility;
  revision: number; source: string | null; updatedAt: string; updatedByName: string | null; canEdit: boolean; tasks: LinkedTask[];
};
export type DocVersion = { id: string; title: string; revision: number; createdAt: string; authorName: string | null };

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;
export const errorCode = (error: unknown) => (error as { response?: { data?: { code?: string } } })?.response?.data?.code ?? "";
const enc = encodeURIComponent;

export function useDocList(projectId: string | undefined) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["project-docs", scope, projectId], enabled: !!projectId, queryFn: async () => unwrap<DocList>(await axios.get(`/docs/projects/${enc(projectId!)}`)) });
}

export function useDoc(docId: string | null) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["project-doc", scope, docId], enabled: !!docId, staleTime: 0, queryFn: async () => unwrap<Doc>(await axios.get(`/docs/${enc(docId!)}`)) });
}

export function useDocVersions(docId: string | null, enabled: boolean) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["project-doc-versions", scope, docId], enabled: !!docId && enabled, queryFn: async () => unwrap<DocVersion[]>(await axios.get(`/docs/${enc(docId!)}/versions`)) });
}

function useInvalidate() {
  const client = useQueryClient();
  return () => {
    client.invalidateQueries({ queryKey: ["project-docs"] });
    client.invalidateQueries({ queryKey: ["project-doc-versions"] });
  };
}

export function useCreateDoc(projectId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: { title: string; parentId?: string | null; visibility?: Visibility; content?: JSONContent }) => unwrap<Doc>(await axios.post(`/docs/projects/${enc(projectId)}`, input)),
    onSuccess: invalidate,
  });
}

/** Saves do not refetch the open document: the editor already shows the text, only the list and versions refresh. */
export function useSaveDoc() {
  const invalidate = useInvalidate();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: { id: string; revision: number; title?: string; content?: JSONContent; visibility?: Visibility }) => unwrap<Doc>(await axios.put(`/docs/${enc(id)}`, input)),
    onSuccess: doc => { client.setQueriesData({ queryKey: ["project-doc"] }, (old: Doc | undefined) => (old?.id === doc.id ? doc : old)); invalidate(); },
  });
}

export function useDeleteDoc() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: async (id: string) => unwrap(await axios.delete(`/docs/${enc(id)}`)), onSuccess: invalidate });
}

export function useMoveDoc() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: async ({ id, ...input }: { id: string; parentId: string | null; position: number }) => unwrap(await axios.patch(`/docs/${enc(id)}/move`, input)), onSuccess: invalidate });
}

export function useRestoreVersion() {
  const invalidate = useInvalidate();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, versionId, revision }: { id: string; versionId: string; revision: number }) => unwrap<Doc>(await axios.post(`/docs/${enc(id)}/versions/${enc(versionId)}/restore`, { revision })),
    onSuccess: doc => { client.setQueriesData({ queryKey: ["project-doc"] }, (old: Doc | undefined) => (old?.id === doc.id ? doc : old)); invalidate(); },
  });
}

/** Headings of the document, for the "On this page" outline. */
export function outlineOf(content: JSONContent | undefined) {
  return (content?.content ?? [])
    .filter(node => node.type === "heading" && (node.attrs?.level === 2 || node.attrs?.level === 3))
    .map((node, index) => ({ index, level: node.attrs?.level as number, text: (node.content ?? []).map(child => child.text ?? "").join("").trim() }))
    .filter(item => item.text);
}

/** Tasks mentioned in the document, in order, without repeats. */
export function taskIdsOf(content: JSONContent | undefined): string[] {
  const found: string[] = [];
  const walk = (node: JSONContent) => {
    if (node.type === "taskRef" && typeof node.attrs?.taskId === "string" && !found.includes(node.attrs.taskId)) found.push(node.attrs.taskId);
    node.content?.forEach(walk);
  };
  if (content) walk(content);
  return found;
}

export const isDone = (status: string) => ["completed", "done"].includes(status.toLowerCase());
