import { useMutation, useQuery } from "@tanstack/react-query";
import { axios } from "@/configs/axios.config";
import { useDataScope } from "@/hooks/useDataScope";

export type Member = { id: string; name: string; weeklyHours: number | null; openHours: number };
export type PlanTask = { ref: string; title: string; description: string; estimatedHours: number; assigneeId: string | null; dependsOn: string[] };
export type ScheduledTask = PlanTask & { startDate: string; endDate: string; workDays: number };
export type Phase<T = ScheduledTask> = { name: string; tasks: T[] };
export type Warning =
  | { code: "DEADLINE_AT_RISK"; endDate: string; deadline: string; lateDays: number }
  | { code: "OVERLOADED"; memberId: string; name: string; plannedHours: number; availableHours: number }
  | { code: "UNASSIGNED"; count: number }
  | { code: "NO_HISTORY" }
  | { code: "DEPENDENCY_CYCLE"; refs: string[] };
export type Schedule = { phases: Phase[]; startDate: string; endDate: string; deadline: string | null; totals: { tasks: number; hours: number }; warnings: Warning[] };
export type Draft = Schedule & {
  name: string; summary: string; clientId: string | null; assumptions: string[]; questions: string[]; risks: string[];
  calibration: { factor: number; sample: number; ratio: number | null }; members: Member[];
};
export type Sources = { members: Member[]; clients: { id: string; name: string }[]; proposals: { id: string; title: string; clientName: string | null; clientId: string | null; status: string }[] };
export type DraftInput = { briefing: string; name?: string; clientId?: string | null; proposalId?: string | null; startDate: string; deadline?: string | null; memberIds?: string[]; language: string };
export type ApplyInput = { name: string; description: string; clientId?: string | null; visibility: "public" | "private"; startDate: string; deadline?: string | null; phases: Phase<PlanTask>[] };

const unwrap = <T,>(response: { data: { data: T } }) => response.data.data;

export function usePlannerSources() {
  const scope = useDataScope();
  return useQuery({ queryKey: ["project-planner-sources", scope], staleTime: 60_000, queryFn: async () => unwrap<Sources>(await axios.get("/project-planner/sources")) });
}

export const useDraftPlan = () => useMutation({
  mutationFn: async (input: DraftInput) => unwrap<Draft>(await axios.post("/project-planner/draft", input, { timeout: 180_000 })),
});

export const useSchedulePlan = () => useMutation({
  mutationFn: async (input: { startDate: string; deadline?: string | null; phases: Phase<PlanTask>[] }) => unwrap<Schedule>(await axios.post("/project-planner/schedule", input)),
});

export const useApplyPlan = () => useMutation({
  mutationFn: async (input: ApplyInput) => unwrap<{ projectId: string; tasks: number; endDate: string }>(await axios.post("/project-planner/apply", input)),
});

/** Strips the computed fields before sending a plan back. */
export const planOnly = (phases: Phase[]): Phase<PlanTask>[] => phases.map(phase => ({
  name: phase.name,
  tasks: phase.tasks.map(({ ref, title, description, estimatedHours, assigneeId, dependsOn }) => ({ ref, title, description, estimatedHours, assigneeId, dependsOn })),
}));

/** Next Monday (or today when it is a Monday), as YYYY-MM-DD in local time. */
export function nextMonday(from = new Date()) {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (date.getDay() !== 1) date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const errorCode = (error: unknown) => (error as { response?: { data?: { code?: string } } })?.response?.data?.code ?? "UNKNOWN";
