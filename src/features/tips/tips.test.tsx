import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";
import pt from "@/locales/tips/pt.json";
import en from "@/locales/tips/en.json";
import es from "@/locales/tips/es.json";
import he from "@/locales/tips/he.json";
import corePt from "@/locales/core-onboarding/pt.json";
import coreEn from "@/locales/core-onboarding/en.json";
import coreEs from "@/locales/core-onboarding/es.json";
import coreHe from "@/locales/core-onboarding/he.json";
import { PORTAL_WELCOME, TIPS, tipFor } from "./registry";
import { HelpButton, ScreenTip, TipsProvider } from "./TipsProvider";

const state = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), user: { id: "u1", name: "Marina Souza", role: "user", organization: { name: "Agência Sol" } } as Record<string, unknown> }));
vi.mock("@/configs/axios.config", () => ({ axios: { get: state.get, patch: state.patch } }));
vi.mock("@/providers/user.provider", () => ({ useUser: () => ({ data: { user: state.user } }) }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string, options?: Record<string, unknown>) => (options?.n ? `${key}:${options.n}/${options.total}` : options?.name ? `${key}:${options.name}` : key), i18n: { language: "pt" } }) }));

const keys = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) => keys(child, prefix ? `${prefix}.${key}` : key))
    : [prefix];

let tips = { seen: [] as string[], disabled: false };
beforeEach(() => {
  vi.clearAllMocks();
  tips = { seen: [], disabled: false };
  state.user = { id: "u1", name: "Marina Souza", role: "user", organization: { name: "Agência Sol" } };
  state.get.mockImplementation(async () => ({ data: { data: tips } }));
  state.patch.mockImplementation(async (_url: string, change: Record<string, unknown>) => {
    if ("seen" in change) tips = { ...tips, seen: [...tips.seen, change.seen as string] };
    if ("disabled" in change) tips = { ...tips, disabled: change.disabled as boolean };
    return { data: { data: tips } };
  });
  // jsdom has no layout: pretend tour targets are on screen.
  vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function setup(path: string, page: ReactNode = null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <TipsProvider><HelpButton /><ScreenTip />{page}</TipsProvider>
  </MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

it("has the same keys in every language", () => {
  for (const [base, others] of [[pt, [en, es, he]], [corePt, [coreEn, coreEs, coreHe]]] as const) {
    for (const other of others) expect(keys(other).sort()).toEqual(keys(base).sort());
  }
});

it("has text for every screen and tour step, with keys the server accepts", () => {
  for (const tip of TIPS) {
    expect(tip.key).toMatch(/^[a-z][a-z0-9-]{0,39}$/);
    if (tip.key !== PORTAL_WELCOME) expect(pt.screens).toHaveProperty([tip.key, "title"]);
    for (const step of tip.tour ?? []) expect(pt.tour).toHaveProperty([step, "title"]);
  }
  for (const why of ["configure_currency", "create_client", "create_project", "create_task", "invite_member", "complete_task", "log_time", "update_profile"]) {
    expect(corePt).toHaveProperty(`why_${why}`);
  }
  expect(tipFor("/dashboard/project/")?.key).toBe("projects");
  expect(tipFor("/dashboard/project/view/abc")?.key).toBe("project-view");
  expect(tipFor("/dashboard/project/view/abc/docs")?.key).toBe("project-docs");
  expect(tipFor("/dashboard")).toBeNull();
});

it("shows the card on a first visit and remembers 'Got it' on the server", async () => {
  const user = setup("/dashboard/settings/automations");
  const card = await screen.findByRole("region", { name: "tips.screens.automations.title" });
  await user.click(within(card).getByRole("button", { name: "tips.gotIt" }));
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { seen: "automations" });
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  // "?" opens it again.
  await user.click(screen.getByRole("button", { name: "tips.help" }));
  expect(screen.getByRole("region", { name: "tips.screens.automations.title" })).toBeInTheDocument();
});

it("stays quiet for seen tips, when tips are off, and when the server can't answer", async () => {
  tips = { seen: ["tasks"], disabled: false };
  setup("/dashboard/task-management");
  await waitFor(() => expect(state.get).toHaveBeenCalled());
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  cleanup();
  tips = { seen: [], disabled: true };
  const user = setup("/dashboard/leads");
  await screen.findByRole("button", { name: "tips.help" });
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "tips.help" }));
  await user.click(screen.getByRole("button", { name: "tips.turnOn" }));
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { disabled: false });
  cleanup();
  state.get.mockRejectedValue(new Error("404"));
  setup("/dashboard/proofs");
  await waitFor(() => expect(state.get).toHaveBeenCalled());
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
});

it("turns every tip off with 'Don't show tips again'", async () => {
  const user = setup("/dashboard/briefings");
  await user.click(await screen.findByRole("button", { name: "tips.noMore" }));
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { seen: "briefings" });
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { disabled: true });
  expect(screen.queryByRole("region")).not.toBeInTheDocument();
});

it("walks through the screen's buttons, skipping ones that aren't there, and closes with Escape", async () => {
  const user = setup("/dashboard/task-management", <><button data-tour="tasks-new">New</button><div data-tour="tasks-filters">Filters</div></>);
  await user.click(await screen.findByRole("button", { name: "tips.showMe" }));
  const tour = await screen.findByRole("dialog", { name: "tips.tour.tasks-new.title" });
  expect(within(tour).getByText("tips.step:1/2")).toBeInTheDocument();
  expect(within(tour).getByRole("button", { name: "tips.next" })).toHaveFocus();
  await user.click(within(tour).getByRole("button", { name: "tips.next" }));
  expect(screen.getByRole("dialog", { name: "tips.tour.tasks-filters.title" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "tips.back" }));
  expect(screen.getByRole("dialog", { name: "tips.tour.tasks-new.title" })).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { seen: "tasks" });
});

it("welcomes a client on the portal home and does it only once", async () => {
  state.user = { id: "c1", name: "Marina Souza", role: "client", organization: { name: "Agência Sol" } };
  const user = setup("/clients");
  const sheet = await screen.findByRole("dialog", { name: "tips.portal.greeting:Marina" });
  expect(within(sheet).getByText("Agência Sol")).toBeInTheDocument();
  await user.click(within(sheet).getByRole("button", { name: "tips.portal.later" }));
  expect(state.patch).toHaveBeenCalledWith("/onboarding/tips", { seen: PORTAL_WELCOME });
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});
