import { useCallback, useEffect, useRef, useState } from "react";
import { PageSeo } from "@/components/seo/PageSeo";
import { Link } from "react-router";
import { ArrowRight, Check, CheckCircle2, Play, Sparkles } from "lucide-react";
import { Navbar } from "@/components/user section/navbar/navbar";
import { Footer } from "@/components/footer/footer";
import { VideoModal } from "@/components/showcase/VideoModal";
import { ShowcaseSchema } from "@/components/showcase/ShowcaseSchema";
import { CATEGORIES, features, type FeatureCategory } from "@/data/features";
import { useCases } from "@/data/useCases";
import "./howitworks.css";

const hasVideo = (id: string) => /^[\w-]{11}$/.test(id) && !/VIDEO|USECASE/.test(id);
const availableFeatures = features.filter((feature) => hasVideo(feature.videoId));
const availableUseCases = useCases.filter((useCase) => hasVideo(useCase.videoId));
const videoById = (id: string) => availableFeatures.find((feature) => feature.id === id);

type Video = { videoId: string; title: string; duration?: string };
const overview: Video = { videoId: "OcRjwPOZgbs", title: "The Flowlio overview" };
const OVERVIEW_POINTS = [
  "Manage leads, clients and sales pipelines with CRM",
  "Create AI-powered business proposals",
  "Organize projects, tasks and timelines",
  "Manage your calendar and team workload",
  "Track working hours and productivity",
  "Collaborate with clients through a dedicated client portal",
  "Create invoices, manage payments and track revenue",
  "Generate reports and spot project risks with Lio, our AI assistant",
];
const LIO = "/dashboard/lio/lio-hello-still.webp";
const shot = (name: string) => `/landing/en/${name}.webp`;

const STEPS = [
  {
    id: "win",
    title: "Win the client",
    text: "Leads arrive from your website forms through webhooks, or you add them yourself. Each one moves through your pipeline until the contract is signed.",
    points: ["A pipeline from new lead to contract signed", "Overdue follow-ups and hot leads at the top", "The value of every open deal, stage by stage"],
    image: { src: shot("leads"), width: 1240, height: 711, alt: "The Flowlio leads pipeline with deals in five stages" },
    badge: { label: "Pipeline value", value: "USD 151,900" },
    videos: ["sales-pipeline", "crm-contacts"],
  },
  {
    id: "plan",
    title: "Plan the project with Lio",
    text: "Paste the brief or pick a proposal. Lio drafts the phases, tasks and hours from your agency's history, and Flowlio sets the dates from the team's capacity. Nothing is created until you review it.",
    points: ["Phases and tasks with estimated hours", "Dates based on who is free", "Questions to ask the client before you start"],
    image: { src: shot("plan"), width: 1240, height: 711, alt: "Lio drafting a project plan with phases, tasks and hours" },
    badge: { label: "Drafted by Lio", value: "13 tasks · 75 h" },
    videos: ["create-project", "project-templates", "ai-assistant"],
  },
  {
    id: "work",
    title: "Run the work with your team",
    text: "Every task across every project sits on one board. The team sees what is due this week, and you see what is running late before the client does.",
    points: ["Board and list views across all projects", "Overdue and due-this-week work stands out", "Comments stay on the task they belong to"],
    image: { src: shot("tasks"), width: 1240, height: 711, alt: "The Flowlio task board with to do, in progress, delay and changes columns" },
    badge: { label: "Due this week", value: "7 tasks" },
    videos: ["task-assignment"],
  },
  {
    id: "approve",
    title: "Get the client's approval",
    text: "Share a design and the client clicks anywhere on it to leave a comment. Each comment can become a task, and every version stays in the history.",
    points: ["Pinned comments right on the image", "Internal notes the client never sees", "Every version kept, v1, v2 and on"],
    image: { src: shot("proof"), width: 1240, height: 711, alt: "A design waiting for client approval with pinned comments" },
    badge: { label: "Status", value: "Waiting for the client" },
    videos: [],
  },
  {
    id: "report",
    title: "Keep the client informed",
    text: "Each week Lio writes a summary for every client: how far the project is, when it will be delivered and what is waiting for their reply.",
    points: ["Progress and delivery date in one view", "What is waiting on the client, with a link to the portal", "Written by Lio from the project's real data"],
    image: { src: shot("report"), width: 760, height: 1036, alt: "A weekly client summary written by Lio" },
    badge: { label: "Delivery", value: "Dec 18 · On track" },
    videos: [],
  },
];

// Every feature is listed. Recorded ones play; the rest say they are coming, and turn into videos
// as soon as their YouTube id replaces the placeholder in src/data/features.ts.
const library = [...features].sort((a, b) => Number(hasVideo(b.videoId)) - Number(hasVideo(a.videoId)));
const libraryCategories = CATEGORIES.filter((category) => category === "All" || features.some((feature) => feature.category === category));

