import { useEffect, useMemo, useRef } from "react";
import { useLocation, useSearchParams } from "react-router";
import { PageSeo } from "@/components/seo/PageSeo";
import { useTranslation } from "react-i18next";
import "@/features/agency-landing/i18n";
import "@/features/agency-landing/landing.css";
import { LANGUAGES, NICHES } from "@/features/agency-landing/i18n";
import { Audience, Faq, Features, Footer, Hero, LioSection, Nav, Steps, Why } from "@/features/agency-landing/Sections";
import { Story } from "@/features/agency-landing/Story";
import { Pricing } from "@/features/agency-landing/Pricing";
import { Final } from "@/features/agency-landing/Final";
import { useLandingMotion } from "@/features/agency-landing/motion";

const TRACKING = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"];

/**
 * The prospecting landing page. Links can carry ?lang=pt|en|es|he to open in the prospect's language
 * and ?nicho=marketing|design|dev|consultoria|freelancer to tailor the headline; UTM tags follow to signup.
 */
export default function AgencyLandingPage() {
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const language = i18n.resolvedLanguage || i18n.language;

  const lang = params.get("lang");
  useEffect(() => {
    if (lang && (LANGUAGES as readonly string[]).includes(lang) && lang !== language) void i18n.changeLanguage(lang);
  }, [lang, language, i18n]);

  // /agencias is the Portuguese address. Without ?lang it opens in Portuguese, unless the visitor
  // already chose a language other than the English default. Only on arrival, so the switcher still works.
  const portuguese = useLocation().pathname.startsWith("/agencias");
  useEffect(() => {
    if (portuguese && !lang && language === "en") void i18n.changeLanguage("pt");
  }, []);

  const niche = params.get("nicho");
  const validNiche = niche && (NICHES as readonly string[]).includes(niche) ? niche : null;

  const signup = useMemo(() => {
    const kept = new URLSearchParams();
    TRACKING.forEach(key => { const value = params.get(key); if (value) kept.set(key, value.slice(0, 100)); });
    const query = kept.toString();
    return `/auth/signup${query ? `?${query}` : ""}`;
  }, [params]);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  useLandingMotion(root, language);

  return <div ref={root} className="al-root">
    <PageSeo path={portuguese ? "/agencias" : "/agencies"} title={t("agencyLanding.meta.title")} description={t("agencyLanding.meta.description")} />
    <Nav signup={signup} />
    <main>
      <Hero niche={validNiche} signup={signup} />
      <Audience />
      <Features />
      <Steps />
      <Story />
      <LioSection />
      <Why />
      <Pricing />
      <Faq />
      <Final signup={signup} />
    </main>
    <Footer />
  </div>;
}
