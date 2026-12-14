import { Navbar } from "@/components/user section/navbar/navbar";
import { Pricing } from "@/components/user section/pricing/pricing";
import { Footer } from "@/components/footer/footer";
import { useEffect, useState } from "react";
import { PageSeo } from "@/components/seo/PageSeo";

export const PricingPage = () => {
  const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
  useEffect(() => {
    scrollTo(0, 0);
  }, []);
  return (
    <>
      <PageSeo path="/pricing" />
      <Navbar selectedPlan={selectedPlan} />
      <Pricing selectedPlan={selectedPlan} setSelectedPlan={setSelectedPlan} />
      <Footer />
    </>
  );
};
