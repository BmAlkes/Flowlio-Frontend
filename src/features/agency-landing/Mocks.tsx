import { useTranslation } from "react-i18next";

export const LOGO = "/logo/logowithtext.png";
export const LIO = "/dashboard/lio/lio-hello-still.webp";

const SHOT_LANGUAGES = ["pt", "en", "es", "he"];

/** Arrays from the landing's copy; an empty list if a translation is missing. */
export function useCopy() {
  const { t, i18n } = useTranslation();
  const k = (key: string, options?: Record<string, unknown>) => t(`agencyLanding.${key}`, options);
  const list = <T = string>(key: string): T[] => {
    const value = t(`agencyLanding.${key}`, { returnObjects: true });
    return Array.isArray(value) ? (value as T[]) : [];
  };
  return { k, list, language: i18n.resolvedLanguage || i18n.language };
}

/**
 * Real screens of the Flowlio demo account (public/landing/<lang>/), captured in each language so a
 * Hebrew visitor sees the product in Hebrew. Sizes are the files' own, so the layout doesn't jump.
 */
const SHOTS = {
  dashboard: { width: 1600, height: 1000 },
  leads: { width: 1240, height: 711 },
  plan: { width: 1240, height: 711 },
  tasks: { width: 1240, height: 711 },
  proof: { width: 1240, height: 711 },
  report: { width: 760, height: 1036 },
} as const;
export type ShotName = keyof typeof SHOTS;

export function Shot({ name, eager = false, className }: { name: ShotName; eager?: boolean; className?: string }) {
  const { k, language } = useCopy();
  const lang = SHOT_LANGUAGES.includes(language) ? language : "en";
  const { width, height } = SHOTS[name];
  return <img src={`/landing/${lang}/${name}.webp`} alt={k(`shots.${name}`)} width={width} height={height}
    loading={eager ? "eager" : "lazy"} decoding="async" className={className} />;
}

/** The product in the hero: Flowlio's real dashboard inside a laptop, with two live-looking cards around it. */
export function LaptopMock() {
  const { k } = useCopy();
  return <div className="al-device">
    <div className="al-laptop">
      <div className="al-screen"><Shot name="dashboard" eager className="al-shot" /></div>
    </div>
    <div className="al-base" aria-hidden="true" />

    <div className="al-float al-glass f1" aria-hidden="true">
      <strong className="al-accent">{k("mock.automation")}</strong>
      <span className="al-flow-step">{k("mock.automationWhen")}</span>
      <span className="al-arrow">↓</span>
      <span className="al-flow-step on">{k("mock.automationThen")}</span>
    </div>
    <div className="al-float al-glass f2" aria-hidden="true">
      <img src={LIO} alt="" width={54} height={54} />
      <p><strong className="al-accent">{k("mock.lio")}</strong><br />{k("mock.lioSays")}</p>
    </div>
  </div>;
}

/** A real screen in a light window frame, for the story chapters. */
export function ScreenFrame({ name }: { name: ShotName }) {
  return <figure className={`al-frame ${name === "report" ? "narrow" : ""}`}>
    <div className="al-frame-bar" aria-hidden="true"><i /><i /><i /></div>
    <Shot name={name} />
  </figure>;
}
