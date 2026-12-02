import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { Draft } from "@/features/project-planner/api";

const navigate = vi.fn();
const draftMutate = vi.fn();
const applyMutate = vi.fn();
const scheduleMutate = vi.fn();
const linkMutate = vi.fn();
const briefing = vi.hoisted(() => ({ response: undefined as unknown }));

vi.mock("react-router", async original => ({ ...(await original<typeof import("react-router")>()), useNavigate: () => navigate }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string, options?: Record<string, unknown>) => (options?.count !== undefined ? `${key}:${options.count}` : key), i18n: { language: "pt-BR" } }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/project-planner/api", async original => ({
  ...(await original<typeof import("@/features/project-planner/api")>()),
  usePlannerSources: () => ({ isLoading: false, data: { members: [{ id: "ana", name: "Ana", weeklyHours: 30, openHours: 0 }], clients: [{ id: "c1", name: "Padaria" }], proposals: [] } }),
  useDraftPlan: () => ({ mutateAsync: draftMutate, isPending: false }),
  useApplyPlan: () => ({ mutateAsync: applyMutate, isPending: false }),
  useSchedulePlan: () => ({ mutate: scheduleMutate, isPending: false }),
}));

vi.mock("@/features/briefings/api", async original => ({
  ...(await original<typeof import("@/features/briefings/api")>()),
  useBriefingResponse: (id: string | null) => ({ data: id ? briefing.response : undefined }),
  useUpdateResponse: () => ({ mutateAsync: linkMutate }),
}));

const { default: ProjectPlannerPage } = await import("./project-planner.page");

const draft: Draft = {
  name: "Site Padaria", summary: "Site institucional", clientId: "c1", assumptions: ["5 páginas"], questions: ["Tem fotos?"], risks: [],
  calibration: { factor: 1.3, sample: 12, ratio: 1.3 }, members: [],
  phases: [{ name: "Design", tasks: [{ ref: "t1", title: "Layout", description: "Home e internas", estimatedHours: 13, assigneeId: "ana", dependsOn: [], startDate: "2026-12-01", endDate: "2026-12-03", workDays: 3 }] }],
  startDate: "2026-12-01", endDate: "2026-12-03", deadline: "2026-12-02", totals: { tasks: 1, hours: 13 },
  warnings: [{ code: "DEADLINE_AT_RISK", endDate: "2026-12-03", deadline: "2026-12-02", lateDays: 1 }],
};

describe("ProjectPlannerPage", () => {
  beforeEach(() => { vi.clearAllMocks(); briefing.response = undefined; linkMutate.mockResolvedValue({}); });

  it("starts from a briefing answer and links the new project back to it", async () => {
    briefing.response = {
      id: "r1", name: "Marina", formTitle: "Site institucional", files: [],
      answers: [{ questionId: "g", label: "Objetivo", type: "single", value: "Gerar contatos" }, { questionId: "d", label: "Prazo", type: "date", value: "2099-03-01" }],
    };
    draftMutate.mockResolvedValue(draft);
    applyMutate.mockResolvedValue({ projectId: "p1", tasks: 1, endDate: "2026-12-03" });
    render(<MemoryRouter initialEntries={["/dashboard/project/plan?briefing=r1"]}><ProjectPlannerPage /></MemoryRouter>);
    expect(screen.getByLabelText("projectPlanner.form.briefing")).toHaveValue("Objetivo: Gerar contatos\nPrazo: 2099-03-01");
    expect(screen.getByDisplayValue("Site institucional · Marina")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2099-03-01")).toBeInTheDocument();
    fireEvent.submit(screen.getByLabelText("projectPlanner.form.briefing").closest("form")!);
    await waitFor(() => expect(draftMutate).toHaveBeenCalled());
    fireEvent.click(await screen.findByRole("button", { name: "projectPlanner.review.create" }));
    await waitFor(() => expect(linkMutate).toHaveBeenCalledWith({ id: "r1", projectId: "p1" }));
  });

  it("sends the brief, shows the plan with warnings and creates the project", async () => {
    draftMutate.mockResolvedValue(draft);
    applyMutate.mockResolvedValue({ projectId: "p1", tasks: 1, endDate: "2026-12-03" });
    render(<MemoryRouter><ProjectPlannerPage /></MemoryRouter>);

    const generate = screen.getByRole("button", { name: "projectPlanner.form.generate" });
    expect(generate).toBeDisabled();
    fireEvent.change(screen.getByLabelText("projectPlanner.form.briefing"), { target: { value: "Site com cardápio, blog e contato para a padaria" } });
    fireEvent.click(generate);

    await screen.findByDisplayValue("Layout");
    expect(draftMutate).toHaveBeenCalledWith(expect.objectContaining({ briefing: "Site com cardápio, blog e contato para a padaria", memberIds: ["ana"], language: "pt" }));
    expect(screen.getByText("projectPlanner.warnings.deadline:1")).toBeInTheDocument();
    expect(screen.getByText("projectPlanner.review.calibrationUp:12")).toBeInTheDocument();
    expect(screen.getByText("Tem fotos?")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "projectPlanner.review.create" }));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith("/dashboard/project/view/p1"));
    expect(applyMutate).toHaveBeenCalledWith(expect.objectContaining({
      name: "Site Padaria", clientId: "c1", visibility: "public",
      phases: [{ name: "Design", tasks: [{ ref: "t1", title: "Layout", description: "Home e internas", estimatedHours: 13, assigneeId: "ana", dependsOn: [] }] }],
    }));
  });

  it("editing hours re-schedules on the server", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    draftMutate.mockResolvedValue(draft);
    render(<MemoryRouter><ProjectPlannerPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText("projectPlanner.form.briefing"), { target: { value: "Site com cardápio, blog e contato para a padaria" } });
    fireEvent.click(screen.getByRole("button", { name: "projectPlanner.form.generate" }));
    fireEvent.change(await screen.findByLabelText("projectPlanner.review.hoursFor"), { target: { value: "20" } });
    expect(screen.getByRole("button", { name: "projectPlanner.review.create" })).toBeDisabled();
    vi.advanceTimersByTime(700);
    await waitFor(() => expect(scheduleMutate).toHaveBeenCalled());
    expect(scheduleMutate.mock.calls[0][0].phases[0].tasks[0].estimatedHours).toBe(20);
    vi.useRealTimers();
  });
});
