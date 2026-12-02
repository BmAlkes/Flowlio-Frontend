import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";

const state = vi.hoisted(() => ({ save: vi.fn(), preview: vi.fn(), test: vi.fn(), edit: vi.fn(), skip: vi.fn(), send: vi.fn(), overview: null as unknown, run: null as unknown }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string, options?: Record<string, unknown>) => (options?.email ? `${key}:${options.email}` : key), i18n: { language: "pt-BR" } }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/features/client-reports/api", async importOriginal => ({
  ...(await importOriginal<typeof import("@/features/client-reports/api")>()),
  useReportsOverview: () => ({ data: state.overview, isLoading: false, isError: false }),
  useSaveReport: () => ({ mutateAsync: state.save, isPending: false }),
  usePreviewReport: () => ({ mutateAsync: state.preview, isPending: false }),
  useSendTest: () => ({ mutateAsync: state.test, isPending: false }),
  useRun: (id: string | null) => ({ data: id ? state.run : undefined, isLoading: false, isError: false }),
  useEditRun: () => ({ mutateAsync: state.edit, isPending: false }),
  useSkipRun: () => ({ mutateAsync: state.skip, isPending: false }),
  useSendRun: () => ({ mutateAsync: state.send, isPending: false }),
}));
const { default: ClientReportsPage } = await import("./client-reports.page");

beforeEach(() => {
  vi.clearAllMocks();
  state.save.mockResolvedValue({});
  state.preview.mockResolvedValue({ subject: "Site · resumo", html: "<p>Oi</p>", empty: false });
  state.overview = {
    projects: [
      { projectId: "p1", projectName: "Site Padaria", status: "in_progress", clientName: "Padaria", clientEmail: "Marina@Padaria.test", report: null, lastRun: null },
      { projectId: "p2", projectName: "Social Vitta", status: "in_progress", clientName: "Vitta", clientEmail: "paula@vitta.test", lastRun: { id: "x1", status: "draft", sentAt: null, sendAt: "2026-12-04T20:00:00Z" },
        report: { id: "r2", projectId: "p2", enabled: true, weekday: 5, hour: 17, timezone: "UTC", language: "pt", recipients: ["paula@vitta.test"], sections: { summary: true, progress: true, done: true, next: true, waiting: true, hours: false }, review: true, reviewerId: null, lastSentAt: null } },
    ],
    drafts: [{ id: "x1", projectId: "p2", projectName: "Social Vitta", sendAt: "2026-12-04T20:00:00Z" }],
    members: [{ id: "ana", name: "Ana" }],
  };
  state.run = { id: "x1", projectId: "p2", status: "draft", summary: "Semana boa.", sendAt: "2026-12-04T20:00:00Z", sentAt: null, recipients: ["paula@vitta.test"], subject: "Social Vitta · resumo", html: "<p>Oi</p>" };
});
afterEach(cleanup);

it("turns a project's report on with sensible defaults", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/dashboard/settings/client-reports?project=p1"]}><ClientReportsPage /></MemoryRouter>);
  const panel = screen.getByRole("region", { name: "Site Padaria" });
  expect(within(panel).getByText("marina@padaria.test")).toBeInTheDocument();
  await user.click(within(panel).getByRole("checkbox", { name: /^clientReports\.sections\.hours\s*clientReports\.sections\.hoursHint$/ }));
  await user.type(within(panel).getByRole("textbox", { name: "clientReports.addRecipient" }), "financeiro@padaria.test");
  await user.click(within(panel).getByRole("button", { name: "clientReports.add" }));
  await user.click(within(panel).getByRole("button", { name: "clientReports.save" }));
  expect(state.save).toHaveBeenCalledWith({
    projectId: "p1",
    config: {
      enabled: true, weekday: 5, hour: 17, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, language: "pt",
      recipients: ["marina@padaria.test", "financeiro@padaria.test"],
      sections: { summary: true, progress: true, done: true, next: true, waiting: true, hours: true }, review: false, reviewerId: null,
    },
  });
  await user.click(within(panel).getByRole("button", { name: "clientReports.preview" }));
  expect(await screen.findByTitle("clientReports.preview")).toHaveAttribute("sandbox", "");
});

it("reviews a prepared week: edits the summary and sends it", async () => {
  const user = userEvent.setup();
  render(<MemoryRouter initialEntries={["/dashboard/settings/client-reports"]}><ClientReportsPage /></MemoryRouter>);
  expect(screen.getByText("clientReports.waitingReview")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "clientReports.reviewNow" }));
  const dialog = await screen.findByRole("dialog");
  const summary = within(dialog).getByRole("textbox", { name: /clientReports.summaryLabel/ });
  await user.clear(summary);
  await user.type(summary, "Texto revisado.");
  await user.click(within(dialog).getByRole("button", { name: "clientReports.sendNow" }));
  expect(state.edit).toHaveBeenCalledWith({ id: "x1", summary: "Texto revisado." });
  expect(state.send).toHaveBeenCalledWith("x1");
});
