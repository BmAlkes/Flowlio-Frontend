import { Link } from "react-router";
import {
  ArrowRight, BarChart3, BookOpen, CalendarDays, CheckSquare, ClipboardList, Clock, FileSignature, Globe2,
  Mail, MessagesSquare, MonitorSmartphone, PenTool, Play, Sparkles, TrendingUp, UserPlus, Users, Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CompactLanguageSwitcher } from "@/components/common/CompactLanguageSwitcher";
import { FlowScene } from "./FlowScene";
import { LaptopMock, LIO, LOGO, useCopy } from "./Mocks";

export function Nav({ signup }: { signup: string }) {
  const { k } = useCopy();
  return <header className="al-nav">
    <div className="al-w al-nav-row">
      <Link to="/" aria-label="Flowlio"><img src={LOGO} alt="Flowlio" className="al-logo" /></Link>
      <nav aria-label={k("nav.label")} className="al-nav-links">
        <a href="#recursos">{k("nav.features")}</a><a href="#como">{k("nav.how")}</a><a href="#precos">{k("nav.pricing")}</a><a href="#duvidas">{k("nav.faq")}</a>
      </nav>
      <div className="al-nav-actions">
        <CompactLanguageSwitcher />
        <Link className="al-btn o sm al-hide-sm" to="/auth/signin">{k("nav.login")}</Link>
        <Link className="al-btn p sm" to={signup}>{k("nav.start")}</Link>
      </div>
    </div>
  </header>;
}

export function Hero({ niche, signup }: { niche: string | null; signup: string }) {
  const { k, list } = useCopy();
  const base = niche ? `hero.niches.${niche}` : "hero";
  return <section className="al-hero">
    <FlowScene className="al-scene" />
    <div className="al-w al-hero-row">
      <div className="al-hero-copy">
        <span className="al-pill" data-in=""><Sparkles size={14} aria-hidden="true" />{k(`${base}.badge`)}</span>
        <h1 data-in="">{k(`${base}.title`)} <span className="al-grad">{k(`${base}.highlight`)}</span></h1>
        <p className="al-lead" data-in="">{k("hero.subtitle")}</p>
        <div className="al-ctas" data-in="">
          <Link className="al-btn p" to={signup}>{k("hero.start")} <ArrowRight size={18} aria-hidden="true" className="al-flip" /></Link>
          <a className="al-btn o" href="#como"><Play size={16} aria-hidden="true" />{k("hero.demo")}</a>
        </div>
        <ul className="al-checks" data-in="">{list("hero.checks").map(item => <li key={item}><Check />{item}</li>)}</ul>
      </div>
      <LaptopMock />
    </div>
  </section>;
}

export function Check() {
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>;
}

export function Audience() {
  const { k, list } = useCopy();
  const items = list("audience.items");
  return <section className="al-audience" aria-label={k("audience.label")}>
    <div className="al-marquee">
      {/* Two copies so the strip loops without a gap; the second is hidden from screen readers. */}
      <ul>{items.map(item => <li key={item}>{item}</li>)}</ul>
      <ul aria-hidden="true">{items.map(item => <li key={item}>{item}</li>)}</ul>
    </div>
  </section>;
}

function Heading({ pill, title, subtitle, center = true }: { pill: string; title: string; subtitle?: string; center?: boolean }) {
  return <div className={center ? "al-heading center" : "al-heading"} data-reveal="">
    <span className="al-pill">{pill}</span>
    <h2>{title}</h2>
    {subtitle && <p className="al-sub">{subtitle}</p>}
  </div>;
}

const FEATURES: { key: string; icon: LucideIcon; tone: string; wide?: boolean }[] = [
  { key: "portal", icon: MonitorSmartphone, tone: "orange", wide: true },
  { key: "leads", icon: UserPlus, tone: "teal" },
  { key: "briefings", icon: ClipboardList, tone: "blue" },
  { key: "projects", icon: BookOpen, tone: "green" },
  { key: "tasks", icon: CheckSquare, tone: "teal" },
  { key: "reports", icon: Mail, tone: "blue" },
  { key: "lio", icon: Sparkles, tone: "teal", wide: true },
  { key: "time", icon: Clock, tone: "green" },
  { key: "proposals", icon: FileSignature, tone: "blue" },
  { key: "automations", icon: Zap, tone: "teal" },
  { key: "calendar", icon: CalendarDays, tone: "green" },
  { key: "conversations", icon: MessagesSquare, tone: "blue" },
  { key: "whiteboards", icon: PenTool, tone: "teal" },
  { key: "languages", icon: Globe2, tone: "green" },
];

