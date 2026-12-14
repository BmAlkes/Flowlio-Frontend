import { PageSeo } from "@/components/seo/PageSeo";
import { Footer } from "@/components/footer/footer";
import { Box } from "@/components/ui/box";
import { InsightsMetrics } from "@/components/user section/insights/insightsmetrics";
import { InsightsCards } from "@/components/user section/insights/insightscards";
import { InsightsHero } from "@/components/user section/insights/insightshero";
import { Navbar } from "@/components/user section/navbar/navbar";
import { SubscribeTo } from "@/components/user section/subscribeto";
import { useEffect } from "react";

const INSIGHTS_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Business Analytics & Insights — Flowlio",
  "description": "Monitor project progress, team performance, invoice totals and billable hours — all in one real-time dashboard. Flowlio turns your business data into clear, actionable reports.",
  "url": "https://flowlioapp.com/insights",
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
      { "@type": "ListItem", "position": 2, "name": "Insights", "item": "https://flowlioapp.com/insights" }
    ]
  }
};

export const InsightsPage = () => {
  useEffect(() => {
    scrollTo(0, 0);
  }, []);

  return (
    <>
      <PageSeo path="/insights">
        <script type="application/ld+json">{JSON.stringify(INSIGHTS_SCHEMA)}</script>
      </PageSeo>

      <Navbar />
      <Box className="relative w-full h-full mb-110 max-md:mb-240">
        <InsightsHero />
        <InsightsCards />
      </Box>
      <InsightsMetrics />
      <SubscribeTo />
      <Footer />
    </>
  );
};
