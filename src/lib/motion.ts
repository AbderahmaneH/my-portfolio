/* The site's motion language, in one place.

   One easing family: a strong ease-out for anything that arrives (reveals, morphs,
   hovers) and its in-out sibling for things that cross the whole screen (the page
   curtain). CSS mirrors the same values as --ease, --ease-io and the --t-* durations
   at the top of globals.css; keep the two in step. */

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";

export const BEZIER = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.25, 1],
} as const;

/** Names to hand to GSAP's `ease`. Registered once, below. */
export const EASE = {
  out: "site.out",
  inOut: "site.inOut",
} as const;

if (typeof window !== "undefined") {
  gsap.registerPlugin(CustomEase);
  CustomEase.create(EASE.out, BEZIER.out.join(","));
  CustomEase.create(EASE.inOut, BEZIER.inOut.join(","));
}

/** Seconds. */
export const DUR = {
  /** hovers and presses: 150 to 250 ms */
  hover: 0.2,
  /** text and element reveals: 600 to 1000 ms */
  reveal: 0.9,
  revealShort: 0.7,
  revealLong: 1,
  /** particle morphs: 1.2 to 1.8 s */
  morph: 1.6,
  /** magnets and cursor followers settle inside a reveal's length */
  follow: 0.6,
} as const;

/** Seconds between siblings. Text staggers by line or word, never by letter. */
export const STAGGER = {
  line: 0.09,
  word: 0.06,
  item: 0.07,
} as const;

/** How far a revealed thing travels. */
export const TRAVEL = {
  /** a line rising out of its mask, in percent of its own height */
  mask: 115,
  /** a block rising into place, in px */
  rise: 28,
} as const;

/** ScrollTrigger starts, as "element top reaches this far down the viewport". */
export const ENTER = {
  text: "top 88%",
  block: "top 90%",
} as const;

/** The intro: the Arabic name is drawn, then handed to the particles. Budget 2.5 s. */
export const INTRO = {
  /** the CSS draw of the name; mirrored by --t-intro-draw */
  draw: 0.8,
  /** a breath between the last stroke and the dissolve */
  hold: 0.08,
  /** overlay and ink fade while the particles underneath take over */
  handoff: 0.45,
  /** never wait longer than this for the particle field before moving on */
  fieldCap: 1.3,
  /** The overlay starts to lift this long after the first paint, whatever has or has not
      loaded: a CSS animation does it (--t-intro-deadline), so it holds even if no script
      ever runs. Scripts that arrive before it do the proper hand-off, never later than this;
      scripts that arrive after it leave the page alone. */
  deadline: 1.3,
  /** the same, for a visitor who has already seen the intro this session */
  deadlineSeen: 0.3,
  /** a returning visitor in the same session only gets a blink */
  seenFade: 0.3,
  /** hero text starts this long after the hand-off begins */
  heroDelay: 0.12,
  /** when the visitor skips, everything that follows runs this much faster */
  skipRate: 1.6,
} as const;

/** The cursor companion (src/components/Pointer.tsx). */
export const CURSOR = {
  /** false: the system cursor stays and the dot keeps it company. true: the dot replaces it. */
  replaceNative: false,
  /** how long the dot takes to catch up with the pointer */
  follow: 0.32,
  /** where the dot sits relative to the pointer's tip, px: just under the arrow, and
      further out when it has grown into the "View" disc so the arrow rests on its rim */
  offset: { dot: [14, 22], view: [40, 46] },
  /** after a scroll, how long to wait before checking what is under a still pointer */
  rescan: 0.12,
} as const;

/** Magnetic buttons: the share of the pointer's distance from centre that they move. */
export const MAGNET = { x: 0.28, y: 0.36 } as const;

/** Headlines marked data-drift lean toward the pointer: px for the first line at the edge
    of the screen, each further line a little more, so the lines part like layers. */
export const DRIFT = { x: 9, y: 4, perLine: 0.6, settle: 1 } as const;

/** The particle field. */
export const FIELD = {
  morph: DUR.morph,
  /** share of a morph by which the last particle starts after the first */
  stagger: 0.35,
  /** how far particles swing out of the straight line while travelling, world units */
  arc: 0.9,
  /** the name breathes: seconds on the first name, then on the family name */
  nameHold: [5, 3.4],
  /** device pixel ratio caps */
  dprDesktop: 2,
  dprMobile: 1.5,
  /** particle counts: desktop, touch tablet, phone, and a low-power fallback */
  count: { desktop: 16000, coarse: 10000, small: 7000, low: 5000 },
  stars: { desktop: 3400, coarse: 2200, small: 1500, low: 900 },
  /** if frames average longer than this (ms) the field sheds points */
  slowFrame: 24,
} as const;
