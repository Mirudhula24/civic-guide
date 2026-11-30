"use client";

import { useNavigate } from "react-router-dom";
import { Mic, MessageCircle, ArrowRight, GraduationCap, Home, HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";

const languages = ["English", "हिंदी", "मराठी", "বাংলা", "தமிழ்", "తెలుగు"];

const quickActions = [
  {
    title: "Scholarship",
    icon: GraduationCap,
    message: "I want to know about Scholarships",
    color: "from-blue-500/20 to-cyan-500/20",
    iconColor: "text-blue-500",
  },
  {
    title: "Housing",
    icon: Home,
    message: "I need help with Housing schemes",
    color: "from-green-500/20 to-emerald-500/20",
    iconColor: "text-green-500",
  },
  {
    title: "Healthcare",
    icon: HeartPulse,
    message: "I want to find Healthcare benefits",
    color: "from-rose-500/20 to-pink-500/20",
    iconColor: "text-rose-500",
  },
];

export function Hero() {
  const navigate = useNavigate();

  const handleScrollToContent = () => {
    window.scrollTo({
      top: window.innerHeight,
      behavior: "smooth",
    });
  };

  const handleWhatsAppClick = () => {
    window.open("https://wa.me/14155238886?text=Hi%20Civic%20Bridge,%20I%20need%20help", "_blank");
  };

  return (
    <div className="min-h-screen flex flex-col relative pt-20">
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 md:py-12 relative z-10">
        <div className="max-w-4xl mx-auto text-center w-full mt-4 md:mt-0">
          <div className="mb-6 flex justify-center">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-sm text-foreground shadow-lg">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              The Civic Bridge
            </span>
          </div>

          <div className="mb-4">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight tracking-tight">
              Bridging Citizens & Government
            </h1>
          </div>

          <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-xl mx-auto font-medium">
            Your voice, to the government
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <Button
              size="xl"
              onClick={() => navigate("/chat?voice=true")}
              className="w-full sm:w-auto gap-3 bg-primary hover:bg-primary/90 text-white shadow-xl shadow-primary/25 rounded-full px-8 h-14 text-lg"
            >
              <Mic className="h-5 w-5" />
              Speak Now
            </Button>

            <button
              type="button"
              onClick={handleWhatsAppClick}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-3 rounded-full px-8 h-14 text-lg font-medium shadow-lg border border-white/60 bg-white hover:bg-neutral-100 text-neutral-900"
            >
              <MessageCircle className="h-5 w-5 shrink-0 text-green-600" aria-hidden />
              <span style={{ color: "#171717", WebkitTextFillColor: "#171717" }}>
                Continue on WhatsApp
              </span>
            </button>
          </div>

          <div className="mb-14">
            <p className="text-sm text-foreground/70 mb-4 font-medium uppercase tracking-wider">
              Available in your language
            </p>
            <div className="flex flex-wrap justify-center gap-2 md:gap-3">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  className="px-4 py-2 md:px-5 rounded-full bg-white border border-white/80 text-sm font-semibold shadow-sm hover:shadow-md hover:bg-neutral-50"
                >
                  <span style={{ color: "#171717", WebkitTextFillColor: "#171717" }}>{lang}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="w-full">
            <p className="text-sm text-foreground/70 mb-6 font-medium uppercase tracking-wider">
              Quick Actions
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.title}
                    type="button"
                    onClick={() =>
                      navigate(`/chat?prefill=${encodeURIComponent(action.message)}`)
                    }
                    className={`cursor-pointer rounded-3xl p-6 text-left flex flex-col justify-between bg-gradient-to-br ${action.color} border border-white/50 shadow-xl h-full min-h-[140px]`}
                  >
                    <div
                      className={`p-3 rounded-full bg-white/90 w-fit mb-4 shadow-sm ${action.iconColor}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-foreground">{action.title}</h3>
                      <p className="text-sm text-foreground/70 mt-1 flex items-center gap-1">
                        Get help <ArrowRight className="h-3 w-3" />
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="mt-12 md:mt-16 mb-4 flex flex-col items-center gap-2 text-foreground/60 hover:text-foreground/80"
          onClick={handleScrollToContent}
        >
          <span className="text-xs font-medium">Scroll to explore</span>
          <div className="w-5 h-8 rounded-full border-2 border-foreground/30 flex justify-center pt-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-foreground/50" />
          </div>
        </button>
      </main>
    </div>
  );
}
