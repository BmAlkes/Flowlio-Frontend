import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router";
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

  const niche = params.get("nicho");
  const validNiche = niche && (NICHES as readonly string[]).includes(niche) ? niche : null;

  const signup = useMemo(() => {
    const kept = new URLSearchParams();
    TRACKING.forEach(key => { const value = params.get(key); if (value) kept.set(key, value.slice(0, 100)); });
    const query = kept.toString();
    return `/auth/signup${query ? `?${query}` : ""}`;
  }, [params]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = t("agencyLanding.meta.title");
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previous = meta?.content;
    if (meta) meta.content = t("agencyLanding.meta.description");
    return () => { if (meta && previous !== undefined) meta.content = previous; };
  }, [t, language]);

  useLandingMotion(root, language);

  return <div ref={root} className="al-root">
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
