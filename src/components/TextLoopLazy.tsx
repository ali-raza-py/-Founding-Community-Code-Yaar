"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type TextLoopType from "@/components/TextLoop";

type TextLoopProps = React.ComponentProps<typeof TextLoopType>;

/**
 * Defers the GSAP-powered TextLoop until its container approaches the viewport.
 * This keeps the animation library out of the critical rendering path while
 * preserving the exact same component and props on the page.
 */
export function TextLoopLazy({
  className,
  ...props
}: TextLoopProps & { className?: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={holder} className={className} style={{ minHeight: "34.25rem" }}>
      {visible ? <DeferredTextLoop {...props} /> : null}
    </div>
  );
}

const DeferredTextLoop = dynamic(() => import("@/components/TextLoop"), {
  ssr: false,
  // Match the component's rendered height so mounting it never shifts the page.
  loading: () => <div className="h-[34.25rem]" aria-hidden="true" />,
});
