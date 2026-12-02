import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

const target = (id: string) => document.querySelector<HTMLElement>(`[data-tour="${id}"]`);

/** Tour steps whose element is on the screen right now (a hidden button, or one this role can't see, is skipped). */
export function availableSteps(ids: string[]) {
  return ids.filter(id => (target(id)?.getClientRects().length ?? 0) > 0);
}

type Box = { top: number; left: number; width: number; height: number };
const PAD = 6;
const CARD = 380;

export function Tour({ steps, onDone }: { steps: string[]; onDone: () => void }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const id = steps[index];
  const last = index === steps.length - 1;

  const measure = useCallback(() => {
    const rect = target(id)?.getBoundingClientRect();
    setBox(rect && rect.width + rect.height > 0 ? { top: rect.top, left: rect.left, width: rect.width, height: rect.height } : null);
  }, [id]);

  useLayoutEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    target(id)?.scrollIntoView?.({ block: "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
    measure();
    // Smooth scrolling moves the element after the first measure.
    const timer = window.setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { window.clearTimeout(timer); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [id, measure]);

  useEffect(() => { primary.current?.focus(); }, [index]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); onDone(); } };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onDone]);

  // Keep Tab inside the tour card while it is open.
  const trap = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab") return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not([disabled])")];
    const first = items[0], end = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); end?.focus(); }
    else if (!event.shiftKey && document.activeElement === end) { event.preventDefault(); first?.focus(); }
  };

  const viewportW = window.innerWidth, viewportH = window.innerHeight;
  const narrow = viewportW < 640;
  const width = Math.min(CARD, viewportW - 32);
  let cardStyle: CSSProperties;
  if (narrow || !box) cardStyle = { left: 16, right: 16, bottom: 16 };
  else {
    const below = box.top + box.height + PAD + 14;
    const placeBelow = below + 220 < viewportH || box.top < 240;
    const left = Math.min(Math.max(box.left + box.width / 2 - width / 2, 16), viewportW - width - 16);
    cardStyle = placeBelow ? { top: below, left, width } : { bottom: viewportH - box.top + PAD + 14, left, width };
  }

  return createPortal(<div className="fixed inset-0 z-[70]" data-testid="tour">
    {box
      ? <div aria-hidden="true" className="pointer-events-none fixed rounded-xl transition-all duration-200 motion-reduce:transition-none"
        style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, boxShadow: "0 0 0 3px #fff, 0 0 0 7px #1797b9, 0 0 0 9999px rgba(15, 23, 32, 0.55)" }} />
      : <div aria-hidden="true" className="fixed inset-0 bg-[rgba(15,23,32,0.55)]" />}
    <section role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={trap}
      className="fixed flex flex-col gap-3 rounded-2xl bg-white p-5 text-[#1b2430] shadow-2xl dark:bg-[#14202a] dark:text-[#e3eef2]" style={cardStyle}>
      <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6f8a] dark:text-[#7fcbe0]">{t("tips.step", { n: index + 1, total: steps.length })}</p>
      <h2 id={titleId} className="pe-8 text-lg font-semibold">{t(`tips.tour.${id}.title`)}</h2>
      <p className="text-sm leading-relaxed text-[#2a333e] dark:text-[#c8d7de]">{t(`tips.tour.${id}.body`)}</p>
      <div className="flex items-center justify-between gap-3 pt-1">
        <div className="flex gap-1.5" aria-hidden="true">
          {steps.map((step, i) => <span key={step} className={`h-2 rounded-full ${i === index ? "w-5 bg-[#1797b9]" : "w-2 bg-[#c9d1d9] dark:bg-[#3b4a55]"}`} />)}
        </div>
        <div className="flex gap-2">
          {index > 0 && <Button type="button" variant="outline" onClick={() => setIndex(index - 1)}>{t("tips.back")}</Button>}
          <Button ref={primary} type="button" className="bg-[#1797b9] text-white hover:bg-[#11718c]" onClick={() => (last ? onDone() : setIndex(index + 1))}>
            {t(last ? "tips.finish" : "tips.next")}
          </Button>
        </div>
      </div>
      <button type="button" onClick={onDone} aria-label={t("tips.closeTour")}
        className="absolute end-3 top-3 flex size-8 items-center justify-center rounded-md text-[#3d4753] hover:bg-black/5 dark:text-[#a9bcc5] dark:hover:bg-white/10">
        <X aria-hidden="true" className="size-4" />
      </button>
    </section>
  </div>, document.body);
}
