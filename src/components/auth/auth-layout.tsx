"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import { AuthHeader } from "./auth-header";
import { cn } from "@/lib/utils";

interface AuthLayoutProps {
  brand: React.ReactNode;
  form: React.ReactNode;
}

/**
 * Shared authentication layout.
 *
 * Full viewport, no public website navbar and no footer compressing the
 * authentication content.
 *
 * Desktop: balanced two-column composition — brand visual on the left
 * (~45–50%), authentication form on the right (~50–55%), both vertically
 * centered within the viewport below a simplified auth header.
 * Mobile: single column — form first at the top, brand illustration below it,
 * simplified header at the top.
 *
 * A single layout is used at every width: the form exists once in the DOM, so
 * there are no duplicate input ids and no autofill/screen-reader confusion.
 */
export function AuthLayout({ brand, form }: AuthLayoutProps) {
  const pathname = usePathname();

  const isSignUp = pathname.includes("/sign-up");

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <AuthHeader
        opposite={{
          href: isSignUp ? "/auth/sign-in" : "/auth/sign-up",
          label: isSignUp ? "Sign in" : "Create an account",
        }}
      />

      <div className="flex-1 relative isolate">
        {/* Form column — first in DOM so it appears first on mobile */}
        <main
          className={cn(
            "z-20 flex flex-col items-center justify-center px-6 py-6 lg:py-0 lg:order-2 lg:w-[52%]",
          )}
        >
          <div className="mx-auto max-w-[460px] w-full">
            {form}
          </div>
        </main>

        {/* Brand visual column */}
        <aside
          className={cn(
            "relative z-10 w-full flex flex-col lg:flex-1 lg:order-1 lg:w-[48%]",
            "px-6 py-6 lg:px-10 lg:py-16 text-ink",
          )}
        >
          <div className="flex flex-col items-start lg:items-center gap-6 lg:gap-10 max-w-[34rem] mx-auto">
            {brand}
          </div>
        </aside>
      </div>
    </div>
  );
}
