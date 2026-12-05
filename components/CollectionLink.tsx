"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Scrolls the window to `target` with an eased glide; stops if the visitor takes over. */
function glideTo(target: HTMLElement) {
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const maxTop = document.documentElement.scrollHeight - window.innerHeight;
  const to = Math.min(Math.max(target.getBoundingClientRect().top + window.scrollY - margin, 0), maxTop);
  const from = window.scrollY;
  const distance = to - from;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(distance) < 2) {
    window.scrollTo({ top: to, behavior: "auto" });
    return;
  }

  // Longer for longer trips, but never abrupt and never sluggish.
  const duration = Math.min(1600, Math.max(900, Math.abs(distance) * 0.9));
  const html = document.documentElement;
  const previous = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto"; // our frames must not be smoothed a second time

  let frame = 0;
  const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
  const stop = () => {
    cancelAnimationFrame(frame);
    html.style.scrollBehavior = previous;
    events.forEach((n) => window.removeEventListener(n, stop));
  };
  events.forEach((n) => window.addEventListener(n, stop, { passive: true }));

  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    window.scrollTo(0, from + distance * easeInOutCubic(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  frame = requestAnimationFrame(step);
}

/**
 * A link to the collection section of the home page.
 *
 * Elsewhere it is an ordinary link to `/#collection`. On the home page itself
 * Next.js would jump to the section instantly, so there we glide to it
 * ourselves (and not at all under prefers-reduced-motion).
 */
export default function CollectionLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const pathname = usePathname();
  return (
    <Link
      {...props}
      href="/#collection"
      onClick={(e) => {
        props.onClick?.(e);
        if (e.defaultPrevented || pathname !== "/") return;
        const target = document.getElementById("collection");
        if (!target) return;
        e.preventDefault();
        glideTo(target);
        window.history.replaceState(null, "", "/#collection");
      }}
    />
  );
}
