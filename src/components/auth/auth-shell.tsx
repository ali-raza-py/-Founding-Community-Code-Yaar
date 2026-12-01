"use client";

import * as React from "react";

interface AuthShellProps {
  brand: React.ReactNode;
  form: React.ReactNode;
}

/**
 * Shared authentication shell.
 *
 * Desktop: split screen — brand experience on the left (~42%), form on the
 * right, horizontally centered.
 * Mobile: compact brand header followed by the centered form.
 *
 * One layout is used at every width so the form exists only once in the DOM:
 * duplicating it (one copy hidden with CSS) created duplicate input ids and
 * confused autofill and screen readers.
 */
export function AuthShell({ brand, form }: AuthShellProps) {
  return (
    <div className="relative isolate min-h-screen flex flex-col lg:flex-row bg-surface">
      <aside className="relative z-10 w-full lg:w-[40%] flex flex-col justify-center px-6 py-5 lg:p-20 text-ink bg-emerald-50/40">
        {brand}
      </aside>

      <main className="flex-1 z-20 flex items-center justify-center px-6 pb-10 lg:p-24">
        <div className="mx-auto max-w-[28rem] w-full">{form}</div>
      </main>
    </div>
  );
}
