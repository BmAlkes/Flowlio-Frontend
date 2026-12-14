import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router";
import { ArrowRight, Play } from "lucide-react";
import { Navbar } from "@/components/user section/navbar/navbar";
import { Footer } from "@/components/footer/footer";
import { VideoModal } from "@/components/showcase/VideoModal";
import { ShowcaseSchema } from "@/components/showcase/ShowcaseSchema";
import { features, type FeatureCategory } from "@/data/features";
import { useCases } from "@/data/useCases";
import "./showcase.css";

const hasVideo = (id: string) => /^[\w-]{11}$/.test(id) && !/VIDEO|USECASE/.test(id);
const availableFeatures = features.filter((feature) => hasVideo(feature.videoId));
const availableUseCases = useCases.filter((useCase) => hasVideo(useCase.videoId));

type Stop = { id: string; title: string; description: string; videoId: string; duration?: string; stage: string };

// The order a client job moves through Flowlio. Each feature category is one step of it.
const STAGES: { category: Exclude<FeatureCategory, "All"> | "Start"; label: string }[] = [
  { category: "Start", label: "Start here" },
  { category: "CRM", label: "Win the client" },
  { category: "Projects", label: "Plan the project" },
  { category: "Tasks", label: "Hand out the work" },
  { category: "Time", label: "Track the hours" },
  { category: "Billing", label: "Send the invoice" },
  { category: "Client Portal", label: "Keep the client in the loop" },
  { category: "Reports", label: "Look back on the job" },
  { category: "AI", label: "Ask Lio for help" },
];

const overview: Stop = {
  id: "overview",
  title: "The Flowlio overview",
  description: "A walk through the workspace: where clients, projects and the team's daily work live, and how they connect.",
  videoId: "tuhGvLdxhVw",
  stage: "Start here",
};

const route = STAGES.map(({ category, label }) => ({
  label,
  stops: category === "Start"
    ? [overview]
    : features.filter((feature) => feature.category === category).map((feature): Stop => ({ ...feature, stage: label })),
}));
const allStops = route.flatMap((stage) => stage.stops);
const recordedStops = allStops.filter((stop) => hasVideo(stop.videoId));

function VideoPoster({ videoId, title }: { videoId: string; title: string }) {
  const [quality, setQuality] = useState<"maxresdefault" | "hqdefault" | null>("maxresdefault");
  const handleImageFallback = () => setQuality((current) => current === "maxresdefault" ? "hqdefault" : null);
  return (
    <div className="sc-poster">
      <div className="sc-poster-fallback" aria-hidden="true">
        <img src="/logo/logo.png" alt="" />
        <strong>{title}</strong>
      </div>
      {quality && (
        <img
          className="sc-poster-image"
          src={`https://img.youtube.com/vi/${videoId}/${quality}.jpg`}
          alt=""
          loading="lazy"
          onError={handleImageFallback}
          onLoad={(event) => {
            if (event.currentTarget.naturalWidth <= 120) handleImageFallback();
          }}
        />
      )}
    </div>
  );
}

export default function ShowcasePage() {
  const [selectedId, setSelectedId] = useState(overview.id);
  const [video, setVideo] = useState<{ videoId: string; title: string } | null>(null);
  const closeVideo = useCallback(() => setVideo(null), []);

  const selected = recordedStops.find((stop) => stop.id === selectedId) ?? overview;
  const position = allStops.findIndex((stop) => stop.id === selected.id);
  const next = useMemo(() => recordedStops[recordedStops.indexOf(selected) + 1], [selected]);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const choose = (stop: Stop) => {
    setSelectedId(stop.id);
    // On narrow screens the player is out of view, so the video opens straight away.
    if (window.matchMedia("(max-width: 900px)").matches) setVideo(stop);
  };

  return (
    <div className="showcase-page">
      <Helmet>
        <title>Flowlio product videos: follow a client job from lead to invoice</title>
        <meta name="description" content="Short screen recordings of Flowlio, in the order a client job moves through it: winning the client, planning the project, handing out tasks and working with Lio." />
        <link rel="canonical" href="https://flowlioapp.com/showcase" />
      </Helmet>
      <ShowcaseSchema features={availableFeatures} useCases={availableUseCases} />
      <Navbar />
      <main>
        <header className="sc-container sc-intro">
          <h1>Follow a client job through Flowlio.</h1>
          <p>
            Short screen recordings of the real product, in the order the work happens: from the first
            conversation with a lead to the invoice. Pick a step and press play.
          </p>
        </header>

        <section className="sc-band" aria-label="Product videos">
          <div className="sc-container sc-tour">
            <div className="sc-player-column">
              <div className="sc-player-sticky">
                <button className="sc-player" onClick={() => setVideo(selected)} aria-label={`Play ${selected.title}`}>
                  <VideoPoster key={selected.videoId} videoId={selected.videoId} title={selected.title} />
                  <span className="sc-play"><Play size={20} fill="currentColor" /> Play</span>
                </button>
                <div className="sc-caption" aria-live="polite">
                  <p className="sc-caption-meta">
                    {selected.stage}{selected.duration ? <span>{selected.duration}</span> : null}
                  </p>
                  <h2>{selected.title}</h2>
                  <p>{selected.description}</p>
                  {next && (
                    <button className="sc-next" onClick={() => setSelectedId(next.id)}>
                      Next: {next.title} <ArrowRight size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <ol className="sc-route" aria-label="Steps of a client job">
              {route.map((stage) => (
                <li key={stage.label} className={`sc-stage${allStops.indexOf(stage.stops[0]) <= position ? " is-reached" : ""}`}>
                  <h3>{stage.label}</h3>
                  <ul>
                    {stage.stops.map((stop) => {
                      const index = allStops.indexOf(stop);
                      const reached = index <= position ? " is-reached" : "";
                      if (!hasVideo(stop.videoId)) {
                        return (
                          <li key={stop.id} className={`sc-stop is-missing${reached}`}>
                            <span className="sc-dot" aria-hidden="true" />
                            <span className="sc-stop-title">{stop.title}</span>
                            <span className="sc-stop-note">Not recorded yet</span>
                          </li>
                        );
                      }
                      return (
                        <li key={stop.id} className={`sc-stop${reached}`}>
                          <button aria-pressed={stop.id === selected.id} onClick={() => choose(stop)}>
                            <span className="sc-dot" aria-hidden="true" />
                            <span className="sc-stop-title">{stop.title}</span>
                            <span className="sc-stop-note">{stop.duration ?? "Overview"}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="sc-container sc-teams" aria-labelledby="teams-heading">
          <h2 id="teams-heading">Who runs their client work this way</h2>
          <dl>
            {useCases.map((useCase) => (
              <Fragment key={useCase.id}>
                <dt>{useCase.persona}</dt>
                <dd>
                  <p>{useCase.description}</p>
                  <p className="sc-uses">Uses most: {useCase.features.join(", ")}</p>
                </dd>
              </Fragment>
            ))}
          </dl>
        </section>

        <section className="sc-container sc-end" aria-labelledby="end-heading">
          <div>
            <h2 id="end-heading">Try it on your next client job.</h2>
            <p>Start free, no credit card.</p>
          </div>
          <div className="sc-end-actions">
            <Link to="/auth/signup" className="sc-button">Start free <ArrowRight size={17} /></Link>
            <Link to="/pricing" className="sc-link">Compare plans</Link>
          </div>
        </section>
      </main>
      <Footer />
      <VideoModal isOpen={video !== null} videoId={video?.videoId ?? ""} title={video?.title ?? ""} onClose={closeVideo} />
    </div>
  );
}
