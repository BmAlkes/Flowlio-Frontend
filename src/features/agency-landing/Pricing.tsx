import type { CSSProperties } from "react";
import { Link, useNavigate } from "react-router";
import { Loader2 } from "lucide-react";
import { useFetchPublicPlans } from "@/hooks/usefetchplans";
import { usePlanSelectionStore } from "@/store/planSelection.store";
import type { IPlan } from "@/types";
import { Check } from "./Sections";
import { useCopy } from "./Mocks";

const LOCALES: Record<string, string> = { pt: "pt-BR", en: "en-US", es: "es", he: "he-IL" };

export function formatPrice(plan: IPlan, language: string) {
  const price = Number(plan.price);
  const currency = plan.currency || "USD";
  try {
    return new Intl.NumberFormat(LOCALES[language] ?? language, { style: "currency", currency, maximumFractionDigits: 2, minimumFractionDigits: Number.isInteger(price) ? 0 : 2 }).format(price);
  } catch { return `${currency} ${price.toFixed(2)}`; }
}

function period(plan: IPlan) {
  const type = plan.durationType || plan.billingCycle || "monthly";
  return type === "yearly" ? "year" : type === "days" ? "day" : "month";
}

/** The real plans from the server, the same ones /pricing shows; choosing one goes to signup like /pricing does. */
export function Pricing() {
  const { k, language } = useCopy();
  const navigate = useNavigate();
  const { setSelectedPlan } = usePlanSelectionStore();
  const { data, isLoading, isError, refetch } = useFetchPublicPlans();
  const plans = [...(data?.data ?? [])].filter(plan => plan.isActive !== false).sort((a, b) => Number(a.price) - Number(b.price) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).slice(0, 4);
  // Cheapest first; the highlight goes to the plan just above the middle, never to the free one.
  const featuredIndex = plans.length >= 3 ? Math.floor(plans.length / 2) : -1;

  const choose = (plan: IPlan) => {
    const index = (data?.data ?? []).indexOf(plan);
    setSelectedPlan(index, plan.id, { name: plan.name, price: plan.price, description: plan.description });
    navigate("/auth/signup", { state: { fromPricing: true, selectedPlan: index } });
  };

  return <section id="precos" className="al-pricing">
    <div className="al-w al-section">
      <div className="al-heading center" data-reveal="">
        <span className="al-pill">{k("pricing.pill")}</span>
        <h2>{k("pricing.title")}</h2>
        <p className="al-sub">{k("pricing.subtitle")}</p>
      </div>
      {isLoading
        ? <p className="al-status" role="status"><Loader2 className="al-spin" size={20} aria-hidden="true" />{k("pricing.loading")}</p>
        : isError || !plans.length
          ? <div className="al-status" role="alert"><p>{k("pricing.error")}</p><button type="button" className="al-btn o sm" onClick={() => void refetch()}>{k("pricing.retry")}</button></div>
          : <div className="al-plans" style={{ "--cols": plans.length } as CSSProperties}>
            {plans.map((plan, i) => {
              const free = Number(plan.price) === 0;
              const features = plan.features?.customFeatures ?? [];
              const trial = plan.trialDays ?? 7;
              const featured = i === featuredIndex;
              return <article key={plan.id} className={`al-plan ${featured ? "featured" : ""}`} data-reveal="" aria-labelledby={`al-plan-${plan.id}`}>
                <h3 id={`al-plan-${plan.id}`}>{plan.customPlanName || plan.name}</h3>
                {plan.description && <p className="al-plan-desc">{plan.description}</p>}
                <p className="al-price">{free ? k("pricing.free") : <>{formatPrice(plan, language)}<small>{k(`pricing.per.${period(plan)}`)}</small></>}</p>
                {!free && trial > 0 && <p className="al-trial">{k("pricing.trial", { count: trial })}</p>}
                {features.length > 0 && <ul>{features.slice(0, 6).map((feature, j) => <li key={`${feature}-${j}`}><Check />{feature}</li>)}</ul>}
                <button type="button" className={`al-btn ${featured ? "p" : "o"}`} onClick={() => choose(plan)}>{free || trial > 0 ? k("pricing.start") : k("pricing.choose")}</button>
              </article>;
            })}
          </div>}
      <p className="al-center"><Link to="/pricing">{k("pricing.all")}</Link></p>
    </div>
  </section>;
}
