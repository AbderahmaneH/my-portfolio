# Redesign log

<!-- MORNING-SUMMARY: written last, see the top of the file when the run is finished -->

_Run in progress. The morning summary replaces this line when Phase 5 is committed._

---

## Housekeeping (before Phase 0)

- **Which brief I followed.** `CLAUDE.md` has no phases and no screenshot budget; `CLAUDE copy.md` (saved 11 minutes later) is the same brief plus the "Redesign phases" section and the screenshot budget. I treated `CLAUDE copy.md` as the brief. Neither file was edited.
- **Baseline commit.** The `redesign` branch had a lot of uncommitted work (lab components, `SkyWriter`, `Numbers`, 1,000 lines of CSS). I committed it untouched as `Baseline: pre-redesign working tree` so every phase has a clean diff. Nothing was pushed.
- **Next.js advisory.** `next dev` stops on first launch to say 16.4.0 has a known security vulnerability and recommends `next upgrade`. I did not upgrade (out of scope, and it changes dependencies). A `next-upgrade/16.4.6` branch already exists locally; worth merging separately.
- **Playwright without a new dependency.** The project has no Playwright. The scripts load it from the npx cache left by the Playwright MCP server and drive the installed Chrome. `package.json` is unchanged.
- **Screenshots.** `node scripts/redesign-shots.mjs phase-N` writes to `redesign-screenshots/phase-N/` (git-ignored): one viewport shot per section (so the fixed particle canvas and sticky cards are captured truthfully) plus a full-page shot, at 1440 and 390, light and dark. I did not open those. For my own checks I stayed inside the budget: at most two viewed screenshots per check (1440 light, 390 light), everything else by DOM measurements, computed styles and the console.

---

## Phase 0: Audit (no code changes)

### 1. How the motion code is organised

