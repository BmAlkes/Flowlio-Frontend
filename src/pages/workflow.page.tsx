import { PageSeo } from "@/components/seo/PageSeo";
import { Footer } from "@/components/footer/footer";
import { Navbar } from "@/components/user section/navbar/navbar";
import { SubscribeTo } from "@/components/user section/subscribeto";
import { Superchared } from "@/components/user section/superchared";
import { WorkflowdDetails } from "@/components/user section/work-flow/workflowdetails";
import { WorkflowHero } from "@/components/user section/work-flow/workflowhero";
import { WorkflowSteps } from "@/components/user section/work-flow/workflowsteps";
import { useEffect } from "react";

const WORKFLOW_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "From Lead to Invoice: the Flowlio Workflow",
  "description": "See how Flowlio connects every step of your business — capture leads, convert clients, plan projects, track time and get paid — all in one platform.",
  "url": "https://flowlioapp.com/workflow",
  "publisher": {
    "@type": "Organization",
    "name": "Flowlio",
    "url": "https://flowlioapp.com",
    "logo": {
      "@type": "ImageObject",
      "url": "https://flowlioapp.com/logo/logo.png"
    }
  },
  "breadcrumb": {
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://flowlioapp.com/" },
      { "@type": "ListItem", "position": 2, "name": "Workflow", "item": "https://flowlioapp.com/workflow" }
    ]
  }
};

export const WorkFlowPage = () => {
  useEffect(() => {
    scrollTo(0, 0);
  }, []);

  return (
    <>
      <PageSeo path="/workflow">
        <script type="application/ld+json">{JSON.stringify(WORKFLOW_SCHEMA)}</script>
      </PageSeo>

      <Navbar />
      <WorkflowHero />
      <WorkflowSteps />
      <WorkflowdDetails />
      <Superchared isWorkFlow={true} />
      <SubscribeTo />
      <Footer />
    </>
  );
};