// Sections fade in as they reach the screen. Without JavaScript or with reduced motion, everything is simply visible.
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = root.current;
    if (!element || typeof IntersectionObserver === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    element.classList.add("hiw-motion");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); observer.unobserve(entry.target); }
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    element.querySelectorAll("[data-reveal]").forEach((node) => {
      // Whatever is already on screen shows at once; the rest waits for the observer.
      if (node.getBoundingClientRect().top < window.innerHeight) node.classList.add("is-in");
      else observer.observe(node);
    });
    return () => observer.disconnect();
  }, [root]);
}

function Thumb({ videoId, title }: { videoId: string; title: string }) {
  const [quality, setQuality] = useState<"maxresdefault" | "hqdefault" | null>("maxresdefault");
  const fallback = () => setQuality((current) => current === "maxresdefault" ? "hqdefault" : null);
  if (!quality) return <div className="hiw-thumb-fallback"><img src="/logo/logo.png" alt="" /><span>{title}</span></div>;
  return (
    <img className="hiw-thumb-img" src={`https://img.youtube.com/vi/${videoId}/${quality}.jpg`} alt="" loading="lazy"
      onError={fallback} onLoad={(event) => { if (event.currentTarget.naturalWidth <= 120) fallback(); }} />
  );
}

export default function HowItWorksPage() {
  const root = useRef<HTMLDivElement>(null);
  const [video, setVideo] = useState<Video | null>(null);
  const closeVideo = useCallback(() => setVideo(null), []);
  const [category, setCategory] = useState<FeatureCategory>("All");
  const shown = category === "All" ? library : library.filter((feature) => feature.category === category);
  const recordedCount = shown.filter((feature) => hasVideo(feature.videoId)).length;
  useReveal(root);
  useEffect(() => { window.scrollTo(0, 0); }, []);

  return (
    <div className="hiw" ref={root}>
      <PageSeo path="/how-it-works" />
      <ShowcaseSchema features={availableFeatures} useCases={availableUseCases} />
      <Navbar />

      <main>
        <section className="hiw-hero">
          <div className="hiw-w hiw-hero-row">
            <div className="hiw-hero-copy">
              <span className="hiw-pill"><Sparkles size={14} /> How Flowlio works</span>
              <h1>From first lead to <span className="hiw-grad">approved delivery.</span></h1>
              <p className="hiw-lede">
                Flowlio follows a client job from the first conversation to the weekly report.
                Here is what happens at each step, shown with real screens from the product.
              </p>
              <div className="hiw-actions">
                <Link to="/auth/signup" className="hiw-btn primary">Start free <ArrowRight size={18} /></Link>
                <button className="hiw-btn ghost" onClick={() => setVideo(overview)}><Play size={16} fill="currentColor" /> Watch the tour</button>
              </div>
              <p className="hiw-note"><Check size={15} /> Start free, no credit card.</p>
            </div>
            <div className="hiw-hero-visual">
              <figure className="hiw-window">
                <div className="hiw-window-bar" aria-hidden="true"><i /><i /><i /></div>
                <img src={shot("dashboard")} alt="The Flowlio dashboard with Lio's summary of the day" width={1600} height={1000} />
              </figure>
              <div className="hiw-float hiw-glass f1" aria-hidden="true">
                <img src={LIO} alt="" width={48} height={48} />
                <p><strong>Lio</strong>3 tasks are due today. Want a summary by client?</p>
              </div>
              <div className="hiw-float hiw-glass f2" aria-hidden="true">
                <CheckCircle2 size={22} />
                <p><strong>Approved by the client</strong>Summer post · v2</p>
              </div>
            </div>
          </div>

          <nav className="hiw-w hiw-route" aria-label="Steps">
            <ol>
              {STEPS.map((step, index) => (
                <li key={step.id}><a href={`#${step.id}`}><span>{index + 1}</span>{step.title}</a></li>
              ))}
            </ol>
          </nav>
        </section>

        <div className="hiw-steps">
          {STEPS.map((step, index) => {
            const videos = step.videos.map(videoById).filter((item): item is NonNullable<typeof item> => !!item);
            return (
              <section key={step.id} id={step.id} className={`hiw-w hiw-step${index % 2 ? " flip" : ""}`} aria-labelledby={`${step.id}-title`}>
                <div className="hiw-step-copy" data-reveal="">
                  <span className="hiw-step-num">Step {index + 1}</span>
                  <h2 id={`${step.id}-title`}>{step.title}</h2>
                  <p>{step.text}</p>
                  <ul>{step.points.map((point) => <li key={point}><Check size={16} />{point}</li>)}</ul>
                  {videos.length > 0 && (
                    <div className="hiw-step-videos">
                      {videos.map((item) => (
                        <button key={item.id} onClick={() => setVideo(item)}>
                          <span className="hiw-play-dot"><Play size={11} fill="currentColor" /></span>
                          {item.title}<small>{item.duration}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="hiw-step-visual" data-reveal="">
                  <figure className={`hiw-window${step.image.height > step.image.width ? " narrow" : ""}`}>
                    <div className="hiw-window-bar" aria-hidden="true"><i /><i /><i /></div>
                    <img src={step.image.src} alt={step.image.alt} width={step.image.width} height={step.image.height} loading="lazy" />
                  </figure>
                  <div className="hiw-badge hiw-glass" aria-hidden="true">
                    <span>{step.badge.label}</span><strong>{step.badge.value}</strong>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <section className="hiw-tour" aria-labelledby="tour-title">
          <div className="hiw-w">
            <div className="hiw-tour-head" data-reveal="">
              <span className="hiw-pill dark"><Play size={13} fill="currentColor" /> Product videos</span>
              <h2 id="tour-title">See it in motion.</h2>
              <p>Short screen recordings of the real product. Start with the overview, or pick the part of Flowlio you want to see.</p>
            </div>
            <div className="hiw-video main" data-reveal="">
              <button className="hiw-video-media" onClick={() => setVideo(overview)} aria-label={`Watch ${overview.title}`}>
                <Thumb videoId={overview.videoId} title={overview.title} />
                <span className="hiw-video-play"><Play size={22} fill="currentColor" /></span>
              </button>
              <div className="hiw-video-text">
                <small>Full overview</small>
                <strong>{overview.title}</strong>
                <p className="hiw-overview-lead">From your first lead to your final payment, manage your entire business in one intelligent workspace. Spend less time switching between tools and more time growing your business.</p>
                <ul className="hiw-overview-list">
                  {OVERVIEW_POINTS.map((point) => (
                    <li key={point}><Check size={16} aria-hidden="true" /> {point}</li>
                  ))}
                </ul>
                <p className="hiw-overview-tag">One platform. One workspace. A better way to run your business.</p>
              </div>
            </div>

            <div className="hiw-library-bar" data-reveal="">
              <div className="hiw-filters" role="group" aria-label="Filter videos by area">
                {libraryCategories.map((item) => (
                  <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item === "All" ? "All features" : item}</button>
                ))}
              </div>
              <p className="hiw-library-count" aria-live="polite">
                {shown.length} features · {recordedCount} ready to watch
              </p>
            </div>

            <div className="hiw-tour-grid">
              {shown.map((feature) => hasVideo(feature.videoId) ? (
                <button key={feature.id} className="hiw-video" onClick={() => setVideo(feature)} aria-label={`Watch ${feature.title}`}>
                  <span className="hiw-video-media">
                    <Thumb videoId={feature.videoId} title={feature.title} />
                    <span className="hiw-video-play"><Play size={16} fill="currentColor" /></span>
                  </span>
                  <span className="hiw-video-text">
                    <span className="hiw-video-cat">{feature.category}</span>
                    <strong>{feature.title}</strong>
                    <small>{feature.duration}</small>
                  </span>
                </button>
              ) : (
                <article key={feature.id} className="hiw-video soon">
                  <span className="hiw-video-media">
                    <span className="hiw-soon-poster" aria-hidden="true"><img src="/logo/logo.png" alt="" /><span>{feature.category}</span></span>
                    <span className="hiw-soon-tag">Video coming soon</span>
                  </span>
                  <span className="hiw-video-text">
                    <span className="hiw-video-cat">{feature.category}</span>
                    <strong>{feature.title}</strong>
                    <small className="hiw-soon-desc">{feature.description}</small>
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="hiw-w hiw-teams" aria-labelledby="teams-title">
          <div className="hiw-heading" data-reveal="">
            <span className="hiw-pill">Who it's for</span>
            <h2 id="teams-title">Made for teams that sell their time.</h2>
          </div>
          <div className="hiw-team-grid">
            {useCases.map((useCase) => (
              <article key={useCase.id} className="hiw-team" data-reveal="">
                <h3>{useCase.persona}</h3>
                <p>{useCase.description}</p>
                <ul>{useCase.features.slice(0, 4).map((feature) => <li key={feature}>{feature}</li>)}</ul>
              </article>
            ))}
          </div>
        </section>

        <section className="hiw-w hiw-final-wrap">
          <div className="hiw-final" data-reveal="">
            <div>
              <h2>Run your next client job in Flowlio.</h2>
              <p>Start free, no credit card. Bring your leads, projects and team into one place.</p>
            </div>
            <div className="hiw-actions">
              <Link to="/auth/signup" className="hiw-btn white">Start free <ArrowRight size={18} /></Link>
              <Link to="/pricing" className="hiw-btn outline">Compare plans</Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <VideoModal isOpen={video !== null} videoId={video?.videoId ?? ""} title={video?.title ?? ""} onClose={closeVideo} />
    </div>
  );
}
