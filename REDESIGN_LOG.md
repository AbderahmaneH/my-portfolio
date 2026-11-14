# Redesign log

## Morning summary

All six phases are done and committed on `redesign`, one commit per phase (plus a baseline commit of the work that was uncommitted when I started). Nothing was pushed or deployed. No dependency was added: `package.json` and the lockfile are untouched.

The run was interrupted once by the usage limit after Phase 2 and resumed when you wrote "Continue"; Phases 3 to 5 were done after that.

### What changed, phase by phase

- **Phase 0, audit.** A map of the motion code, ten ranked weaknesses, and the particle shape proposed for each project. No site code.
- **Phase 1, intro and hero.** The particle canvas was rebuilt as a generic morph engine: any shape can become any other, an interrupted morph never pops, and a shape can follow an element on the page. The intro draws your Arabic name, hands it to the particles in place and is over about 2 s after the first paint (it was about 6 s on a fast machine, longer on a slow one); a click, a key or a scroll skips it; repeat visits get a blink. The Arabic name now sits centred in the right half, level with the Latin headline. Headline and paragraph arrive line by line. The gap before the work section went from 291 px to 123 px.
- **Phase 2, work.** Eight project shapes. A sticky stage carries a `02 / 08` counter and the shape of the project on top of the pile: a column beside the pile from 1240 px, a band above it on smaller screens. The work section is 22% shorter at 1440. The stack's scroll logic was rewritten on layout arithmetic.
- **Phase 3, cursor and hovers.** A dot that keeps the pointer company, swells over links and becomes a "View" disc over project cards. Magnets on the hero buttons and both CV buttons. Every transition on the site now uses one easing; hovers run at 200 to 250 ms; no layout property is animated. Fixed an old bug where the lower part of a tilted card ignored clicks.
- **Phase 4, About and Contact.** The portrait is graded with the site's violet and terracotta and uncovered by a mask on scroll. At Contact the particles gather into a turning ring around the headline; the headline's lines lean toward the pointer; the email is large and copies itself on click with a small confirmation.
- **Phase 5, polish.** Listed in full at the end of this file. The headlines: one easing family across GSAP and CSS, word-by-word headings without blur, 59 dead CSS rules removed, small text brought up to WCAG AA in both themes, the particle engine split into its own script so it cannot delay the page, a CSS-only failsafe that uncovers the hero 1.3 s after first paint even if no script has run, 44 px touch targets, and fixes found while reviewing dark mode, 768 px and phone widths.

### What I measured

- Intro on the production build, desktop: hand-off about 0.8 s after first paint, hero settled about 1.9 s after first paint.
- Intro on an emulated phone (fast 4G, CPU four times slower, cold cache, uncompressed local server, so pessimistic): first paint at 1.3 s, hero settled 2.5 s after that. That is 3.8 s after tapping the link, which is over the brief's 2.5 s if you count from navigation. See "unsure". This was measured with the failsafe at 1.5 s; I then shortened it to 1.3 s, which should take about 0.2 s off, but did not re-measure (see the note on memory below).
- Scrolling the hero and the whole work section with the CPU throttled four times, phone size: 59 fps on average, 4% of frames longer than 33 ms.
- Reduced motion: no overlay, no smooth scroll, no cursor, every piece of content visible, particle forms static and still changing with the section.
- Keyboard: 69 tab stops on the home page, every one with a visible focus ring.
- Console: clean on the home page and a case page, light and dark, at 1440, 768 and 390.
- `npm run build` passes (static export, all eight case pages).

### What I am unsure about

1. **Real devices.** Every number above comes from headless Chrome on this laptop. I have not seen the site on an actual mid-range Android phone or a five-year-old laptop, and headless Chrome draws WebGL in software, so its frame rates are not the same thing. The safeguards are in (pixel-ratio caps of 2 and 1.5, 5,000 points on low-power devices, shedding points when frames run long), but please scroll it on a real phone before you call the 60 fps budget met.
2. **"Under 2.5 s on 4G".** Met when counted from the first paint; not met on my pessimistic emulation when counted from navigation, because the first paint itself took 1.3 s there. GitHub Pages serves compressed files over HTTP/2, which should be noticeably faster than my local server, but I could not measure it.
3. **The cursor next to a real arrow.** Playwright does not draw the system cursor, so I never saw the arrow and the dot together. The offsets are reasoned, not eyeballed.
4. **On a phone the project shape is small** (the band above the cards is about 100 px tall on a typical phone), so it reads as a glyph rather than a centrepiece. The city is the least clear at that size.
5. **The empty space above the hero headline on desktop**, where the name used to float.
6. **The portrait grade** is a taste call; it is two opacities in `.portrait::before` and `::after`.
7. **Local build output.** `npm run build` overwrote the git-ignored `out/` folder with the redesigned site.

