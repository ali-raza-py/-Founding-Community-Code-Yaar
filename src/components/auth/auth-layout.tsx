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
 * Desktop (1024px+): CSS grid two-column composition — brand visual on the
 * left (~47%), authentication form on the right (~53%), both vertically
 * centered within the viewport below the auth header.
 * Mobile (<1024px): single column — form first at the top, brand illustration
 * below it.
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

      <div
        className={cn(
          "relative isolate w-full flex-1 min-h-0 grid grid-cols-1 items-center h-full",
          "lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]",
        )}
      >
        {/* Form column — right column on desktop, first on mobile */}
        <main
          className={cn(
            "z-20 flex flex-col items-center justify-center px-6 lg:px-10 lg:py-0 h-full min-w-0",
            "lg:col-start-2",
          )}
        >
          <div className="mx-auto max-w-[460px] w-full">
            {form}
          </div>
        </main>

        {/* Brand visual column — left column on desktop */}
        <aside
          className={cn(
            "z-10 flex flex-col items-start lg:items-center justify-center gap-6 lg:gap-10 h-full min-w-0",
            "px-6 lg:px-10 lg:py-0 text-ink",
            "lg:col-start-1 max-w-[34rem] mx-auto",
          )}
        >
          {brand}
        </aside>
      </div>
    </div>
  );
}
