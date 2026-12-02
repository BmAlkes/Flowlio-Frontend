import { createContext, useContext, useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useTips, type TipsChange } from "./api";
import { PORTAL_WELCOME, tipFor, type TipDef } from "./registry";
import { Tour, availableSteps } from "./Tour";
import { PortalWelcome } from "./PortalWelcome";

interface TipsContext {
  tip: TipDef | null;
  /** The card is showing, either on a first visit or because "?" opened it. */
  visible: boolean;
  disabled: boolean;
  cardId: string;
  toggle: () => void;
}

const Context = createContext<TipsContext | null>(null);

export function TipsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data, update } = useTips();
  const tip = tipFor(pathname);
  const [opened, setOpened] = useState<string | null>(null);
  const [tour, setTour] = useState<string[] | null>(null);
  const cardId = useId();

  // A new screen starts closed; a running tour belongs to the screen it started on.
  useEffect(() => { setOpened(null); setTour(null); }, [pathname]);

  const firstVisit = !!data && !!tip && !data.disabled && !data.seen.includes(tip.key);
  const visible = !!tip && !!data && (opened === tip.key || firstVisit);
  const disabled = !!data?.disabled;
  const seen = !!tip && !!data?.seen.includes(tip.key);
  const tipKey = tip?.key ?? null;

  const actions = useMemo<Actions>(() => {
    const change = (next: TipsChange) => update(next);
    const close = () => { if (tipKey && !seen) change({ seen: tipKey }); setOpened(null); };
    return {
      close,
      showMe: () => { const steps = availableSteps(tipFor(pathname)?.tour ?? []); close(); if (steps.length) setTour(steps); },
      stop: () => { if (tipKey && !seen) change({ seen: tipKey }); change({ disabled: true }); setOpened(null); },
      resume: () => change({ disabled: false }),
    };
  }, [update, tipKey, seen, pathname]);

  const value = useMemo<TipsContext>(() => ({
    tip, visible, disabled, cardId,
    toggle: () => (visible ? actions.close() : setOpened(tipKey)),
  }), [tip, visible, disabled, cardId, actions, tipKey]);

  return <Context.Provider value={value}>
    <TipActions.Provider value={actions}>
      {children}
      {tour && <Tour steps={tour} onDone={() => setTour(null)} />}
      {visible && tip?.key === PORTAL_WELCOME && <PortalWelcome onClose={actions.close} />}
    </TipActions.Provider>
  </Context.Provider>;
}

interface Actions { close: () => void; showMe: () => void; stop: () => void; resume: () => void }
const TipActions = createContext<Actions | null>(null);

/** The "?" in the top bar: opens this screen's explanation again, even after "don't show tips". */
export function HelpButton() {
  const context = useContext(Context);
  const { t } = useTranslation();
  if (!context?.tip) return null;
  return <button type="button" onClick={context.toggle} aria-expanded={context.visible} aria-controls={context.tip.key === PORTAL_WELCOME ? undefined : context.cardId}
    aria-label={t("tips.help")} title={t("tips.help")}
    className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#b9dde8] bg-[#eef7fa] text-base font-bold text-[#0b4a5b] hover:bg-[#d6edf3] focus-visible:outline-2 focus-visible:outline-[#1797b9] dark:border-[#1d5566] dark:bg-[#0d2a33] dark:text-[#9fd8e8]">
    <span aria-hidden="true">?</span>
  </button>;
}

/** The first-visit card, placed above the page content. It never blocks the screen. */
export function ScreenTip() {
  const context = useContext(Context);
  const actions = useContext(TipActions);
  const { t } = useTranslation();
  if (!context?.visible || !context.tip || !actions || context.tip.key === PORTAL_WELCOME) return null;
  const { tip, disabled, cardId } = context;
  const Icon = tip.icon;
  const text = (part: string) => t(`tips.screens.${tip.key}.${part}`);
  const points = ["p1", "p2", "p3"].map(text).filter(point => point && !point.endsWith(".p1") && !point.endsWith(".p2") && !point.endsWith(".p3"));
  const titleId = `${cardId}-title`;
  return <section id={cardId} aria-labelledby={titleId} className="mb-5 flex flex-wrap items-start gap-5 rounded-2xl border border-[#b9dde8] bg-[#eef7fa] p-5 text-[#1b2430] dark:border-[#1d5566] dark:bg-[#0d2a33] dark:text-[#e3eef2]">
    <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#1797b9] text-white"><Icon className="size-5" /></span>
    <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6f8a] dark:text-[#7fcbe0]">{t("tips.eyebrow")}</p>
      <h2 id={titleId} className="text-lg font-semibold leading-snug">{text("title")}</h2>
      <p className="text-[15px] leading-relaxed text-[#2a333e] dark:text-[#c8d7de]">{text("body")}</p>
      {points.length > 0 && <ul className="list-disc space-y-1 ps-5 text-sm leading-relaxed text-[#2a333e] dark:text-[#c8d7de]">{points.map(point => <li key={point}>{point}</li>)}</ul>}
      {disabled && <p className="text-xs text-[#3d4753] dark:text-[#a9bcc5]">{t("tips.offNote")}</p>}
    </div>
    <div className="flex flex-[1_1_200px] flex-col items-stretch gap-2">
      {!!tip.tour?.length && <Button type="button" onClick={actions.showMe} className="bg-[#1797b9] text-white hover:bg-[#11718c]">{t("tips.showMe")}</Button>}
      <Button type="button" variant="outline" onClick={actions.close}>{t("tips.gotIt")}</Button>
      {disabled
        ? <button type="button" onClick={actions.resume} className="p-1.5 text-[13px] font-medium text-[#3d4753] underline hover:text-[#1b2430] dark:text-[#a9bcc5]">{t("tips.turnOn")}</button>
        : <button type="button" onClick={actions.stop} className="p-1.5 text-[13px] font-medium text-[#3d4753] underline hover:text-[#1b2430] dark:text-[#a9bcc5]">{t("tips.noMore")}</button>}
    </div>
  </section>;
}
