"use client";

import * as React from "react";

interface AuthLayoutProps {
  brand: React.ReactNode;
  form: React.ReactNode;
}

/**
 * Shared authentication layout.
 *
 * Desktop: split screen — brand illustration on left (~40%), form panel on
 * right (~60%). Both vertically centered within the viewport.
 * Mobile: single column — form first at top, compact brand illustration below.
 *
 * The form lives in a white surface card with soft shadow and border.
 * The brand side uses a soft mint background that blends naturally into the
 * surrounding section without harsh edges.
 */
export function AuthLayout({ brand, form }: AuthLayoutProps) {
  return (
    <div className="relative flex flex-col lg:flex-row lg:min-h-screen bg-canvas">
      {/* Form column — first in DOM so it appears first on mobile */}
      <main className="z-20 flex flex-col items-center justify-center px-6 py-8 lg:flex-1 lg:py-0 lg:order-2">
        <div className="mx-auto max-w-[28rem] w-full">
          <div className="bg-surface border border-line rounded-xl shadow-[0_24px_48px_-16px_rgba(25,35,29,0.08)] p-8 sm:p-12">
            {form}
          </div>
        </div>
      </main>

      {/* Brand visual column */}
      <aside className="relative z-10 w-full lg:w-[40%] flex flex-col justify-center items-center px-6 py-8 lg:p-20 text-ink bg-emerald-50/20 border-t lg:border-t-0 lg:border-r border-line/60 lg:order-1">
        <div className="flex flex-col items-start lg:items-center gap-8 lg:gap-10 max-w-[26rem] mx-auto">
          {brand}
        </div>
      </aside>
    </div>
  );
}
