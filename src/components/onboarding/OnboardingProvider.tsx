import { useState, useEffect } from "react";
import { useOnboarding } from "@/hooks/useOnboarding";
import { OnboardingWelcomeModal } from "./OnboardingWelcomeModal";
import { OnboardingChecklist } from "./OnboardingChecklist";
import { writeOnboardingMinimized } from "./onboarding-minimized";
import { useUser } from "@/providers/user.provider";
import { useUserProfile } from "@/hooks/useuserprofile";
import { useDataScope } from "@/hooks/useDataScope";

export function OnboardingProvider() {
  const scope = useDataScope();
  return <ScopedOnboardingProvider key={scope} />;
}

function ScopedOnboardingProvider() {
  const { data: userData } = useUser();
  const { data: userProfile } = useUserProfile();
  const { data, isLoading, isFirstVisit, showOnboarding } = useOnboarding();
  const [showModal, setShowModal] = useState(false);

  // Block onboarding while a demo user hasn't changed their password yet
  const passwordChangePending =
    userProfile?.data?.demoOrgInfo?.isDemo === true &&
    userProfile?.data?.demoOrgInfo?.passwordChanged === false;

  // Show welcome modal only on confirmed first visit
  useEffect(() => {
    if (!isLoading && isFirstVisit && !passwordChangePending) setShowModal(true);
  }, [isLoading, isFirstVisit, passwordChangePending]);

  if (isLoading || !data || !showOnboarding || passwordChangePending) return null;

  const orgName = userData?.user?.organization?.name;
  const currencyStep = data.role === "admin" && userData?.user?.role === "user" && !!userData.user.isOrganizationOwner && "configure_currency" in data.steps;

  return (
    <>
      {showModal && (
        <OnboardingWelcomeModal
          organizationName={orgName}
          member={data.role === "member"}
          currencyStep={currencyStep}
          currencyConfigured={!!data.steps.configure_currency?.completedAt}
          steps={Object.entries(data.steps).map(([key, step]) => ({ key, done: !!step?.completedAt }))}
          onStart={() => setShowModal(false)}
          onDismiss={() => {
            // Not now: keep the guide as a small button in the corner instead of hiding it for good.
            writeOnboardingMinimized(true);
            setShowModal(false);
          }}
        />
      )}
      {!showModal && <OnboardingChecklist />}
    </>
  );
}
