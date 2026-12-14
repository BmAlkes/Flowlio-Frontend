import SupportHeader from "@/components/support/supportheader";
import { Box } from "@/components/ui/box";
import { useEffect } from "react";
import { PageSeo } from "@/components/seo/PageSeo";

const SupportPage = () => {
  useEffect(() => {
    scrollTo(0, 0);
  }, []);
  return (
    <Box>
      <PageSeo path="/support" />
      <SupportHeader />
    </Box>
  );
};

export default SupportPage;
