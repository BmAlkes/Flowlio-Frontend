import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router";
import PublicBriefingPage from "./public-briefing.page";

const state = vi.hoisted(() => ({ submit: vi.fn(), form: null as unknown }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: "pt" } }) }));
vi.mock("@/features/briefings/api", async importOriginal => ({
  ...(await importOriginal<typeof import("@/features/briefings/api")>()),
  usePublicBriefing: () => ({ data: state.form, isLoading: false, isError: !state.form }),
  useSubmitBriefing: () => ({ mutateAsync: state.submit, isPending: false }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  state.submit.mockResolvedValue({ received: true });
  state.form = {
    title: "Site institucional", intro: "", organizationName: "Agência X", organizationLogo: null,
    steps: [
      { title: "Sobre você", questions: [{ id: "company", label: "Empresa", type: "short", required: true }] },
      { title: "O projeto", questions: [
        { id: "goal", label: "Objetivo", type: "single", required: true, options: ["Vender", "Contatos"] },
        { id: "budget", label: "Orçamento", type: "single", required: false, options: ["Baixo", "Alto"] },
      ] },
    ],
  };
});
afterEach(cleanup);

const renderPage = () => render(
  <MemoryRouter initialEntries={["/b/agencia-x/site"]}><Routes><Route path="/b/:orgSlug/:slug" element={<PublicBriefingPage />} /></Routes></MemoryRouter>,
);

it("walks through the steps, checks required answers and consent, and sends the answers", async () => {
  const user = userEvent.setup();
  renderPage();
  await user.click(screen.getByRole("button", { name: "briefings.public.next" }));
  expect(screen.getByRole("alert")).toHaveTextContent("briefings.public.contactRequired");

  await user.type(screen.getByLabelText("briefings.public.name"), "Marina Alves");
  await user.type(screen.getByLabelText("briefings.public.email"), "marina@padaria.test");
  await user.click(screen.getByRole("button", { name: "briefings.public.next" }));
  expect(screen.getByRole("alert")).toHaveTextContent("briefings.public.requiredMissing");
  await user.type(screen.getByLabelText(/Empresa/), "Padaria Pão Quente");
  await user.click(screen.getByRole("button", { name: "briefings.public.next" }));

  expect(screen.getByText("briefings.public.consent")).toBeInTheDocument();
  await user.click(screen.getByRole("radio", { name: "Contatos" }));
  await user.click(screen.getByRole("button", { name: "briefings.public.send" }));
  expect(screen.getByRole("alert")).toHaveTextContent("briefings.public.consentRequired");
  expect(state.submit).not.toHaveBeenCalled();

  await user.click(screen.getByRole("checkbox"));
  await user.click(screen.getByRole("button", { name: "briefings.public.send" }));
  expect(state.submit).toHaveBeenCalledWith({
    name: "Marina Alves", email: "marina@padaria.test", phone: undefined, consent: true, website: "",
    answers: { company: "Padaria Pão Quente", goal: "Contatos" }, files: {},
  });
  expect(await screen.findByRole("heading", { name: "briefings.public.doneTitle" })).toBeInTheDocument();
});

it("explains when the link does not work", () => {
  state.form = null;
  renderPage();
  expect(screen.getByRole("heading", { name: "briefings.public.notFound" })).toBeInTheDocument();
});