### The three decisions I most want your opinion on

1. **The stage beside the pile.** Your cards were opaque and nearly full-width, so a shape "behind" them would have been hidden. I gave the shapes a stage next to the cards instead. It makes "data becomes form" visible and gives the counter a home, but the desktop cards are narrower (about 930 px, covers about 560 px wide, down from 808). The alternative is full-width cards with the shape only peeking out around them.
2. **The system cursor stays visible.** The brief says the real cursor must never be lost, so the dot accompanies the arrow instead of replacing it. Most award sites hide the arrow. If you want that, set `CURSOR.replaceNative` to `true` in `src/lib/motion.ts`; it is already built, and the arrow still comes back whenever the dot is not being drawn.
3. **All eight projects stay in the sticky stack**, rather than a featured stack plus a compact list. Each project now has its own shape, and the two Yantic production apps are cards 7 and 8; a compact list would bury the "ships production software" half of your story. If you would rather feature four or five, tell me which.

Two smaller ones: the hero form is still your Arabic name (the About copy describes it as "the shape at the top of this page", and copy was not to be changed); and at Contact the particles gather into a ring around your closing words rather than re-forming the name.

### Things for you to do

- **Next.js advisory.** `next dev` and `next build` both stop once to say Next.js 16.4.0 has a known security vulnerability and recommend `next upgrade`. I did not upgrade (out of scope, and it changes dependencies). A `next-upgrade/16.4.6` branch already exists locally.
- **`CLAUDE.md` versus `CLAUDE copy.md`.** The phases and the screenshot budget are only in the copy, which is the one I followed. You probably want to rename it over `CLAUDE.md`.
- **Review screenshots** are in `redesign-screenshots/phase-0` to `phase-5` (git-ignored): one shot per section plus a full page, at 1440 and 390, light and dark; `phase-5` also has 768. Re-create any of them with `node scripts/redesign-shots.mjs phase-N [--tablet]` while the dev server is on port 3210.
- **Memory.** Near the end the machine ran low on memory and Claude Code stopped my three background jobs: the dev server, a local server for the production build, and the final screenshot run. The screenshot run was repeated in smaller batches and is complete (102 files in `phase-5`). The dev server's entry shows as stopped, but its Node process survived and port 3210 was still answering when I finished; check Task Manager for a leftover `node` process if you want the memory back.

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

---

## Phase 2: Work section

**Plan (written before coding).** Give the particles somewhere to be seen: the cards are opaque and nearly full-width, so a shape "behind" them would be hidden. Add a sticky stage that holds the counter and an empty box, and let the field draw the active project's shape in that box. Keep the sticky 3D stack itself. Files: `Work.tsx`, new `field/projectShapes.ts`, `LatentField.tsx`, `globals.css`. Risks: narrower cards on desktop; sticky maths on small screens.

**What changed**

- **Eight project shapes** (`src/components/field/projectShapes.ts`), each built from weighted lines, arcs and fills so they stay legible small: face mesh, city from orbit, pin in an amphitheatre, shield with keyhole, queue of people, chart with forecast band, signal with a drop-out, isometric crates. The mapping is the table in Phase 0. They are generated while the browser is idle after the intro, so a morph never waits for one.
- **The stage.** At 1240 px and wider it is a sticky column to the right of the pile: the shape, then `02 / 08`, the project name and a thin progress line. Below 1240 px it is a sticky band above the pile (counter left, shape right) whose height is whatever the viewport can spare once a whole card fits under it; if there is no room (very short screens) there is no stage and the field stays as loose scatter. The counter digits and the name rise out of a mask when they change. The shape takes a little of the project's accent colour.
- **Cards.** Beside the stage the cards are narrower (about 930 px at 1440 instead of 1313) and shorter (about 320 px instead of 454). On phones the cover is 2:1 and the tech chips are hidden in the pile (they are on the case page), so a whole card always fits under the band. A card now stays crisp until the next one actually reaches it, instead of dimming as soon as the next one enters the screen.
- **Scroll logic rewritten.** Which card is on top, when a card's text cascades in, and when the 3D arrive / settle-back tweens start and end are now worked out from layout heights rather than from measured boxes. Sticky positioning and the cards' own transforms were skewing ScrollTrigger's measurements: with the stage above the pile, card text could stay invisible on phones. This is also why the counter works with reduced motion.
- **Length.** Work section 5,125 px to 4,016 px at 1440 (4.5 screens); 5,289 px to 4,552 px at 390.

**What I checked**

- At 1440x900, 1366x650, 1024x768, 768x1024, 390x844 and 390x664: for cards 1, 2, 5 and 8 the counter, the name, the field's shape, the card being flat and fully inside the viewport, and its text being visible. All pass. After the pile the field returns to scatter. Console clean.
- Viewed: the stack at 1440 and 390 (light), twice (before and after the scroll-logic fix), plus one off-site contact sheet of the eight shapes.

