import { INTRO } from "./motion";

/* When must the intro be over? A CSS animation lifts the overlay a fixed time after the
   first paint (see .pre in globals.css), so the page is readable on time even on a slow
   connection. Components that take part in the intro ask here how long is left; if the
   answer is "none", they arrived too late and must not hide anything that is already
   on screen. */
export function introTimeLeft(): number {
  if (typeof window === "undefined") return 0;
  const seen = document.documentElement.classList.contains("intro-seen");
  const paint = performance.getEntriesByType("paint").find((e) => e.name === "first-paint");
  const deadline = (paint?.startTime ?? 0) + (seen ? INTRO.deadlineSeen : INTRO.deadline) * 1000;
  return Math.max(0, deadline - performance.now());
}
