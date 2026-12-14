import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { HelmetProvider } from "react-helmet-async";
import i18n from "@/configs/i18n.config";
import pt from "@/locales/agency-landing/pt.json";
import en from "@/locales/agency-landing/en.json";
import es from "@/locales/agency-landing/es.json";
import he from "@/locales/agency-landing/he.json";
import "./i18n";
import { Final, salesNumber, whatsappLink } from "./Final";
import { formatPrice } from "./Pricing";
import type { IPlan } from "@/types";

const state = vi.hoisted(() => ({ plans: [] as unknown[] }));
vi.mock("@/hooks/usefetchplans", () => ({ useFetchPublicPlans: () => ({ data: { data: state.plans }, isLoading: false, isError: false, refetch: vi.fn() }) }));
vi.mock("@/store/planSelection.store", () => ({ usePlanSelectionStore: () => ({ setSelectedPlan: vi.fn() }) }));
const { default: AgencyLandingPage } = await import("@/pages/agency-landing.page");

// Same structure in every language: same keys and same number of items in each list.
const shape = (value: unknown, prefix = ""): string[] =>
  Array.isArray(value) ? [`${prefix}[${value.length}]`, ...value.flatMap((item, i) => shape(item, `${prefix}.${i}`))]
    : value && typeof value === "object" ? Object.entries(value).flatMap(([key, child]) => shape(child, prefix ? `${prefix}.${key}` : key))
      : [prefix];

const plan = (id: string, price: number, extra: Partial<IPlan> = {}) => ({ id, name: id, description: `${id} plan`, price, currency: "BRL", features: { customFeatures: [`${id} feature`] }, isActive: true, createdAt: "", updatedAt: "", ...extra });

beforeAll(async () => { await i18n.changeLanguage("pt"); });
beforeEach(() => { vi.spyOn(window, "scrollTo").mockImplementation(() => undefined); state.plans = [plan("Starter", 49, { sortOrder: 1, trialDays: 14 }), plan("Free", 0, { sortOrder: 2 }), plan("Pro", 99.9, { sortOrder: 0 }), plan("Hidden", 10, { isActive: false })]; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function page(path = "/agencias") {
  return render(<HelmetProvider><MemoryRouter initialEntries={[path]}><AgencyLandingPage /></MemoryRouter></HelmetProvider>);
}

it("has the same copy structure in every language", () => {
  for (const other of [en, es, he]) expect(shape(other).sort()).toEqual(shape(pt).sort());
});

it("tells the whole story and keeps tracking tags on the way to signup", () => {
  page("/agencias?utm_source=whatsapp&utm_campaign=dez&other=x");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Leads, projetos, tarefas e clientes num só fluxo de trabalho.");
  for (const name of ["Tudo o que a agência precisa, do primeiro contato à fatura", "Do lead ao cliente satisfeito em 4 passos", "Veja um projeto passar pelo Flowlio", "Pergunte ao Lio sem abrir o sistema", "Planos simples para agências de todo tamanho", "Antes que você pergunte"]) {
    expect(screen.getByRole("heading", { name })).toBeInTheDocument();
  }
  const starts = screen.getAllByRole("link", { name: /Começar grátis/ });
  expect(starts[0]).toHaveAttribute("href", "/auth/signup?utm_source=whatsapp&utm_campaign=dez");
  expect(document.title).toBe(pt.meta.title);
  // Real screens of the product, in the visitor's language.
  expect(screen.getByRole("img", { name: pt.shots.dashboard })).toHaveAttribute("src", "/landing/pt/dashboard.webp");
  expect(screen.getByRole("img", { name: pt.shots.proof })).toHaveAttribute("src", "/landing/pt/proof.webp");
});

it("tailors the headline to the prospect's niche and ignores unknown ones", () => {
  page("/agencias?nicho=design");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(pt.hero.niches.design.title);
  expect(screen.getByText(pt.hero.niches.design.badge)).toBeInTheDocument();
  cleanup();
  page("/agencias?nicho=<script>");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(pt.hero.title);
});

it("shows the real active plans in order, with price, trial and features", () => {
  page();
  const pricing = screen.getByRole("heading", { name: pt.pricing.title }).closest("section")!;
  const plans = within(pricing).getAllByRole("article");
  // Cheapest first, whatever the order in the database; the free plan is never the highlighted one.
  expect(plans.map(article => within(article).getByRole("heading").textContent)).toEqual(["Free", "Starter", "Pro"]);
  expect(plans[0]).not.toHaveClass("featured");
  expect(plans[1]).toHaveClass("featured");
  expect(plans[0]).not.toHaveTextContent("dias grátis");
  expect(formatPrice(state.plans[0] as IPlan, "pt")).toMatch(/^R\$\s49$/);
  expect(plans[1]).toHaveTextContent(/R\$\s*49\/mês/);
  expect(plans[2]).toHaveTextContent(/R\$\s*99,90\/mês/);
  expect(plans[1]).toHaveTextContent("14 dias grátis");
  expect(plans[2]).toHaveTextContent("7 dias grátis");
  expect(plans[1]).toHaveTextContent("Starter feature");
});

it("only accepts a real phone number for WhatsApp and builds an encoded link", () => {
  expect(salesNumber("+55 (11) 98765-4321")).toBe("5511987654321");
  expect(salesNumber("123")).toBeNull();
  expect(salesNumber(undefined)).toBeNull();
  expect(whatsappLink("5511987654321", "Olá & oi?")).toBe("https://wa.me/5511987654321?text=Ol%C3%A1%20%26%20oi%3F");
});

it("opens WhatsApp with the demo request filled in, and hides the form without a number", async () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  const user = userEvent.setup();
  render(<MemoryRouter><Final signup="/auth/signup" phone="5511987654321" /></MemoryRouter>);
  await user.type(screen.getByLabelText(pt.final.name), "Bruno");
  await user.type(screen.getByLabelText(pt.final.agency), "Dot");
  await user.selectOptions(screen.getByLabelText(pt.final.team), pt.final.teamOptions[1]);
  await user.click(screen.getByRole("button", { name: pt.final.submit }));
  const url = new URL(open.mock.calls[0][0] as string);
  expect(url.host).toBe("wa.me");
  expect(url.searchParams.get("text")).toBe("Olá! Sou Bruno, da Dot, e quero ver uma demonstração do Flowlio. Equipe: 2 a 5 pessoas.");
  cleanup();
  render(<MemoryRouter><Final signup="/auth/signup" phone={null} /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: pt.final.submit })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Começar grátis/ })).toBeInTheDocument();
});
