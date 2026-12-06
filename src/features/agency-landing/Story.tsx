import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScreenFrame, useCopy, type ShotName } from "./Mocks";

const SCREENS: ShotName[] = ["leads", "plan", "tasks", "proof", "report"];

/**
 * A project's week, chapter by chapter. On wide screens with motion allowed the section pins and
 * scrolling moves through the chapters; otherwise each chapter simply sits above its picture.
 */
export function Story() {
  const { k, list } = useCopy();
  const chapters = list<{ k: string; t: string; d: string }>("story.chapters");
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const section = useRef<HTMLElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const count = chapters.length;

  useLayoutEffect(() => {
    if (!section.current || typeof window.matchMedia !== "function" || !count) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
      setPinned(true);
      trigger.current = ScrollTrigger.create({
        trigger: section.current, start: "top top", end: () => `+=${window.innerHeight * count}`, pin: true,
        onUpdate: self => setActive(Math.min(count - 1, Math.floor(self.progress * count))),
      });
      return () => { trigger.current?.kill(); trigger.current = null; setPinned(false); };
    });
    return () => mm.revert();
  }, [count]);

  const go = (index: number) => {
    const st = trigger.current;
    if (!st) { setActive(index); return; }
    window.scrollTo({ top: st.start + (st.end - st.start) * ((index + 0.5) / count), behavior: "smooth" });
  };

  return <section ref={section} className={`al-story ${pinned ? "pinned" : ""}`} aria-labelledby="al-story-title">
    <div className="al-w al-story-row">
      <div className="al-story-copy">
        <span className="al-pill">{k("story.pill")}</span>
        <h2 id="al-story-title">{k("story.title")}</h2>
        {pinned
          ? <ol className="al-chapters">
            {chapters.map((chapter, i) => <li key={chapter.t}>
              <button type="button" aria-current={i === active ? "step" : undefined} onClick={() => go(i)} className={i === active ? "on" : undefined}>
                <small>{chapter.k}</small><strong>{chapter.t}</strong>
                <span className="al-chapter-d">{chapter.d}</span>
              </button>
            </li>)}
          </ol>
          : null}
        {pinned && <div className="al-story-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(active + 1) / Math.max(1, count)})` }} /></div>}
      </div>
      {pinned
        ? <div className="al-story-stage">
          {SCREENS.slice(0, count).map((screen, i) => <div key={screen} className={`al-story-visual ${i === active ? "on" : ""}`} aria-hidden={i !== active}><ScreenFrame name={screen} /></div>)}
        </div>
        : <ol className="al-story-stack">
          {chapters.map((chapter, i) => {
            const screen = SCREENS[i];
            return <li key={chapter.t} data-reveal="">
              <small>{chapter.k}</small><h3>{chapter.t}</h3><p>{chapter.d}</p>
              {screen && <ScreenFrame name={screen} />}
            </li>;
          })}
        </ol>}
    </div>
  </section>;
}
