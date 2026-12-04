import i18n from "@/configs/i18n.config";
import pt from "@/locales/agency-landing/pt.json";
import en from "@/locales/agency-landing/en.json";
import es from "@/locales/agency-landing/es.json";
import he from "@/locales/agency-landing/he.json";

// Registered here, not in the app's i18n config, so the landing's copy only loads with the landing page.
for (const [language, copy] of Object.entries({ pt, en, es, he })) {
  i18n.addResourceBundle(language, "translation", { agencyLanding: copy }, true, true);
}

export const LANGUAGES = ["pt", "en", "es", "he"] as const;
export type Language = (typeof LANGUAGES)[number];
export const NICHES = ["marketing", "design", "dev", "consultoria", "freelancer"] as const;
