"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Inbox } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/Navbar";
import { AuroraBackground } from "@/components/AuroraBackground";
import { OnboardingModal } from "@/components/OnboardingModal";
import { ApplyConfirmDialog } from "@/components/ApplyConfirmDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Scheme } from "@/data/schemes";
import { useAppContext } from "@/context/AppContext";
import { ApiService } from "@/services/api";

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

function formatCategoryLabel(category: string) {
  if (!category) return category;
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function matchesSearch(scheme: Scheme, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    scheme.schemeName,
    scheme.description,
    scheme.category,
    ...(scheme.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(q);
}

function hasExistingApplication(apps: any[], schemeId: string) {
  return apps.some((app) => app?.schemeId === schemeId);
}

export default function Schemes() {
  const navigate = useNavigate();
  const { userId } = useAppContext();

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [isLoadingSchemes, setIsLoadingSchemes] = useState(true);
  const [schemesError, setSchemesError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applicationUserId, setApplicationUserId] = useState<string | null>(null);
  const [isCheckingHistory, setIsCheckingHistory] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSucceeded, setHasSucceeded] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [appliedSchemeIds, setAppliedSchemeIds] = useState<Set<string>>(new Set());

  const loadSchemes = useCallback(async () => {
    setIsLoadingSchemes(true);
    setSchemesError(null);
    try {
      const data = await ApiService.getSchemes();
      setSchemes(data);
    } catch (error) {
      console.error("Failed to load schemes:", error);
      setSchemes([]);
      setSchemesError(
        error instanceof Error
          ? error.message
          : "Could not load the scheme catalogue. Please try again."
      );
    } finally {
      setIsLoadingSchemes(false);
    }
  }, []);

  useEffect(() => {
    void loadSchemes();
  }, [loadSchemes]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(schemes.map((scheme) => scheme.category))).sort();
    return unique;
  }, [schemes]);

  const filteredSchemes = useMemo(() => {
    return schemes.filter((scheme) => {
      const categoryOk =
        selectedCategory === "all" || scheme.category === selectedCategory;
      return categoryOk && matchesSearch(scheme, searchQuery);
    });
  }, [schemes, searchQuery, selectedCategory]);

  const openConfirmation = (scheme: Scheme, forUserId: string) => {
    setSelectedScheme(scheme);
    setApplicationUserId(forUserId);
    setSubmitError(null);
    setHasSucceeded(false);
    setIsSubmitting(false);
    setConfirmOpen(true);
  };

  const prepareApplication = async (scheme: Scheme, forUserId: string) => {
    setIsCheckingHistory(true);
    try {
      const apps = await ApiService.getApplications(forUserId);
      if (hasExistingApplication(apps, scheme.schemeId)) {
        setAppliedSchemeIds((prev) => new Set(prev).add(scheme.schemeId));
        toast.message("Already tracked", {
          description: `You already have an Assistance History record for ${scheme.schemeName}.`,
        });
        return;
      }
      openConfirmation(scheme, forUserId);
    } catch (error) {
      console.error("Failed to check existing applications:", error);
      toast.error("Could not verify your application history", {
        description: "Please try again. We did not open confirmation because the check failed.",
      });
    } finally {
      setIsCheckingHistory(false);
    }
  };

  const handleApply = async (scheme: Scheme) => {
    if (isCheckingHistory || isSubmitting) return;

    setSelectedScheme(scheme);
    setSubmitError(null);

    if (appliedSchemeIds.has(scheme.schemeId)) {
      toast.message("Already tracked", {
        description: `You already have an Assistance History record for ${scheme.schemeName}.`,
      });
      return;
    }

    if (!userId) {
      setOnboardingOpen(true);
      return;
    }

    await prepareApplication(scheme, userId);
  };

  const handleOnboardingSuccess = async (identity: { userId: string }) => {
    const scheme = selectedScheme;
    if (!scheme) return;

    setApplicationUserId(identity.userId);
    await prepareApplication(scheme, identity.userId);
  };

  const handleConfirmSubmit = async () => {
    if (!selectedScheme || !applicationUserId || isSubmitting || hasSucceeded) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await ApiService.createApplication({
        userId: applicationUserId,
        schemeId: selectedScheme.schemeId,
        schemeName: selectedScheme.schemeName,
      });

      setHasSucceeded(true);
      setAppliedSchemeIds((prev) => new Set(prev).add(selectedScheme.schemeId));
      toast.success("Application record created", {
        description: `${selectedScheme.schemeName} is now in your Assistance History.`,
      });

      window.setTimeout(() => {
        setConfirmOpen(false);
        navigate("/history");
      }, 700);
    } catch (error) {
      console.error("Application submission failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Could not create the application record. Please try again.";
      setSubmitError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <AuroraBackground>
      <Navbar />

      <OnboardingModal
        open={onboardingOpen}
        onOpenChange={setOnboardingOpen}
        onSuccess={handleOnboardingSuccess}
      />

      <ApplyConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open && isSubmitting) return;
          setConfirmOpen(open);
          if (!open && !hasSucceeded) {
            setSubmitError(null);
          }
        }}
        schemeName={selectedScheme?.schemeName || ""}
        isSubmitting={isSubmitting}
        hasSucceeded={hasSucceeded}
        error={submitError}
        onConfirm={handleConfirmSubmit}
      />

      <main className="pt-24 pb-32 md:pb-12 px-4 min-h-screen relative">
        <div className="container mx-auto max-w-3xl">
          <motion.div
            className="mb-10"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-3xl md:text-4xl font-bold mb-4 tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary to-foreground">
              Government Schemes
            </h1>
            <p className="text-lg text-muted-foreground">
              Browse verified schemes from the Civic Bridge catalogue
            </p>
          </motion.div>

          <motion.div
            className="space-y-4 mb-10"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
          >
            <div className="relative">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, description, category, or keyword…"
                aria-label="Search schemes"
                className="pl-11 h-12 rounded-2xl bg-card/60 border-border/50 backdrop-blur-md"
              />
            </div>

            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Filter by category"
            >
              <Button
                type="button"
                size="sm"
                variant={selectedCategory === "all" ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setSelectedCategory("all")}
                aria-pressed={selectedCategory === "all"}
              >
                All
              </Button>
              {categories.map((category) => (
                <Button
                  key={category}
                  type="button"
                  size="sm"
                  variant={selectedCategory === category ? "default" : "outline"}
                  className="rounded-full"
                  onClick={() => setSelectedCategory(category)}
                  aria-pressed={selectedCategory === category}
                >
                  {formatCategoryLabel(category)}
                </Button>
              ))}
            </div>
          </motion.div>

          {isLoadingSchemes ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <div className="w-8 h-8 rounded-full border-4 border-primary border-b-transparent animate-spin" />
              <p className="text-sm text-muted-foreground">Loading schemes…</p>
            </div>
          ) : schemesError ? (
            <div className="text-center py-16 flex flex-col items-center">
              <div className="w-24 h-24 mb-6 rounded-full bg-destructive/10 flex items-center justify-center">
                <Inbox className="w-12 h-12 text-destructive" />
              </div>
              <p className="text-xl text-foreground mb-2 font-medium">
                Could not load schemes
              </p>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                {schemesError}
              </p>
              <Button
                type="button"
                className="rounded-full"
                onClick={() => void loadSchemes()}
              >
                Retry
              </Button>
            </div>
          ) : schemes.length === 0 ? (
            <motion.div
              className="text-center py-16 flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-24 h-24 mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <Inbox className="w-12 h-12 text-primary" />
              </div>
              <p className="text-xl text-foreground mb-2 font-medium">
                No schemes available yet
              </p>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                The scheme catalogue is being prepared. You can still use Chat for
                scheme guidance, and your Assistance History remains available.
              </p>
              <Button
                type="button"
                className="rounded-full"
                onClick={() => navigate("/chat")}
              >
                Ask Civic Bridge
              </Button>
            </motion.div>
          ) : filteredSchemes.length === 0 ? (
            <motion.div
              className="text-center py-16 flex flex-col items-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-24 h-24 mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                <Inbox className="w-12 h-12 text-primary" />
              </div>
              <p className="text-xl text-muted-foreground mb-2 font-medium">
                No schemes match your filters
              </p>
              <p className="text-sm text-muted-foreground mb-6 max-w-md">
                Try a different search term or choose another category.
              </p>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
              >
                Clear filters
              </Button>
            </motion.div>
          ) : (
            <motion.div
              className="space-y-6"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredSchemes.map((scheme) => {
                const alreadyApplied = appliedSchemeIds.has(scheme.schemeId);
                return (
                  <motion.article
                    key={scheme.schemeId}
                    variants={itemVariants}
                    className="p-6 rounded-3xl bg-card/40 backdrop-blur-md border border-border/50 shadow-sm hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <h2 className="text-xl font-bold tracking-tight text-foreground">
                          {scheme.schemeName}
                        </h2>
                        <Badge
                          className={cn(
                            "rounded-full font-semibold border-0 px-3 py-1 capitalize",
                            "bg-primary/10 text-primary"
                          )}
                        >
                          {scheme.category}
                        </Badge>
                      </div>

                      <p className="text-muted-foreground leading-relaxed">
                        {scheme.description}
                      </p>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl bg-background/40 border border-border/40 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                            Eligibility
                          </p>
                          <p className="text-sm text-foreground leading-relaxed">
                            {scheme.eligibility}
                          </p>
                        </div>
                        <div className="rounded-2xl bg-background/40 border border-border/40 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                            Benefits
                          </p>
                          <p className="text-sm text-foreground leading-relaxed">
                            {scheme.benefits}
                          </p>
                        </div>
                      </div>

                      <div className="pt-1">
                        <Button
                          type="button"
                          className="rounded-full"
                          disabled={isCheckingHistory || isSubmitting || alreadyApplied || onboardingOpen}
                          onClick={() => handleApply(scheme)}
                        >
                          {alreadyApplied
                            ? "Already tracked"
                            : isCheckingHistory && selectedScheme?.schemeId === scheme.schemeId
                              ? "Checking…"
                              : "Apply"}
                        </Button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </div>
      </main>
    </AuroraBackground>
  );
}
