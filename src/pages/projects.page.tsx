import { ProjectHeader } from "@/components/projects/projectHeader";
import { ProjectRiskAlertsPanel } from "@/components/projects/ProjectRiskAlertsPanel";
import { Box } from "@/components/ui/box";

const ProjectsPage = () => {
  return (
    <Box>
      <ProjectRiskAlertsPanel />
      <ProjectHeader />
    </Box>
  );
};

export default ProjectsPage;
