# Portfolio: design brief

This file is the standing brief for every change to this site. Read it fully before planning any work, and re-read it before each phase.

## Who this site is for

Recruiters, engineering leads and research supervisors. Most will spend 30 to 90 seconds here, often on a phone, often between other tabs. In that time they must understand: I am an AI engineering student at ENSIA who also ships production software at Yantic, and my work is serious, careful and original.

The site should feel like an award-level (Awwwards / FWA calibre) portfolio, but restrained: every effect must earn its place. Quality over quantity. Three unforgettable moments beat fifteen decent ones.

## What already works (keep it, refine it, do not replace it)

- Warm cream background, dark ink text, the purple-to-terracotta gradient on italic accent words ("Hababela", "built.", "field.", "behind it.", "that lasts.")
- Type: Fraunces (display serif), Geist (body), Geist Mono (labels, dates, metadata), Reem Kufi (Arabic name)
- The Arabic-name intro, stored as `seen-intro` so it only plays once
- The particle canvas that changes shape between sections
- Lenis smooth scrolling
- The sticky 3D stacking project cards
- Dark mode and the existing `prefers-reduced-motion` handling
- All written copy. Do not rewrite copy unless I ask; you may suggest edits separately.

Before changing any of these, understand how it is currently built and reuse it.

## The central idea: "data becomes form"

One continuous particle system is the thread through the whole site. Particles are data points, and they reorganise into meaning, which is what my work does.

1. Intro: my Arabic name is drawn, then dissolves into particles.
2. Hero: those same particles settle into a clear, beautiful form beside my name and respond gently to the cursor.
3. Work: as each project card becomes active, the particles behind it re-form into a shape that represents that project (examples: a face mesh for Private Faces, a city footprint or map grid for Urban Sprawl, a floor plan or location pin for Amphi, a signal waveform, a shield or lock for the security work, a chart line for the prediction desk, a stack or grid for SmartStock). Propose the shape list before building.
4. Contact: the particles gather into the final headline area, so the site ends where it began.

Transitions between shapes are smooth morphs (particles travel, they never pop). The particle layer always stays behind the content and never reduces text contrast.

## Motion language

- Easing: one family, used everywhere. Reveals and morphs use a strong ease-out (for example `cubic-bezier(0.22, 1, 0.36, 1)`). No bouncy, elastic or default `ease` curves.
- Durations: hovers 150 to 250 ms; text and element reveals 600 to 1000 ms; particle morphs 1.2 to 1.8 s.
- Stagger text by line or word, never letter-by-letter on long text.
- Animate only `transform`, `opacity`, `clip-path` and canvas drawing. Never animate layout properties.
- Motion should feel calm, precise and expensive, not busy. If two things move at once, one of them is the lead and the other is subtle.

## Performance budget (non-negotiable)

- 60 fps on a mid-range Android phone and a 5-year-old laptop.
- Intro plus hero visible and usable in under 2.5 s on a normal 4G connection.
- Particle count scales with device: fewer particles on mobile and low-end GPUs. Cap devicePixelRatio at 2 (1.5 on mobile).
- Pause the canvas when the tab is hidden or the canvas is off-screen.
- No new heavy dependencies without asking me first. Prefer what the project already uses.

## Accessibility

- With `prefers-reduced-motion`, skip the intro, show static particle forms (or none), and keep all content fully usable.
- Every interactive element is keyboard reachable with a visible focus style.
- Text contrast meets WCAG AA in light and dark mode.
- Custom cursors are hidden on touch devices, and the real cursor is never lost.

## How to work

1. Plan before coding. For each phase: inspect the relevant code, then give me a short plan (what changes, which files, risks) and wait for my OK.
2. One phase at a time. Do not start the next phase until I approve the current one.
3. Verify with Playwright, on a screenshot budget (screenshots are expensive, so spend them where they matter):
   - During a phase: at most 2 viewed screenshots per check, of the section you changed only: 1440 px light and 390 px light. Prefer checking the console, DOM and computed styles over taking another screenshot.
   - Do not screenshot after every small tweak. Batch fixes, then check once.
   - Dark mode and 768 px: check only in the final phase.
   - Screenshots for my review: generate them with a Playwright script saved to `redesign-screenshots/phase-N/` (full page, 1440 px and 390 px, light and dark). Do not open these yourself; they are for me.
   - Look at the screenshots you do view critically, as a demanding art director would, and fix what is off before reporting back.
4. Report briefly: what changed, what you checked, anything you are unsure about.
5. Keep the code clean: reusable motion constants (easings, durations) in one place, no magic numbers scattered around.

## Redesign phases

Do these in order. Each phase ends with verification (see "How to work") and a git commit.

### Phase 0: Audit (no code changes)
Study how the intro, particle canvas, Lenis setup, sticky project cards and dark mode are built. Go through every section at desktop and mobile widths. Produce: (1) a short map of how the motion code is organised, (2) the 10 most important visual or UX weaknesses, ranked, (3) the proposed particle shape for each project in the "data becomes form" idea. Known issues to confirm: the intro takes around 10 seconds; the hero particle form sits cramped in the top-right corner with empty space below it; there is a large empty gap between the ENSIA / Yantic / Sonatrach strip and "Things I've built".

### Phase 1: Intro and hero
Shorten the intro to 2.5 s maximum; a click, key press or scroll skips it. When the Arabic name finishes drawing, it dissolves into particles that travel into the hero and settle into a clear form centred in the right half, reacting gently to the cursor. Add a refined line-by-line reveal for the hero headline and intro text. Fix the empty gap before the work section.

### Phase 2: Work section
As each card becomes active in the sticky stack, the particles morph into that project's shape. Add a "02 / 08" style progress counter while the cards stack. The section is about 5,000 px tall: if it feels too long, use a featured stack for the strongest projects plus a compact list with a hover image preview for the rest.

### Phase 3: Cursor and micro-interactions
Custom cursor: a small dot that grows and shows "View" over project cards. Magnetic hover on the primary buttons and the CV button. Polished hover states for links and tags. All of it hidden on touch devices.

### Phase 4: About, Contact, footer
Give the About portrait a treatment that matches the warm palette (subtle warm grade or duotone, with a reveal-on-scroll mask). For Contact: particles gather behind "Let's build something that lasts.", the headline responds subtly to the cursor, and my email becomes a large click-to-copy link with a small confirmation animation.

### Phase 5: Final polish
Review the whole site as a demanding art director and a performance engineer: desktop, a throttled mid-range mobile profile, both themes, and reduced motion on. This is the phase for the full screenshot set (1440, 768 and 390 px; light and dark). Fix anything inconsistent: easing, spacing, timing, contrast, dropped frames, console errors. List what you fixed.

## Things to avoid

- Generic AI-looking design: purple-blue glow blobs, glassmorphism everywhere, default Tailwind look-alike cards, emoji icons.
- Effects that hide content or delay reading it.
- Scroll-jacking that fights the user. Smooth scrolling is fine; taking scroll control away is not.
- Adding sections, features or text I did not ask for.
