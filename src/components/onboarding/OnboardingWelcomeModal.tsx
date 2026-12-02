import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { OnboardingCurrencySetup } from "./OnboardingCurrencySetup";

interface Props {
  organizationName?: string;
  member?: boolean;
  currencyStep?: boolean;
  currencyConfigured?: boolean;
  /** The person's first steps, in order, with whether each is already done. */
  steps?: { key: string; done: boolean }[];
  onStart: () => void;
  onDismiss: () => void;
}

const AREAS = ["clients", "work", "money", "lio"];

export function OnboardingWelcomeModal({ organizationName, member, currencyStep = false, currencyConfigured = false, steps = [], onStart, onDismiss }: Props) {
  const { t } = useTranslation();
  const shown = steps.filter(step => step.key !== "configure_currency" || currencyStep);
  const done = shown.filter(step => step.done).length;
  const current = shown.find(step => !step.done)?.key;
  return <Dialog open onOpenChange={open => { if (!open) onStart(); }}>
    <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-4xl">
      <div className="grid md:grid-cols-2">
        <div className="flex flex-col gap-4 p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6f8a] dark:text-[#7fcbe0]">{organizationName || t("coreOnboarding.welcomeEyebrow")}</p>
          <DialogTitle className="text-2xl leading-tight sm:text-[28px]">{t(member ? "coreOnboarding.title" : "coreOnboarding.welcomeTitle")}</DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed text-foreground/85">
            {t(member ? "coreOnboarding.memberDescription" : currencyStep ? "coreOnboarding.ownerDescription" : "coreOnboarding.managerDescription")}
          </DialogDescription>
          {!member && <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {AREAS.map(area => <li key={area} className="flex flex-col gap-1 rounded-xl bg-muted/60 p-4">
              <strong className="text-sm">{t(`coreOnboarding.area_${area}`)}</strong>
              <span className="text-[13px] leading-snug text-muted-foreground">{t(`coreOnboarding.area_${area}Text`)}</span>
            </li>)}
          </ul>}
          <div className="mt-auto flex flex-wrap gap-2 pt-2">
            <Button type="button" className="bg-[#1797b9] text-white hover:bg-[#11718c]" onClick={onStart}>{t(currencyStep && !currencyConfigured ? "coreOnboarding.later" : "coreOnboarding.start")}</Button>
            <Button type="button" variant="ghost" onClick={onDismiss}>{t("coreOnboarding.notNow")}</Button>
          </div>
        </div>
        <div className="flex flex-col gap-3 bg-[#eef7fa] p-6 sm:p-8 dark:bg-[#0d2a33]">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[17px] font-semibold">{t("coreOnboarding.title")}</h3>
            <span className="text-[13px] font-medium text-muted-foreground">{t("coreOnboarding.count", { done, total: shown.length })}</span>
          </div>
          <div aria-hidden="true" className="h-1.5 rounded-full bg-[#d3e6ec] dark:bg-[#1d4351]"><div className="h-full rounded-full bg-[#1797b9]" style={{ width: `${shown.length ? done / shown.length * 100 : 0}%` }} /></div>
          <ol className="flex flex-col gap-2.5">
            {shown.map((step, i) => <li key={step.key} className={`flex items-start gap-3.5 rounded-xl border bg-background p-3.5 ${step.key === current ? "border-[#1797b9] shadow-[0_0_0_3px_#d6edf3] dark:shadow-[0_0_0_3px_#1d4351]" : "border-border"}`}>
              <span aria-hidden="true" className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold ${step.done ? "bg-[#a6dcc0] text-[#0d4a2c]" : step.key === current ? "bg-[#1797b9] text-white" : "bg-muted text-muted-foreground"}`}>
                {step.done ? <Check className="size-4" /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <strong className={`text-sm ${step.done ? "text-muted-foreground line-through" : ""}`}>{t(`coreOnboarding.step_${step.key}`)}</strong>
                {step.done && <span className="sr-only"> ({t("coreOnboarding.done")})</span>}
                <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{t(`coreOnboarding.why_${step.key}`)}</p>
                {step.key === "configure_currency" && currencyStep && <div className="mt-3 space-y-2">
                  {!currencyConfigured && <p className="text-[13px] text-muted-foreground">{t("coreOnboarding.currencyDescription")}</p>}
                  <OnboardingCurrencySetup configured={currencyConfigured} />
                </div>}
              </div>
            </li>)}
          </ol>
          {currencyStep && !shown.some(step => step.key === "configure_currency") && <OnboardingCurrencySetup configured={currencyConfigured} />}
          <p className="text-xs text-muted-foreground">{t("coreOnboarding.checklistNote")}</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
