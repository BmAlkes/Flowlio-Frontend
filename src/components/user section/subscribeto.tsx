import { useState } from "react";
import { Box } from "../ui/box";
import { Flex } from "../ui/flex";
import { Input } from "../ui/input";
import { Stack } from "../ui/stack";
import { useNewsletterSubscription } from "@/hooks/usenewslettersubscription";
import { Link, useNavigate } from "react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "../ui/button";

export const SubscribeTo = () => {
  const [email, setEmail] = useState("");
  const newsletterMutation = useNewsletterSubscription();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      return;
    }

    newsletterMutation.mutate(
      { email: email.trim() },
      {
        onSuccess: () => {
          setEmail(""); // Clear input on success
        },
      }
    );
  };

  const navigate = useNavigate();

  return (
    <Box className="p-14 w-full h-full bg-[url(/home/material.webp)] bg-cover bg-center bg-no-repeat max-sm:p-10">
      <Flex className="px-4 justify-between items-center w-full mx-auto max-w-5xl max-lg:flex-col max-sm:px-0 mb-4">
        <Flex className="max-w-4xl flex-col gap-0 items-start max-sm:items-center leading-2 text-white font-[200] text-4xl max-sm:text-xl max-sm:text-center">
          <h2>
            Run Your Agency
            <span className="block">
              From <span className="font-semibold">One Place</span>
            </span>
          </h2>
        </Flex>

        <Stack className="max-w-4xl max-sm:w-full">
          <Box className="text-white font-[200] text-4xl max-sm:text-center max-lg:mt-4 max-sm:text-xl">
            <span className="font-semibold">Subscribe </span>
            To Our Newsletter
          </Box>
          <form onSubmit={handleSubmit}>
            <Flex className="relative">
              <Input
                size="lg"
                type="email"
                value={email}
                placeholder="Enter your email"
                onChange={(e) => setEmail(e.target.value)}
                disabled={newsletterMutation.isPending}
                className="bg-card border-none outline-none focus:ring-0 focus:outline-none focus-visible:ring-0 focus-visible:outline-none shadow-none rounded-full pe-24 placeholder:text-muted-foreground w-full max-sm:text-sm disabled:opacity-70"
                style={{
                  boxShadow: "none !important",
                  outline: "none !important",
                  border: "none !important",
                }}
              />
              <button
                type="submit"
                disabled={newsletterMutation.isPending || !email.trim()}
                className="absolute end-1 top-1/2 transform -translate-y-1/2 bg-[#1797B9] text-white px-12 py-3 rounded-full text-sm font-medium hover:bg-[#1797B9]/80 transition-colors max-sm:px-8 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {newsletterMutation.isPending ? "Joining..." : "Join"}
              </button>
            </Flex>
            {/* LGPD: consent notice for marketing email */}
            <p className="mt-2 text-xs text-white/80 max-sm:text-center">
              By joining you agree to receive Flowlio news by email. Unsubscribe at any time.{" "}
              <Link to="/privacy-policy" className="underline">
                Privacy Policy
              </Link>
            </p>
          </form>
        </Stack>
      </Flex>

      <Stack className="justify-center items-center mt-12">
        <Box className="text-center text-white font-semibold w-5xl max-md:w-full text-[15px]">
          Flowlio is a comprehensive work management platform that helps
          individuals and teams manage tasks, schedule deadlines, track time,
          and sync events with Google Calendar. Our platform provides
          bidirectional calendar synchronization, allowing you to create, view,
          update, and delete calendar events from within Flowlio, keeping your
          schedule synchronized across platforms. All features are accessible
          without requiring login to view our homepage and learn about our
          services.
        </Box>

        <Box className="w-5xl max-md:w-full mt-4 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
          <Box className="text-sm text-foreground leading-relaxed">
            <strong className="text-foreground">Data Usage Transparency:</strong>{" "}
            Flowlio integrates with Google Calendar to sync your calendar events
            bidirectionally. We request access to your Google Calendar data
            (events, dates, times) solely to provide calendar synchronization
            services. This allows you to create, view, update, and delete
            calendar events from within Flowlio, keeping your schedule
            synchronized across platforms. We do not share your calendar data
            with third parties. For more details, please review our{" "}
            <Link
              to="/privacy-policy"
              className="text-[#1797B9] hover:underline font-medium"
            >
              Privacy Policy
            </Link>
            .
          </Box>
        </Box>

        <Button
          onClick={() => navigate("/pricing")}
          className="p-2 mt-4 h-12 w-36 rounded-3xl bg-[#1797B9] cursor-pointer hover:bg-[#1797B9]/80"
        >
          Get Started
          <ArrowRight />
        </Button>
      </Stack>
    </Box>
  );
};