**Decisions I made that you may want to reverse**

- **All eight projects stay in the stack.** The brief offered "featured stack plus compact list" if it felt too long. I kept eight because each now has its own shape, and because the two Yantic production apps are cards 7 and 8: moving them to a compact list would bury the "ships production software" half of your story. The section is 22% shorter anyway.
- **Narrower cards on desktop** to make room for the stage. The covers are smaller than before (about 560 px wide).
- **Tech chips hidden on phone cards.**

**Unsure about**

- On a real phone (about 660 px of visible height) the band is about 100 px tall, so the shape is an icon-sized glyph rather than a centrepiece. It reads, but the city is the least clear at that size.

---

## Phase 3: Cursor and micro-interactions

**Plan (written before coding).** One pointer layer mounted in the layout (`Pointer.tsx`) for the cursor and the magnets, so both work on every page; a pass over every `transition` in the stylesheet. Files: new `Pointer.tsx`, `layout.tsx`, `Motion.tsx`, `Header.tsx`, `motion.ts`, `globals.css`. Risk: the brief says the real cursor must never be lost.

**What changed**

- **Cursor.** A small dot follows the pointer with a short lag. Over anything clickable it swells slightly; over a project card (and the "next case" card) it grows into a 68 px disc that says "View"; over text fields it disappears; pressing shrinks it. If the page scrolls under a still pointer it re-checks what is underneath. It does not exist on touch devices or with reduced motion.
- **The system cursor stays visible.** The dot sits just under the arrow as a companion rather than replacing it. `CURSOR.replaceNative` in `src/lib/motion.ts` switches to the replace-the-cursor style (the dot then sits on the pointer, and the system cursor returns whenever the dot is not being drawn).
- **Magnets** moved from `Motion.tsx` into the pointer layer, so the header CV button is magnetic on every page as well as the hero buttons and the contact CV button.
- **Hover pass.** All 41 `transition` declarations that had a bare duration or the default `ease` now use the site easing; colour, border and background hovers run at 200 ms, hovers that travel (icons, nav underline, logo tilt) at 250 ms. Tags warm up under the pointer. Buttons answer a press. "Back to top" arrows nudge.
- **No more animated layout properties** among interactive elements: the header no longer animates its padding, the menu button crosses with transforms instead of `top`, the skip link slides with a transform, the "Also built" rows move their text instead of their padding.
- **Bug found and fixed (it predates the redesign).** While a card tilts back under the next one, its lower part sits behind its own wrapper in 3D space, and the empty wrapper swallowed hovers and clicks there. The wrapper no longer takes pointer events.
- A card now starts settling back only when the next card actually touches it.

**What I checked**

- With a real mouse in Playwright: dot before any movement (hidden), over empty hero (dot), header CV (link state, magnet offset, returns to zero on leaving), "See the work" (link, magnet), a project card ("view", 68 px), scroll away with a still pointer (back to dot). Body cursor stays `auto` throughout.
- Touch context: cursor `display: none`, class never set; menu bars cross correctly. Reduced motion: no cursor.
- Viewed: a card with the "View" disc at 1440; the open menu at 390.

**Unsure about**

- Companion versus replacement is a taste call; see the morning summary.
- Playwright does not draw the system arrow, so I have not seen the arrow and the dot side by side. The offsets (14, 22 px for the dot; 40, 46 px for the disc) are reasoned, not eyeballed.

---

## Phase 4: About, Contact, footer

**Plan (written before coding).** Warm the portrait with the page's own two colours and uncover it with a mask; replace the network shape at Contact with a ring that closes around the headline; let the headline's lines lean toward the pointer; make the email a large link that copies itself. Files: `Sections.tsx`, `ui.tsx`, `Pointer.tsx`, `Motion.tsx`, `shapes.ts`, `LatentField.tsx`, `globals.css`. Risk: particles near text.

**What changed**

