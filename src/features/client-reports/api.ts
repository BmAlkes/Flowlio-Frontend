import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export const SECTIONS = ["summary", "progress", "done", "next", "waiting", "hours"] as const;
export type Section = (typeof SECTIONS)[number];
export type Sections = Record<Section, boolean>;
export const DEFAULT_SECTIONS: Sections = { summary: true, progress: true, done: true, next: true, waiting: true, hours: false };
export const LANGUAGES = ["pt", "en", "es", "he"] as const;
export type Language = (typeof LANGUAGES)[number];

export type ReportConfig = {
  enabled: boolean; weekday: number; hour: number; timezone: string; language: Language;
  recipients: string[]; sections: Sections; review: boolean; reviewerId?: string | null;
};
export type StoredConfig = ReportConfig & { id: string; projectId: string; lastSentAt: string | null };
export type ProjectRow = {
  projectId: string; projectName: string; status: string | null; clientName: string | null; clientEmail: string | null;
  report: StoredConfig | null; lastRun: { id: string; status: string; sentAt: string | null; sendAt: string } | null;
};
export type Draft = { id: string; projectId: string; projectName: string; sendAt: string };
export type Overview = { projects: ProjectRow[]; drafts: Draft[]; members: { id: string; name: string }[] };
export type Preview = { subject: string; html: string; empty: boolean };
export type Run = { id: string; projectId: string; status: string; summary: string; sendAt: string; sentAt: string | null; recipients: string[]; subject: string; html: string };

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;
export const errorCode = (error: unknown) => (error as { response?: { data?: { code?: string } } })?.response?.data?.code ?? "";
const enc = encodeURIComponent;
export const browserTimeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo"; } catch { return "America/Sao_Paulo"; } };

/** A new project starts with Friday 17:00, the client's e-mail and the usual sections. */
export function defaultConfig(row: ProjectRow, language: string): ReportConfig {
  if (row.report) {
    const { enabled, weekday, hour, timezone, language: lang, recipients, sections, review, reviewerId } = row.report;
    return { enabled, weekday, hour, timezone, language: lang, recipients, sections: { ...DEFAULT_SECTIONS, ...sections }, review, reviewerId: reviewerId ?? null };
  }
  const lang = (LANGUAGES as readonly string[]).includes(language.slice(0, 2)) ? (language.slice(0, 2) as Language) : "pt";
  return { enabled: true, weekday: 5, hour: 17, timezone: browserTimeZone(), language: lang, recipients: row.clientEmail ? [row.clientEmail.toLowerCase()] : [], sections: DEFAULT_SECTIONS, review: false, reviewerId: null };
}

export function useReportsOverview() {
  const scope = useDataScope();
  return useQuery({ queryKey: ["client-reports", scope], queryFn: async () => unwrap<Overview>(await axios.get("/client-reports")) });
}

export function useSaveReport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, config }: { projectId: string; config: ReportConfig }) => unwrap<StoredConfig>(await axios.put(`/client-reports/projects/${enc(projectId)}`, config)),
    onSuccess: () => client.invalidateQueries({ queryKey: ["client-reports"] }),
  });
}

export function usePreviewReport() {
  return useMutation({
    mutationFn: async ({ projectId, language, sections }: { projectId: string; language: Language; sections: Sections }) =>
      unwrap<Preview>(await axios.post(`/client-reports/projects/${enc(projectId)}/preview`, { language, sections })),
  });
}

export function useSendTest() {
  return useMutation({
    mutationFn: async ({ projectId, language, sections }: { projectId: string; language: Language; sections: Sections }) =>
      unwrap<{ sentTo: string }>(await axios.post(`/client-reports/projects/${enc(projectId)}/test`, { language, sections })),
  });
}

export function useRun(runId: string | null) {
  const scope = useDataScope();
  return useQuery({ queryKey: ["client-report-run", scope, runId], enabled: !!runId, queryFn: async () => unwrap<Run>(await axios.get(`/client-reports/runs/${enc(runId!)}`)) });
}

function useRunAction<I>(request: (input: I) => Promise<Run>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSuccess: run => { client.setQueriesData({ queryKey: ["client-report-run"] }, (old: Run | undefined) => (old?.id === run.id ? run : old)); client.invalidateQueries({ queryKey: ["client-reports"] }); },
  });
}
export const useEditRun = () => useRunAction(async ({ id, summary }: { id: string; summary: string }) => unwrap<Run>(await axios.patch(`/client-reports/runs/${enc(id)}`, { summary })));
export const useSkipRun = () => useRunAction(async (id: string) => unwrap<Run>(await axios.post(`/client-reports/runs/${enc(id)}/skip`)));
export const useSendRun = () => useRunAction(async (id: string) => unwrap<Run>(await axios.post(`/client-reports/runs/${enc(id)}/send`)));