| Piece | File | How it works |
| --- | --- | --- |
| Intro | `src/components/Preloader.tsx` | Full-screen `.pre` overlay. The Arabic full name fills right-to-left with a clip-path driven by a React state percentage, with a hairline bar under it. It holds for at least 1.5 s (0.45 s if `sessionStorage["seen-intro"]`), at most 3.5 s, waiting for the field's `latent:ready` event; then a GSAP timeline fades the name (0.7 s) and lifts the overlay with a clip-path (1.2 s, `expo.inOut`) and fires `intro:done`. No skip. |
| Hero reveal | `src/components/home/Hero.tsx` | Waits for `intro:done`, then per-letter rise with blur (1.6 s, 0.03 s stagger) and a fade-up of the lede and buttons. A scrubbed tween lifts and fades the copy as you leave. |
| Particle canvas | `src/components/field/LatentField.tsx`, `shapes.ts` | One fixed three.js `Points` cloud behind every page (16,000 points desktop, 10,000 coarse pointer, 7,000 under 760 px) plus a separate 3,400-point star layer. Each shape is its own vertex attribute (`position` first name, `aP5` surname, `aP1` galaxy, `aP2` wave, `aP3` globe, `aP4` network, `aP6` visitor's word) and one `uMorph` uniform (0 to 4) blends neighbours. `uMorph` follows the scroll position of the `[data-shape]` sections: hero 0, work 1, experience 2, about 3, contact 4. Per-shape rotation is hard-coded in the shader. Cursor push, click shockwave, camera lean, theme recolouring and a tab-hidden pause are in the same file. |
| Smooth scroll | `src/components/SmoothScroll.tsx` | Lenis (`lerp 0.095`) driven by the GSAP ticker, wired to `ScrollTrigger.update`. Off under reduced motion. Exposed as `window.__lenis`. |
| Section reveals | `src/components/Motion.tsx` | One `gsap.context` keyed off `data-m` attributes (`chars`, `rise`, `stagger`, `clip`, `grow`, `parallax`, `read`, `roll`, `node`, `line`) and the `[data-magnet]` buttons. |
| Sticky cards | `src/components/home/Work.tsx` + CSS | Cards are `position: sticky` with a per-card top offset. Three scrubbed tweens per card (arrive with `rotateX`, cover parallax, tilt back and shade under the next card) plus a text cascade. |
| Page transitions | `src/components/Curtain.tsx` | `TLink` raises a two-layer SVG curtain, then routes. |
| Dark mode | inline script in `layout.tsx`, `ThemeToggle.tsx`, CSS variables | `data-theme` on `<html>` before paint; a `themechange` event makes the field re-read `--pa/--pb/--pc`. |
| Reduced motion | scattered | Each component returns early; CSS collapses transitions; the field snaps and stops its clock. |

Easings and durations are literals in six files (`expo.out`, `power2.in`, `power2.out`, `power3.inOut`, `expo.inOut`, CSS `ease-in-out`, bare `0.3s` transitions that fall back to the default `ease`). There is no shared motion file.

### 2. The ten most important weaknesses, ranked

Measured on the dev server with Playwright (1440 x 900 and 390 x 844).

1. **The intro is long and cannot be skipped.** On a fast machine the overlay is gone at 3.6 s, the headline letters finish around 6 s and the particle name is still fading in. On a slow connection the preloader waits up to 3.5 s and the field waits up to 2.5 s for the Arabic font first, which is where the "about 10 seconds" comes from. Confirmed.
2. **The hero form is stranded.** The particle name is centred 30% down the viewport on the right while the copy is bottom-left: roughly 330 px of empty right half under it at 1440, and on a phone a 200 px dead band between the particle name and the headline. Confirmed.
3. **The central idea is missing where it matters.** For the whole 5,100 px work section the field shows one dimmed galaxy that has nothing to do with the project on screen.
4. **Dead gap before the work.** 291 px between the bottom of the ENSIA / Yantic / Sonatrach strip and "Selected work" at 1440 (120 px + 170 px of stacked padding), 171 px at 390. Confirmed.
5. **The work section gives no sense of place.** 5,125 px (5,289 px on a phone), eight cards, no counter, no indication of how many are left.
6. **Motion language is inconsistent.** Five easing families, text reveals of 1.2 to 1.8 s (the brief says 0.6 to 1.0), letter-by-letter reveals with an animated `filter: blur`, `.more__row` animating `padding`, `.rail__dot` animating `height`, colour transitions on the default `ease`.
7. **No cursor layer and uneven hovers.** The `.cursor-*` CSS is still there but the component is gone; chips and tags have no hover state; some links have none at all.
8. **Contact does not close the loop.** The email is a small underlined `mailto:`; a `CopyEmail` component exists but is unused; the particle shape there is the federation network, unrelated to the headline.
9. **The portrait is graded cold.** `saturate(0.7)` under a purple-to-teal soft-light wash, on a warm cream page.
10. **Performance hygiene.** Pixel ratio is capped at 1.75 / 1.6 instead of 2 / 1.5; the canvas renders every frame even when nothing is moving behind opaque content; every frame reads the layout of all `[data-shape]` sections; three 80 px-blurred aurora blobs animate under a full-screen grain layer and several `backdrop-filter`s.

Smaller things noted for Phase 5: eleven click targets under 40 px at 1440; the leftover `.hero__meta`, `.hero__hint`, `.hero__scroll`, `.marquee`, `.rail`, `.progress`, `.toolbox` CSS has no markup any more.

### 3. Proposed particle shapes

The About copy says "the shape at the top of this page is my name ... rebuilt from thousands of points that drift between my first name and my family name", and copy is not to be rewritten, so **the hero form stays the Arabic name**, made larger and placed properly.

| Moment | Shape | Why |
| --- | --- | --- |
| Intro | The full Arabic name, exactly where the drawn name sits | The ink turns into points in place, then they travel |
| Hero | First name, breathing to family name and back | Matches the About copy; aligned with the Latin headline |
| Between sections | Loose scatter | Raw data before it becomes form |
| 01 Private Faces | Face mesh: landmarks joined by edges, slightly domed | Federated face recognition |
| 02 Urban Sprawl | A city seen from orbit: street grid, dense core thinning into sprawl, tilted | Remote sensing of four cities |
| 03 Amphi Locator | A location pin standing on the tiers of an amphitheatre | Which amphitheatre is this phone in |
| 04 No SQL, But Injection | Shield with a keyhole | Security |
| 05 QNow | A queue: a row of figures, the one being served ringed | Virtual queues |
| 06 FPL Assistant | A line chart whose last stretch opens into a forecast band | The prediction desk |
| 07 Yantic Pro | A signal waveform that drops out and comes back | Offline-first ("Lose the signal" in the lab) |
| 08 SmartStock | An isometric stack of crates | Stock and inventory |
| Experience | The existing wave sheet, low and dim | Kept |
| About | The existing globe, dim | Kept |
| Contact | A ring that closes around the headline, with the centre left clear | Gathers, never sits on the text; the visitor's typed name still takes over |

### 4. Plan I am proceeding on (in place of waiting for approval)

**The enabling change (Phase 1).** Replace "one attribute per shape, blend neighbours" with a generic morph engine: two attributes (`aFrom`, `aTo`), one progress uniform, per-side scale / tilt / rotation / centre uniforms. Any shape can morph into any other; an interrupted morph is baked on the CPU so points never pop; each shape's centre can follow a DOM element. Without this, eight project shapes are not possible (WebGL attribute limit) and morphs could only run between neighbours.

- **Phase 1** `Preloader.tsx`, `Hero.tsx`, `LatentField.tsx`, `shapes.ts`, new `src/lib/motion.ts`, CSS. Intro at most 2.5 s, skippable by click / key / scroll; drawn name hands over to particles in place; they travel to the right half and settle level with the headline; line-by-line reveal; close the Places to Work gap. Risk: the engine rewrite touches every page's background.
- **Phase 2** `Work.tsx`, `shapes.ts`, CSS. Eight project shapes; a sticky "stage" beside the stack on wide screens that holds the counter and the shape. Risk: this narrows the cards on desktop.
- **Phase 3** new `Cursor.tsx`, `Motion.tsx`, CSS. Dot cursor with a "View" state, magnets on primary and CV buttons, hover pass. The native cursor stays.
- **Phase 4** `Sections.tsx`, `ui.tsx`, CSS. Warm portrait grade with a mask reveal; ring behind the contact headline; headline answers the pointer; large click-to-copy email.
- **Phase 5** Whole-site pass: one easing family, durations, layout-property animations, contrast, reduced motion, throttled mobile, full screenshot set.

---

## Phase 1: Intro and hero

**Plan (written before coding).** Rebuild the field around a generic morph (from/to), make the intro a CSS draw plus a hand-off to the particles, place the name in the right half level with the headline, reveal the hero by lines, close the gap before the work section. Files: `LatentField.tsx`, `shapes.ts`, `Preloader.tsx`, `Hero.tsx`, `layout.tsx`, `globals.css`, new `src/lib/motion.ts`. Risk: the field is behind every page.

**What changed**

- **`src/lib/motion.ts` (new).** One easing family (`cubic-bezier(0.22, 1, 0.36, 1)` and its in-out sibling, registered with GSAP as `site.out` / `site.inOut`), durations, staggers, travel distances, the intro timings and the field's numbers (particle counts, pixel-ratio caps, morph length). CSS mirrors them as `--ease`, `--ease-io`, `--t-hover`, `--t-reveal`, `--t-intro-draw`.
- **Particle field, rewritten as a morph engine.** Two position attributes and a progress uniform instead of seven attributes blended by neighbour. Any shape morphs into any other in 1.6 s with a staggered ease-out and a small swing through depth. An interrupted morph is baked on the CPU with the same formula, so points never jump. Each shape has a pose (scale, centre, tilt, turn, presence) and the centre can follow a DOM element. Sections now say which shape they want with `data-field="…"` (replaces `data-shape="0..4"`).
- **Intro.** The name is drawn right-to-left by a CSS animation (0.8 s, starts at first paint, before hydration). The field forms the same full name in the same place under the overlay; then the overlay and the ink fade (0.45 s) while the points travel to the hero. Click, key, wheel or touch-move skips it (0.3 s fade, hero plays 1.6x faster). Repeat visits in a session get a blink: an inline script adds `intro-seen` before paint. Reduced motion: no overlay at all (CSS), content is simply there.
- **Hero.** The Arabic name sits centred in the right half, level with the Latin name (it reads the headline's position), so the two names face each other. On tall screens it sits between the header and the headline. It still breathes between first and family name (5 s / 3.4 s) and a tap still flips it. It scrolls away with the page and dissolves into a loose scatter at 35% of the first screen.
- **Line reveal.** Headline lines rise out of masks; the paragraph is split into the lines it actually wraps to (GSAP SplitText, already in the installed `gsap` package, re-split on resize); buttons follow, quieter. No more per-letter blur.
- **Gap.** Places to "Selected work": 291 px to 123 px at 1440, 171 px to 73 px at 390.
- **Performance.** Pixel ratio capped at 2 (1.5 on touch); 5,000 points on low-power devices (4 cores and 4 GB or less); shapes other than the name are generated only when first needed; the field sheds points if frames run long; it pauses when the tab is hidden or the canvas is out of view; under reduced motion it only redraws when something changed. Layout is read for at most one element per frame.

**What I checked**

- Intro, first visit, dev server (slower than production): first stroke at 0.31 s, hand-off at 1.46 s, headline settled 2.25 s, paragraph and buttons 2.55 s after navigation. That is 2.2 s from first stroke to a settled hero.
- Skip by key and by wheel: overlay gone within 0.3 s, page scrolls immediately. Repeat visit: no name, overlay fades. Reduced motion: overlay `display: none`, hero static, Lenis off, canvas present.
- Scroll sweep through every section and back: no console errors at 1440 or 390, no horizontal overflow.
- Viewed: hero at 1440 and 390 (light), and one mid-hand-off frame at each width.

**Unsure about**

- The space above the headline on desktop is now empty (the name used to float there). I think the two names on one line is the stronger composition, but it is a taste call.
- Pressing Space to skip also scrolls a page, because that is what Space does. Left as is.
- Section titles below the hero still use the old per-letter reveal until Phase 5.
