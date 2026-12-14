import { Link } from "react-router";
import { ArrowRight } from "lucide-react";

/** The closing panel of the blog pages: try Flowlio. */
export const BlogCta = () => (
  <section className="blog-cta">
    <div>
      <h2>Put these ideas to work in Flowlio.</h2>
      <p>Leads, projects, tasks and client approvals in one place. Start free, no credit card.</p>
    </div>
    <div className="blog-cta-actions">
      <Link to="/auth/signup" className="blog-btn white">Start free <ArrowRight size={18} /></Link>
      <Link to="/how-it-works" className="blog-btn outline">See how it works</Link>
    </div>
  </section>
);
