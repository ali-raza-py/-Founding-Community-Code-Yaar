"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AuthLogo } from "./auth-logo";

/**
 * Simplified authentication header.
 *
 * Replaces the full public SiteHeader on auth routes so the authentication
 * experience is never compressed or overlapped by the marketing navigation.
 *
 * - Code Yaar logo linking back to the community website.
 * - A "Back to community" text link.
 * - A contextual link to the opposite authentication page.
 *
 * Height targets 64–76px on every breakpoint; mobile uses the same header.
 */
interface AuthHeaderProps {
  /** Link shown when this page is NOT the linked page (sign-in <-> sign-up). */
  opposite?: { href: string; label: string };
}

export function AuthHeader({ opposite }: AuthHeaderProps = {}) {
  return (
    <header
      className={cn(
        "relative z-20 isolate border-b border-line bg-surface/90 backdrop-blur-sm min-h-[4.5rem] flex items-center justify-between",
        "px-6 sm:px-8 lg:px-10",
      )}
    >
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-2 text-ink hover:text-emerald transition-colors"
          title="Code Yaar community"
        >
          <AuthLogo className="shrink-0" />
        </Link>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <Link
          href="/"
          className="type-small font-medium text-ink-secondary hover:text-emerald transition-colors"
        >
          Back to community
        </Link>
        {opposite && (
          <Link
            href={opposite.href}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "whitespace-nowrap text-ink hover:bg-emerald hover:text-white",
            )}
          >
            {opposite.label} <ArrowRight className="size-4 ml-1" />
          </Link>
        )}
      </div>
    </header>
  );
}
