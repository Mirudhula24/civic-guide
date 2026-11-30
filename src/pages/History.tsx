"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { HistoryCard } from "@/components/HistoryCard";
import { AuroraBackground } from "@/components/AuroraBackground";
import { OnboardingModal } from "@/components/OnboardingModal";
import { useAppContext } from "@/context/AppContext";
import { ApiService } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Inbox } from "lucide-react";

type HistoryItem = {
  id: string;
  schemeName: string;
  lastUpdated: string;
  status: "pending" | "approved" | "rejected";
  link: string;
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.46, 0.45, 0.94] as const,
    },
  },
};

function formatLastUpdated(value?: string) {
  if (!value) return "Recently";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function mapStatus(raw?: string): "pending" | "approved" | "rejected" {
  const status = (raw || "pending").toLowerCase();
  if (status === "approved" || status === "rejected") return status;
  return "pending";
}

export default function History() {
  const { userId } = useAppContext();
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const [startY, setStartY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

  useEffect(() => {
    setOnboardingOpen(!userId);
  }, [userId]);

  const fetchHistory = useCallback(async () => {
    if (!userId) {
      setHistoryItems([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await ApiService.getApplications(userId);
      const transformed = data.map((app: any, index: number) => ({
        id: app.applicationId || `fallback-${index}-${app.schemeId || app.schemeName || "unknown"}`,
        schemeName: app.schemeName || "Unknown scheme",
        lastUpdated: formatLastUpdated(app.createdAt || app.date),
        status: mapStatus(app.status),
        link: `/chat?prefill=${encodeURIComponent("Status of " + (app.schemeName || "my application"))}`,
      }));
      setHistoryItems(transformed);
    } catch (err) {
      console.error("Failed to load applications", err);
      setError("Could not load your applications. Pull to refresh or try again.");
      setHistoryItems([]);
    } finally {
      setIsLoading(false);
      setIsPulling(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0) {
      setStartY(e.touches[0].clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startY > 0) {
      const currentY = e.touches[0].clientY;
      if (currentY - startY > 60) {
        setIsPulling(true);
      }
    }
  };

  const handleTouchEnd = () => {
    if (isPulling) {
      fetchHistory();
    }
    setStartY(0);
  };

  return (
    <AuroraBackground>
      <Navbar />

      <OnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
      />

      <main
        className="pt-24 pb-32 md:pb-12 px-4 min-h-screen relative"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {isPulling && (
          <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50">
            <div className="w-8 h-8 rounded-full border-4 border-primary border-b-transparent animate-spin" />
          </div>
        )}
        <div className="container mx-auto max-w-2xl">
          <motion.div
            className="mb-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary to-foreground">
              Assistance History
            </h1>
            <p className="text-lg text-muted-foreground">
              Track your scheme applications and conversations
            </p>
          </motion.div>

          {!userId ? (
            <motion.div
              className="text-center py-16 flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-24 h-24 mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <Inbox className="w-12 h-12 text-primary" />
              </div>
              <p className="text-xl text-muted-foreground mb-6 font-medium max-w-md">
                Save your name and phone to view your personal Assistance History.
              </p>
              <Button className="rounded-full" onClick={() => setOnboardingOpen(true)}>
                Get Started
              </Button>
            </motion.div>
          ) : isLoading ? (
            <div className="flex justify-center py-12" role="status" aria-live="polite">
              <div className="w-8 h-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            </div>
          ) : error ? (
            <motion.div
              className="text-center py-16 flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p className="text-lg text-destructive mb-6" role="alert">
                {error}
              </p>
              <Button variant="outline" className="rounded-full" onClick={fetchHistory}>
                Try again
              </Button>
            </motion.div>
          ) : (
            <>
              <motion.div
                className="space-y-6"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {historyItems.map((item) => (
                  <motion.div key={item.id} variants={itemVariants}>
                    <HistoryCard
                      schemeName={item.schemeName}
                      lastUpdated={item.lastUpdated}
                      status={item.status}
                      link={item.link}
                    />
                  </motion.div>
                ))}
              </motion.div>

              {historyItems.length === 0 && (
                <motion.div
                  className="text-center py-16 flex flex-col items-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <div className="w-24 h-24 mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <Inbox className="w-12 h-12 text-primary" />
                  </div>
                  <p className="text-xl text-muted-foreground mb-4 font-medium">
                    No applications yet — start by asking Civic Bridge for help
                  </p>
                </motion.div>
              )}
            </>
          )}
        </div>
      </main>
    </AuroraBackground>
  );
}
