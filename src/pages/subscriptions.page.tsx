import { Box } from "@/components/ui/box";
import { Button } from "@/components/ui/button";
import { Center } from "@/components/ui/center";
import { Flex } from "@/components/ui/flex";
import { Stack } from "@/components/ui/stack";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { ComponentWrapper } from "@/components/common/componentwrapper";
import {
  useSubscriptionStatus,
  useCancelSubscription,
} from "@/hooks/usesubscription";
import { useAvailablePlans } from "@/hooks/useavailableplans";
import {
  useCreateUpgradeOrder,
  useCaptureUpgradeOrder,
} from "@/hooks/usePlanUpgrade";
import { PlanFeaturesModal } from "@/components/subscriptions/PlanFeaturesModal";
import { Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  UserX,
  Calendar,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { DetailsPageSkeleton, CardSkeleton, ErrorState } from "@/components/skeletons";
import { TokenTopupSection } from "@/components/user section/TokenTopupSection";

const SubscriptionsPage = () => {
  const navigate = useNavigate();
  const [processingPlanId, setProcessingPlanId] = useState<string | null>(null);
  const [selectedPlanForFeatures, setSelectedPlanForFeatures] = useState<{
    name: string;
    price: string | number;
    description?: string;
    features?: any[];
  } | null>(null);

  const {
    data: subscriptionData,
    isLoading: subscriptionLoading,
    isFetching: subscriptionFetching,
    error: subscriptionError,
    refetch: refetchSubscription,
  } = useSubscriptionStatus();
 
  const cancelSubscriptionMutation = useCancelSubscription();
  const createUpgradeOrderMutation = useCreateUpgradeOrder();
  const captureUpgradeOrderMutation = useCaptureUpgradeOrder();
 
  const {
    data: plansData,
    isLoading: plansLoading,
    isFetching: plansFetching,
    error: plansError,
  } = useAvailablePlans();
 
  const loading = subscriptionLoading || plansLoading || subscriptionFetching || plansFetching;

  // const updatePlanMutation = useUpdateSubscriptionPlan();

  const subscriptionStatus = subscriptionData?.data;
  const availablePlans = plansData?.data || [];

  useEffect(() => {
    if (subscriptionError) {
      toast.error("Failed to load subscription status");
    }
    if (plansError) {
      toast.error("Failed to load available plans");
    }
  }, [subscriptionError, plansError]);

  // Debug: Log subscription status
  useEffect(() => {
    if (subscriptionStatus) {
      console.log("📊 Subscription Status:", {
        hasSubscription: subscriptionStatus.hasSubscription,
        status: subscriptionStatus.status,
        isTrial: subscriptionStatus.isTrial,
        trialDaysRemaining: subscriptionStatus.trialDaysRemaining,
        subscription: subscriptionStatus.subscription,
        plan: subscriptionStatus.plan,
      });
    }
  }, [subscriptionStatus]);

  if (loading && (!subscriptionData || !plansData)) {
    return (
      <ComponentWrapper className="bg-background p-4 sm:p-6">
        <DetailsPageSkeleton withSidebar={false} withTabs={false} />
        <Stack className="mt-10 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </Stack>
      </ComponentWrapper>
    );
  }

  if (subscriptionError || plansError) {
    return (
      <ComponentWrapper className="bg-background p-4 sm:p-6">
        <ErrorState
          title="Subscription Load Failed"
          message="We couldn't retrieve your subscription details. This might be a temporary connection issue."
          onRetry={() => {
            refetchSubscription();
          }}
        />
      </ComponentWrapper>
    );
  }

  // Helper function to calculate trial days remaining
  const getTrialDaysRemaining = (endDate: string | Date | null | undefined) => {
    if (!endDate) return 0;
    try {
      const now = new Date();
      const end = typeof endDate === "string" ? new Date(endDate) : endDate;
      if (isNaN(end.getTime())) return 0;
      const diffTime = end.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return Math.max(0, diffDays);
    } catch (error) {
      console.error("Error calculating trial days:", error, endDate);
      return 0;
    }
  };

  // Helper function to format date
  const formatDate = (dateString: string | Date | null | undefined) => {
    if (!dateString) return "N/A";
    try {
      const date =
        typeof dateString === "string" ? new Date(dateString) : dateString;
      if (isNaN(date.getTime())) return "Invalid Date";
      return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch (error) {
      console.error("Error formatting date:", error, dateString);
      return "Invalid Date";
    }
  };

  // Handle plan selection
  // const handlePlanUpdate = async (planId: string) => {
  //   try {
  //     await updatePlanMutation.mutateAsync({ planId });
  //   } catch (error) {
  //     console.error("Failed to update plan:", error);
  //   }
  // };

  // Handle refresh
  const handleRefresh = () => {
    refetchSubscription();
  };

  // Handle cancellation
  const handleCancelSubscription = async () => {
    if (
      !window.confirm(
        "Are you sure you want to cancel your subscription? This action is non-refundable. Your subscription will remain active until the end of the current billing period."
      )
    ) {
      return;
    }

    try {
      await cancelSubscriptionMutation.mutateAsync();
      toast.success(
        "Subscription cancelled successfully. It will remain active until the end of the current billing period."
      );
      refetchSubscription();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to cancel subscription. Please try again."
      );
    }
  };

  // Handle plan upgrade
  const handlePlanUpgrade = async (newPlanId: string) => {
    setProcessingPlanId(newPlanId);
    try {
      // DEMO MODE COMMENTED OUT FOR PRODUCTION - Only real payments allowed
      // const isDemoMode =
      //   import.meta.env.VITE_ENABLE_DEMO_MODE === "true" || true;

      // Create upgrade order
      const orderResponse = await createUpgradeOrderMutation.mutateAsync({
        newPlanId,
        // demoMode: isDemoMode, // COMMENTED OUT FOR PRODUCTION
      });

      const orderData = orderResponse.data;

      // If amount is 0 (free upgrade/downgrade), capture immediately
      if (orderData?.amount === 0 || !orderData?.orderId) {
        toast.success("Plan updated successfully (no payment required)");
        setProcessingPlanId(null);
        refetchSubscription();
        return;
      }

      // Check if it's a demo order
      if (
        orderData.orderId &&
        (orderData.orderId.startsWith("demo_") ||
          orderData.orderId.startsWith("demo_upgrade_"))
      ) {
        // Demo order - capture immediately
        await handleCaptureUpgrade(orderData.orderId, newPlanId);
      } else {
        // Real PayPal order - show message and redirect
        toast.info("Redirecting to PayPal for payment...");
        // Open PayPal checkout in new window
        const paypalUrl =
          import.meta.env.VITE_PAYPAL_MODE === "live"
            ? `https://www.paypal.com/checkoutnow?token=${orderData.orderId}`
            : `https://www.sandbox.paypal.com/checkoutnow?token=${orderData.orderId}`;
        const paypalWindow = window.open(
          paypalUrl,
          "PayPal",
          "width=600,height=700"
        );

        // Poll for window close or listen for message
        const checkInterval = setInterval(() => {
          if (paypalWindow?.closed) {
            clearInterval(checkInterval);
            // Ask user if payment was completed
            if (
              window.confirm(
                "Have you completed the PayPal payment? Click OK to verify your upgrade."
              )
            ) {
              handleCaptureUpgrade(orderData?.orderId || "", newPlanId);
            } else {
              setProcessingPlanId(null);
            }
          }
        }, 1000);
      }
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to create upgrade order"
      );
      setProcessingPlanId(null);
    }
  };

  // Handle upgrade order capture
  const handleCaptureUpgrade = async (orderId: string, newPlanId: string) => {
    try {
      await captureUpgradeOrderMutation.mutateAsync({
        orderId,
        newPlanId:
          orderId.startsWith("demo_") || orderId.startsWith("demo_upgrade_")
            ? newPlanId
            : undefined,
      });
      setProcessingPlanId(null);
      toast.success("Plan upgraded successfully!");

      // Refresh subscription data
      refetchSubscription();

      // Reload page after a short delay to refresh session with updated organizationId
      // This ensures the session is updated with the new organization data
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to complete upgrade"
      );
      setProcessingPlanId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return (
          <Badge className="bg-green-600 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Active
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Expired
          </Badge>
        );
      case "no_subscription":
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            No Subscription
          </Badge>
        );
      case "not_authenticated":
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <UserX className="h-3 w-3" />
            Not Logged In
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {status}
          </Badge>
        );
    }
  };

  return (
    <ComponentWrapper className="bg-background p-4 sm:p-6">
      <Center className="flex-col max-md:pb-10">
        <Stack className="text-center justify-center items-center px-4 max-sm:mt-5">
          <Flex className="text-center text-foreground font-[100] max-w-2xl max-sm:w-full text-4xl max-sm:text-3xl">
            My
            <Box className="text-[#F98618] font-semibold"> Subscriptions</Box>
          </Flex>

          <Box className="w-lg max-sm:w-full font-[200] text-muted-foreground text-[15px]">
            Manage your active subscriptions and billing information.
          </Box>
        </Stack>

        {/* Current Subscription Status */}
        {subscriptionStatus && (
          <Box className="mt-8 p-6 bg-card rounded-lg border border-border max-w-2xl w-full">
            <Flex className="justify-between items-center mb-4">
              <Box className="text-xl font-semibold text-foreground">Current Status</Box>
              <Button
                onClick={handleRefresh}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
                disabled={subscriptionLoading}
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    subscriptionLoading ? "animate-spin" : ""
                  }`}
                />
                Refresh
              </Button>
            </Flex>

            <Flex className="justify-between items-center mb-4">
              <Box>
                <Box className="text-sm text-muted-foreground">Subscription Status</Box>
                <Box className="font-semibold">
                  {subscriptionStatus.message}
                </Box>
              </Box>
              {getStatusBadge(subscriptionStatus.status)}
            </Flex>

            {(subscriptionStatus.subscription || subscriptionStatus.plan) && (
              <Box className="space-y-3">
                <Flex className="justify-between">
                  <Box className="text-sm text-muted-foreground flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Plan:
                  </Box>
                  <Box className="font-semibold">
                    {subscriptionStatus.plan?.name ||
                      subscriptionStatus.plan?.customPlanName ||
                      "Unknown Plan"}
                  </Box>
                </Flex>
                {subscriptionStatus.subscription && (
                  <>
                    <Flex className="justify-between">
                      <Box className="text-sm text-muted-foreground">Status:</Box>
                      <Box className="font-semibold capitalize">
                        {subscriptionStatus.subscription.status ||
                          subscriptionStatus.status}
                      </Box>
                    </Flex>
                    {subscriptionStatus.subscription.currentPeriodEnd && (
                      <>
                        <Flex className="justify-between">
                          <Box className="text-sm text-muted-foreground flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            {subscriptionStatus.isTrial ||
                            subscriptionStatus.subscription?.isTrial
                              ? "Trial Ends:"
                              : "Period Ends:"}
                          </Box>
                          <Box className="font-semibold">
                            {(subscriptionStatus.isTrial ||
                              subscriptionStatus.subscription?.isTrial) &&
                            subscriptionStatus.subscription?.trialEnd
                              ? formatDate(
                                  subscriptionStatus.subscription.trialEnd
                                )
                              : formatDate(
                                  subscriptionStatus.subscription
                                    .currentPeriodEnd
                                )}
                          </Box>
                        </Flex>
                        {(subscriptionStatus.isTrial ||
                          subscriptionStatus.subscription?.isTrial) && (
                          <Box className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <Flex className="items-center justify-between">
                              <Box>
                                <Box className="text-blue-800 font-medium mb-1">
                                  🎉 Free Trial Active
                                </Box>
                                <Box className="text-blue-700 text-sm">
                                  {(() => {
                                    // Use trialDaysRemaining from backend if available
                                    const daysRemaining =
                                      subscriptionStatus.trialDaysRemaining ??
                                      subscriptionStatus.subscription
                                        ?.trialDaysRemaining ??
                                      (subscriptionStatus.subscription?.trialEnd
                                        ? getTrialDaysRemaining(
                                            subscriptionStatus.subscription
                                              .trialEnd
                                          )
                                        : subscriptionStatus.subscription
                                            ?.currentPeriodEnd
                                        ? getTrialDaysRemaining(
                                            subscriptionStatus.subscription
                                              .currentPeriodEnd
                                          )
                                        : 0);
                                    return daysRemaining;
                                  })()}{" "}
                                  {(() => {
                                    const daysRemaining =
                                      subscriptionStatus.trialDaysRemaining ??
                                      subscriptionStatus.subscription
                                        ?.trialDaysRemaining ??
                                      (subscriptionStatus.subscription?.trialEnd
                                        ? getTrialDaysRemaining(
                                            subscriptionStatus.subscription
                                              .trialEnd
                                          )
                                        : subscriptionStatus.subscription
                                            ?.currentPeriodEnd
                                        ? getTrialDaysRemaining(
                                            subscriptionStatus.subscription
                                              .currentPeriodEnd
                                          )
                                        : 0);
                                    return daysRemaining === 1 ? "day" : "days";
                                  })()}{" "}
                                  remaining
                                </Box>
                              </Box>
                              <Box className="text-blue-600 font-bold text-2xl">
                                {(() => {
                                  const daysRemaining =
                                    subscriptionStatus.trialDaysRemaining ??
                                    subscriptionStatus.subscription
                                      ?.trialDaysRemaining ??
                                    (subscriptionStatus.subscription?.trialEnd
                                      ? getTrialDaysRemaining(
                                          subscriptionStatus.subscription
                                            .trialEnd
                                        )
                                      : subscriptionStatus.subscription
                                          ?.currentPeriodEnd
                                      ? getTrialDaysRemaining(
                                          subscriptionStatus.subscription
                                            .currentPeriodEnd
                                        )
                                      : 0);
                                  return daysRemaining;
                                })()}
                              </Box>
                            </Flex>
                          </Box>
                        )}
                        {subscriptionStatus.subscription?.cancelAtPeriodEnd && (
                          <Box className="p-3 bg-orange-50 border border-orange-200 rounded-lg">
                            <Box className="text-orange-800 font-medium mb-1">
                              ⚠️ Subscription Cancelled
                            </Box>
                            <Box className="text-orange-700 text-sm">
                              Your subscription is scheduled to cancel on{" "}
                              {formatDate(
                                subscriptionStatus.subscription
                                  ?.currentPeriodEnd
                              )}
                              . You will continue to have access until then.
                            </Box>
                          </Box>
                        )}
                        {subscriptionStatus.status === "active" &&
                          !subscriptionStatus.subscription?.cancelAtPeriodEnd &&
                          !subscriptionStatus.isTrial &&
                          !subscriptionStatus.subscription?.isTrial && (
                            <Box className="mt-4">
                              <Button
                                onClick={handleCancelSubscription}
                                variant="destructive"
                                disabled={cancelSubscriptionMutation.isPending}
                                className="w-full"
                              >
                                {cancelSubscriptionMutation.isPending
                                  ? "Cancelling..."
                                  : "Cancel Subscription"}
                              </Button>
                              <Box className="text-xs text-muted-foreground mt-2 text-center">
                                Note: Cancellation is non-refundable. Your
                                subscription will remain active until the end of
                                the current billing period.
                              </Box>
                            </Box>
                          )}
                      </>
                    )}
                  </>
                )}
              </Box>
            )}
          </Box>
        )}

        {subscriptionStatus?.requiresSubscription && (
          <Box className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <Box className="text-yellow-800 font-medium mb-2">
              Subscription Required
            </Box>
            <Box className="text-yellow-700 text-sm mb-3">
              You need an active subscription to access all features.
            </Box>
            <Button
              onClick={() => navigate("/pricing")}
              className="bg-[#1797B9] text-white rounded-full hover:bg-[#1797B9]/80"
            >
              Browse Plans
            </Button>
          </Box>
        )}

        {/* Available Plans */}
        {availablePlans.length > 0 && subscriptionStatus?.hasSubscription && (
          <Box className="mt-8 max-w-5xl w-full">
            <Box className="text-2xl font-semibold mb-2 text-center text-foreground">
              Upgrade Your Subscription
            </Box>
            <Box className="text-sm text-muted-foreground text-center mb-6">
              Choose a plan that best fits your business needs. Upgrades are
              prorated based on your remaining billing period.
            </Box>
            <Stack className="gap-4">
              {availablePlans.map((plan) => {
                const isCurrentPlan = subscriptionStatus.plan?.id === plan.id;
                const isUpgrade =
                  subscriptionStatus.plan?.id &&
                  parseFloat(plan.price.toString()) >
                    parseFloat(
                      subscriptionStatus.plan?.price?.toString() || "0"
                    );

                return (
                  <Box
                    key={plan.id}
                    className={`bg-card rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 p-6 cursor-default ${
                      isCurrentPlan
                        ? "border-2 border-[#1797B9] ring-2 ring-[#1797B9]/20"
                        : "border border-border"
                    }`}
                  >
                    <Flex className="justify-between items-start mb-4">
                      <Box>
                        <Box className="text-xl font-semibold mb-1">
                          {plan.name}
                          {isCurrentPlan && (
                            <Badge className="ms-2 bg-[#1797B9]">
                              Current Plan
                            </Badge>
                          )}
                        </Box>
                        <Box className="text-sm text-muted-foreground">
                          {plan.description}
                        </Box>
                      </Box>
                      <Box className="text-end">
                        <Box className="text-2xl font-bold">${plan.price}</Box>
                        <Box className="text-sm text-muted-foreground">
                          per {plan.billingCycle || "month"}
                        </Box>
                      </Box>
                    </Flex>

                    <Flex className="gap-2 mb-4">
                      <Button
                        onClick={() =>
                          setSelectedPlanForFeatures({
                            name: plan.name,
                            price: plan.price,
                            description: plan.description,
                            features: plan.features,
                          })
                        }
                        variant="outline"
                        className="flex-1 border-[#1797B9] text-[#1797B9] hover:bg-[#1797B9] hover:text-white transition-all duration-200 cursor-pointer rounded-full"
                      >
                        <Info className="h-4 w-4 me-2" />
                        View Features
                      </Button>
                      <Button
                        onClick={() => handlePlanUpgrade(plan.id)}
                        className="flex-1 bg-[#1797B9] text-white rounded-full hover:bg-[#1797B9]/80 transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isCurrentPlan || processingPlanId !== null}
                      >
                        {isCurrentPlan
                          ? "Current Plan"
                          : processingPlanId === plan.id
                          ? "Processing..."
                          : isUpgrade
                          ? "Upgrade Plan"
                          : "Change Plan"}
                      </Button>
                    </Flex>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        )}

        {/* Available Plans - Commented out old code */}
        {/* {availablePlans.length > 0 && (
          <Box className="mt-8 max-w-4xl w-full">
            <Box className="text-xl font-semibold mb-4 text-center">
              Available Plans
            </Box>
            <Stack className="gap-4">
              {availablePlans.map((plan) => (
                <Box key={plan.id} className="bg-card rounded-lg shadow border border-border p-6">
                  <Flex className="justify-between items-start mb-4">
                    <Box>
                      <Box className="text-xl font-semibold mb-1">
                        {plan.name}
                      </Box>
                      <Box className="text-sm text-muted-foreground">
                        {plan.description}
                      </Box>
                    </Box>
                    <Box className="text-end">
                      <Box className="text-2xl font-bold">${plan.price}</Box>
                      <Box className="text-sm text-muted-foreground">
                        per {plan.interval}
                      </Box>
                    </Box>
                  </Flex>

                  {plan.features && plan.features.length > 0 && (
                    <Box className="mb-4">
                      <Box className="text-sm font-medium mb-2">Features:</Box>
                      <ul className="space-y-1">
                        {plan.features.map((feature, index) => (
                          <li
                            key={index}
                            className="text-sm text-muted-foreground flex items-center gap-2"
                          >
                            <CheckCircle className="h-3 w-3 text-green-600" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </Box>
                  )}

                  <Flex className="gap-2">
                    <Button
                      onClick={() => handlePlanUpdate(plan.id)}
                      className="flex-1 bg-[#1797B9] text-white rounded-full hover:bg-[#1797B9]/80"
                      disabled={updatePlanMutation.isPending}
                    >
                      {updatePlanMutation.isPending
                        ? "Updating..."
                        : "Choose Plan"}
                    </Button>
                    <Button
                      onClick={() => navigate(`/checkout?plan=${plan.id}`)}
                      variant="outline"
                      className="flex-1 rounded-full"
                    >
                      Checkout
                    </Button>
                  </Flex>
                </Box>
              ))}
            </Stack>
          </Box>
        )} */}

        {availablePlans.length === 0 &&
          !subscriptionStatus?.hasSubscription && (
            <Box className="mt-8 p-8 bg-card border border-border rounded-lg shadow text-center">
              <Box className="text-xl font-semibold mb-2 text-foreground">
                No Plans Available
              </Box>
              <Box className="text-muted-foreground mb-4">
                There are currently no subscription plans available.
              </Box>
              <Button
                onClick={() => navigate("/dashboard")}
                className="bg-[#1797B9] text-white rounded-full hover:bg-[#1797B9]/80"
              >
                Back to Dashboard
              </Button>
            </Box>
          )}
        {/* AI Token Top-up */}
        <Box className="mt-8 max-w-4xl w-full">
          <TokenTopupSection />
        </Box>
      </Center>

      {/* Plan Features Modal */}
      {selectedPlanForFeatures && (
        <PlanFeaturesModal
          isOpen={!!selectedPlanForFeatures}
          onClose={() => setSelectedPlanForFeatures(null)}
          planName={selectedPlanForFeatures.name}
          planPrice={selectedPlanForFeatures.price}
          planDescription={selectedPlanForFeatures.description}
          features={selectedPlanForFeatures.features}
        />
      )}
    </ComponentWrapper>
  );
};

export default SubscriptionsPage;
