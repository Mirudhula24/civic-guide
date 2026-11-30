"use client";

import { cn } from "@/lib/utils";
import React, { ReactNode } from "react";

interface AuroraBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  children: ReactNode;
  /** Kept for API compatibility; gradients are always static now. */
  showRadialGradient?: boolean;
}

/**
 * Static page shell — no mouse-driven layers, CSS filters, blend modes,
 * or animated aurora. Content must remain visible on every paint.
 */
export const AuroraBackground = ({
  className,
  children,
  showRadialGradient = true,
  ...props
}: AuroraBackgroundProps) => {
  return (
    <div
      className={cn(
        "relative flex flex-col min-h-screen text-foreground overflow-x-hidden",
        "bg-[hsl(220,20%,5%)]",
        className
      )}
      {...props}
    >
      {showRadialGradient && (
        <div
          className="pointer-events-none absolute inset-0 z-0"
          aria-hidden
          style={{
            backgroundImage: `
              radial-gradient(ellipse 70% 45% at 15% 10%, hsla(207, 70%, 40%, 0.18), transparent 55%),
              radial-gradient(ellipse 55% 40% at 85% 20%, hsla(30, 90%, 50%, 0.10), transparent 50%),
              radial-gradient(ellipse 60% 50% at 50% 100%, hsla(174, 40%, 35%, 0.12), transparent 55%)
            `,
          }}
        />
      )}

      <div className="relative z-10 flex flex-col min-h-screen">{children}</div>
    </div>
  );
};
