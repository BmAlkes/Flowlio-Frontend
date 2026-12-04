import { useTranslation } from "react-i18next";

export const LOGO = "/logo/logowithtext.png";
export const LIO = "/dashboard/lio/lio-hello-still.webp";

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

const BARS = [30, 45, 38, 60, 55, 78, 92];
const PROGRESS = [68, 42, 90, 20];

/** The product in the hero: Flowlio's dashboard inside a laptop, with live-looking cards around it. */
export function LaptopMock() {
  const { k, list } = useCopy();
  const menu = list("mock.menu"), stages = list("mock.stages"), names = list("mock.projectNames");
  return <div className="al-device">
    <div className="al-laptop">
      <div className="al-screen">
        <aside className="al-side">
          <img src={LOGO} alt="" className="al-side-logo" />
          {menu.map((item, i) => <span key={item} className={i === 0 ? "on" : undefined}>{item}</span>)}
        </aside>
        <div className="al-main">
          <div className="al-row"><strong>{k("mock.greeting")}</strong><span className="al-chip">{k("mock.thisWeek")}</span></div>
          <div className="al-stats">
            <div><small>{k("mock.statLeads")}</small><b>24</b></div>
            <div><small>{k("mock.statProjects")}</small><b>8</b></div>
            <div><small>{k("mock.statHours")}</small><b>126h</b></div>
            <div className="warn"><small>{k("mock.statWaiting")}</small><b>3</b></div>
          </div>
          <div className="al-panels">
            <div className="al-panel grow">
              <small className="al-panel-title">{k("mock.funnel")}</small>
              <div className="al-stages">{stages.map((stage, i) => <div key={stage} data-step={i}><span>{stage}</span><b>{[9, 7, 5, 3][i]}</b></div>)}</div>
              <div className="al-bars">{BARS.map((h, i) => <i key={i} style={{ height: `${h}%`, opacity: 0.35 + i * 0.1 }} />)}</div>
            </div>
            <div className="al-panel">
              <small className="al-panel-title">{k("mock.projects")}</small>
              {names.map((name, i) => <div key={name} className="al-progress"><span>{name}</span><i><em style={{ width: `${PROGRESS[i]}%` }} className={i === 2 ? "ok" : undefined} /></i></div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="al-base" aria-hidden="true" />

    <div className="al-float al-glass f1">
      <strong className="al-accent">{k("mock.automation")}</strong>
      <span className="al-flow-step">{k("mock.automationWhen")}</span>
      <span aria-hidden="true" className="al-arrow">↓</span>
      <span className="al-flow-step on">{k("mock.automationThen")}</span>
    </div>
    <div className="al-float al-glass f2">
      <img src={LIO} alt="" width={54} height={54} />
      <p><strong className="al-accent">{k("mock.lio")}</strong><br />{k("mock.lioSays")}</p>
    </div>
    <div className="al-float al-glass f3">
      <div><small>{k("mock.hoursOf")}</small><b className="al-big">16h 24m</b></div>
      <span className="al-play" aria-hidden="true" />
    </div>
    <div className="al-float al-glass f4">
      <div className="al-row"><strong>{k("mock.approved")}</strong><span className="al-tick" aria-hidden="true">✓</span></div>
      <small>{k("mock.approvedOf")}</small>
    </div>
  </div>;
}

export function FunnelMock() {
  const { k, list } = useCopy();
  return <div className="al-glass al-mock">
    <div className="al-row"><strong>{k("mock.funnel")}</strong></div>
    {list("mock.stages").map((stage, i) => <div key={stage} className="al-funnel-row">
      <span>{stage}</span><i><em style={{ width: `${[100, 78, 56, 34][i]}%`, opacity: 0.4 + i * 0.2 }} /></i><b>{[9, 7, 5, 3][i]}</b>
    </div>)}
    <div className="al-note"><span className="al-dot" aria-hidden="true" />{k("mock.newLead")}</div>
  </div>;
}

export function PlannerMock() {
  const { k, list } = useCopy();
  return <div className="al-glass al-mock">
    <div className="al-planner-prompt"><img src={LIO} alt="" width={36} height={36} /><span>{k("mock.plannerPrompt")}</span></div>
    <ol className="al-phases">
      {list("mock.plannerPhases").map((phase, i) => <li key={phase}>
        <span>{phase}</span>
        <i aria-hidden="true"><em style={{ marginInlineStart: `${[0, 15, 35, 65, 85][i]}%`, width: `${[18, 22, 34, 22, 15][i]}%` }} /></i>
        <small>{[1, 1, 2, 1, 1][i]} {k("mock.plannerWeeks")}</small>
      </li>)}
    </ol>
    <span className="al-fake-button">{k("mock.plannerCreate")}</span>
  </div>;
}

export function ProofMock() {
  const { k, list } = useCopy();
  const comments = list("mock.proofComments");
  return <div className="al-proof">
    <div className="al-art" aria-hidden="true">
      <span className="al-art-brand">PADARIA GRÃO</span>
      <span className="al-art-title">pão de<br />verão</span>
      <span className="al-pin" style={{ insetInlineStart: "64%", top: "20%" }}>1</span>
      <span className="al-pin" style={{ insetInlineStart: "30%", top: "38%" }}>2</span>
    </div>
    <div className="al-proof-side">
      <div className="al-row"><small>{k("mock.proofFile")}</small><small>v3</small></div>
      {comments.map((comment, i) => <div key={comment} className="al-comment"><strong>{i + 1} · Marina</strong><br />{comment}</div>)}
      <div className="al-proof-actions"><span>{k("mock.proofAsk")}</span><span className="on">{k("mock.proofApprove")}</span></div>
    </div>
  </div>;
}

export function ReportMock() {
  const { k, list } = useCopy();
  return <article className="al-glass al-mock al-report">
    <small>{k("mock.reportFrom")}</small>
    <strong className="al-report-title">{k("mock.reportTitle")}</strong>
    <p>{k("mock.reportBody")}</p>
    <div className="al-chips">{list("mock.reportChips").map((chip, i) => <span key={chip} className={i === 2 ? "warn" : undefined}>{chip}</span>)}</div>
  </article>;
}
