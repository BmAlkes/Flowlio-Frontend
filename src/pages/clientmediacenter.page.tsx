import React from "react";
import { PageWrapper } from "../components/common/pagewrapper";
import { ClientMediaCenter } from "../components/client management/clientmediacenter";

const ClientMediaCenterPage: React.FC = () => {
  return (
    <PageWrapper>
      <ClientMediaCenter />
    </PageWrapper>
  );
};

export default ClientMediaCenterPage;
