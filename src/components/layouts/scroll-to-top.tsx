"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Scrolls the window to the top when the pathname changes.
 * Skips Back/Forward (`popstate`) so Next can restore the saved position.
 * Ignores query-only updates (filters, search, sort).
 */
export default function ScrollToTop() {
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);
  const skipPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    const markPopState = () => {
      skipPathnameRef.current = window.location.pathname;
    };

    window.addEventListener("popstate", markPopState);
    return () => window.removeEventListener("popstate", markPopState);
  }, []);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;

    previousPathnameRef.current = pathname;

    if (skipPathnameRef.current === pathname) {
      skipPathnameRef.current = null;
      return;
    }

    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