- **Portrait.** The photograph is warmed (`sepia 0.5`, slightly lower saturation), then graded with the site's violet and terracotta twice: once as a soft-light gel, once as a colour tint that is violet at the top and terracotta below. The blue sky becomes a dusk lavender falling to peach, and skin stays natural. Under the pointer the grade thins. On scroll the picture is uncovered from the top by a clip-path while it settles from 116% to 100% (1 s). Nothing animates `filter`.
- **Contact ring.** At Contact the points gather into a thin ring with a band of dust, turning slowly, that closes around "Get in touch" and the headline. The sentence, the address and the buttons sit below it, outside. The ring is a tilted circle, and the near half of a tilted ring looks bigger than the far half, so the tilt and the centre are solved for the ellipse as it is actually seen: its top and bottom arcs are the same distance from the text. Typing a name in the "write your name in the sky" field still takes the points over.
- **Headline answers the pointer.** The three lines lean a few pixels toward the cursor, each line a little more than the one above (9 px at most for the first, at the screen edge). Mouse only.
- **Email.** `abderahmane.hababela@ensia.edu.dz` is now set large in Fraunces (48 px on desktop, 21 px on a phone). A click copies it: the gradient underline is drawn across, "Click to copy" rolls away and "Copied" rolls in with a tick drawn left to right, and a status message is announced to screen readers. It is still a real `mailto:` link: if the clipboard is unavailable, or with Ctrl / Cmd / Shift-click, it behaves like one.
- **Globe behind About** moved to the portrait's side of the page, so it no longer sits behind the running text.
- **Footer.** Not changed. I looked for something it needed and did not find it; the Phase 5 pass covers its spacing and contrast.

**What I checked**

- Clipboard really receives the address at 1440 and 390; the confirmation shows and clears after 2.2 s; the status text is set; the URL does not change.
- Headline lines carry the expected transforms after a mouse move, and none on touch.
- Field shows `contact` at the section and `custom:<name>` while a name is typed; the address fades back with the other words while a name is in the sky.
- No horizontal overflow, console clean.
- Viewed: contact at 1440 and 390 (three rounds while fitting the ring), About at 1440 and 390, then About at 1440 again after the grade was strengthened.

**Unsure about**

- "The site ends where it began": I read this as the particles gathering again around your closing words, not as the Arabic name reappearing. The footer already carries the name in Arabic. If you wanted the name itself to re-form here, that is a one-line change of shape.
- The portrait grade is a matter of taste; it is two opacities in `.portrait::before` / `::after`.

---

## Phase 5: Final polish

**Plan (written before coding).** Make the motion language literally one thing in code, remove what is dead, check contrast and focus, then look at everything not yet looked at (dark mode, 768 px, the sections no phase touched, a case page), then measure on a throttled profile and on the production build.

**What I fixed**

Consistency
- `Motion.tsx` rewritten on the shared constants: headings rise word by word out of masks (no per-letter stagger, no animated blur, no rotation); blocks, lists and figures reveal in 0.9 to 1 s on the site easing. The case-page cover no longer animates `border-radius`.
- The page curtain uses the site easing (it had `power3.inOut`, `power2.out`, `expo.out`, `power2.in`).
- CSS: looping animations use the in-out sibling of the site easing instead of `ease-in-out`; the number counters roll in 0.9 s instead of 2 s; eleven hover movements that took 0.4 to 0.9 s now take 250 ms; the card cover no longer animates a `filter` on hover.
- 59 rules for markup that no longer exists were removed (marquee, section rail, progress bar, skill sphere, big-name block, old hero hints, the old cursor), along with three unused keyframes. The stylesheet went from 83.5 kB to about 76 kB.

Accessibility
- `--dim` text was 2.8:1 on the cream page and 4.1:1 on the dark one; it is now 4.9:1 and 5.8:1. Project accent colours used as small text in the light theme were as low as 3.7:1; they are mixed deeper and now pass 4.5:1.
- The "write your name" field had no focus indicator beyond a 1 px colour change; its underline now thickens.
- On touch screens every control is at least 44 px tall (six were between 24 and 38 px).
- The scrolled header is more opaque, so a headline passing underneath does not compete with the menu.

Performance
- The particle engine (three.js, 562 kB before compression) is now its own chunk, loaded after the page is interactive. The text and buttons no longer wait for it.
- A CSS failsafe lifts the intro overlay 1.3 s after first paint whether or not any script has run. Scripts that arrive in time do the proper hand-off, never later than that; scripts that arrive late leave the visible page alone instead of hiding it to replay the reveal.
- Heading letters are no longer each promoted to their own compositor layer.

Found in the review sheets
- The contact ring slid onto the sentence below the headline when the section was scrolled off-centre (the tilt was solved in one step; it now iterates to under a pixel). It also clipped the tails of "that lasts."; it is wider and sits lower.
- A long project name ("No SQL, But Injection") was cut off in the phone stage; it now wraps.
- On phones the wave sat behind a full column of Experience text; it is lower and fainter there. The galaxy behind case pages is fainter.

**What I checked**

- Reduced motion, keyboard focus, touch targets, throttled frame pacing, production build and intro timing: numbers are in the morning summary.
- Viewed as contact sheets (six small viewports per image): dark 1440, light 1440 (the sections no phase had touched), 768 in both themes, 390 in both themes, and a case page in both themes. Then two full-size views of the contact ring, centred and off-centre, after its fix.

**Not done**

- The case pages got the shared motion and contrast fixes but no design pass of their own; the brief's phases were about the home page.
- No real-device testing (see "unsure").