export function Features() {
  const { k } = useCopy();
  return <section id="recursos" className="al-section al-w">
    <Heading pill={k("features.pill")} title={k("features.title")} subtitle={k("features.subtitle")} />
    <div className="al-bento">
      {FEATURES.map(({ key, icon: Icon, tone, wide }) => <article key={key} className={`al-feat ${wide ? "wide" : ""}`} data-reveal="">
        {key === "lio"
          ? <img src={LIO} alt="" className="al-feat-lio" width={88} height={88} />
          : <span className={`al-ico ${tone}`} aria-hidden="true"><Icon size={22} /></span>}
        <div><h3>{k(`features.items.${key}.t`)}</h3><p>{k(`features.items.${key}.d`)}</p></div>
      </article>)}
    </div>
  </section>;
}

const STEP_ICONS: LucideIcon[] = [UserPlus, Sparkles, Users, BarChart3];

export function Steps() {
  const { k, list } = useCopy();
  const steps = list<{ t: string; d: string }>("steps.items");
  return <section id="como" className="al-section al-w al-steps">
    <Heading pill={k("steps.pill")} title={k("steps.title")} />
    <div className="al-steps-track">
      <div className="al-steps-line" aria-hidden="true"><i /></div>
      <ol>
        {steps.map((step, i) => {
          const Icon = STEP_ICONS[i] ?? Sparkles;
          return <li key={step.t} data-reveal="">
            <span className={`al-step-ico ${i === steps.length - 1 ? "done" : ""}`} aria-hidden="true">{i === 1 ? <img src={LIO} alt="" width={44} height={44} /> : <Icon size={26} />}</span>
            <h3>{i + 1}. {step.t}</h3><p>{step.d}</p>
          </li>;
        })}
      </ol>
    </div>
  </section>;
}

export function LioSection() {
  const { k, list } = useCopy();
  const chat = list<{ me: boolean; text: string }>("lio.chat");
  return <section className="al-lio">
    <div className="al-w al-lio-row">
      <div className="al-lio-copy" data-reveal="">
        <span className="al-pill light">{k("lio.pill")}</span>
        <h2>{k("lio.title")}</h2>
        <p>{k("lio.subtitle")}</p>
        <img src={LIO} alt="" width={140} height={140} className="al-lio-mascot" />
      </div>
      <div className="al-chat" role="log" aria-label={k("lio.pill")}>
        {chat.map((message, i) => <p key={i} className={message.me ? "me" : "lio"}>{message.text}</p>)}
      </div>
    </div>
  </section>;
}

const WHY_ICONS: LucideIcon[] = [Zap, MessagesSquare, TrendingUp];

export function Why() {
  const { k, list } = useCopy();
  return <section className="al-section al-w">
    <Heading pill={k("why.pill")} title={k("why.title")} />
    <div className="al-why">
      {list<{ t: string; d: string }>("why.items").map((item, i) => {
        const Icon = WHY_ICONS[i] ?? Zap;
        return <div key={item.t} data-reveal=""><span className={`al-ico ${["teal", "orange", "green"][i]}`} aria-hidden="true"><Icon size={22} /></span><div><h3>{item.t}</h3><p>{item.d}</p></div></div>;
      })}
    </div>
  </section>;
}

export function Faq() {
  const { k, list } = useCopy();
  return <section id="duvidas" className="al-section al-w al-faq">
    <h2 data-reveal="">{k("faq.title")}</h2>
    <div>{list<{ q: string; a: string }>("faq.items").map((item, i) => <details key={item.q} open={i === 0}><summary>{item.q}</summary><p>{item.a}</p></details>)}</div>
  </section>;
}

export function Footer() {
  const { k } = useCopy();
  return <footer className="al-footer al-w">
    <div className="al-footer-brand"><img src={LOGO} alt="Flowlio" className="al-logo" /><p>{k("footer.tagline")}</p></div>
    <nav className="al-footer-links" aria-label="Flowlio">
      <div><strong>{k("footer.product")}</strong><a href="#recursos">{k("nav.features")}</a><Link to="/pricing">{k("footer.pricing")}</Link></div>
      <div><strong>{k("footer.company")}</strong><Link to="/blog">{k("footer.blog")}</Link></div>
      <div><strong>{k("footer.legal")}</strong><Link to="/terms-of-service">{k("footer.terms")}</Link><Link to="/privacy-policy">{k("footer.privacy")}</Link></div>
    </nav>
    <p className="al-rights">© {new Date().getFullYear()} Flowlio. {k("footer.rights")}</p>
  </footer>;
}
