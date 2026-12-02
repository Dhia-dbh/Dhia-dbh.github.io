# Decisions

Choices made while building the prototype, with the reason for each. Anything marked
**confirm** is an assumption you may want to change.

## Content

- **Seven islands, one per theme the documents support:** Education (ISIMM), Industry
  (Proxym Group and OZEOL.com internships), Projects (AWS deployment, Arabic NLP,
  hackathons), EEG challenge, Research stay (TU Chemnitz thesis), Skills, Research
  interests.
- **No Startup or Personal interests island.** Nothing in the CV or its supporting
  documents mentions a startup, entrepreneurship or hobbies, and inventing them would put
  false claims on a recruiter-facing site. The slots went to Industry and the EEG challenge.
- **The EEG challenge gets its own island** instead of sitting inside Projects. It is the
  strongest single result (top 4% of 1,199), spans two editions, and is the subject of a
  research interest.
- **Research interests** come from the commented `Research interests` line in the CV (EEG
  decoding, agentic AI, intelligent automation, ML for batteries) plus explainable AI from
  the thesis.
- **Supporting documents were read for context only.** Facts that appear only there are
  not on the site, and no text is copied from them.
- **Supervisors and referees are not named.** They are third parties. The site names the
  institutions only.
- **Status line (confirm):** "Open to AI engineering roles and PhD positions" is an
  assumption. Edit `profile.status` in `src/content/site.ts` if that is wrong.
- **House style:** the CV repo's `CLAUDE.md` bans semicolons and long dashes in visible
  text. The site follows the same rule (checked in the build output).

## CV download

- `public/cv.pdf` is compiled from `BenHamouda_Dhia-CV.tex` by `scripts/build-cv.sh`,
  **with the phone number removed**. The
  original header would have published your phone number, which the privacy rule forbids.
- **Confirm:** the PDF header still contains "Chemnitz, Germany" and "Tunisian". Neither is
  on the forbidden list (city is not a home address), so I left them. Remove them in the
  script's Python block if you prefer.

## Interaction

- **Orbit:** gentle drag orbit in overview only. Left drag, ±0.28 rad azimuth, +0.10 /
  -0.08 rad polar, no dolly, no truck, no touch. It makes the map feel tangible without
  letting anyone get lost. Disabled when an island is focused and during the scroll acts.
- **Wheel never zooms.** camera-controls returns early (without `preventDefault`) when
  the wheel action is `NONE`, so the wheel always reaches Lenis and scrolls the page.
- **Clicks vs drags:** an island click is ignored if the pointer moved more than 6 px, so
  ending a drag on an island does not open it.
- **Scrolling while focused** closes the card at once and glides the camera from the island
  back onto the scroll path over 1.1 s, then the timeline continues.
- **Navbar or island click during the scroll acts** (while the navbar is still visible)
  scrolls back to the top and then opens that island.
- **Focus management:** the card announces itself through a polite live region. Esc or
  "Back to map" moves keyboard focus back to the navbar if it was inside the card.

## Scroll timeline

- **One GSAP timeline** drives the night ramp, the portrait fade and the DOM overlays. It is
  scrubbed from ScrollTrigger progress, so scrolling up reverses everything.
- **Camera path keyed in progress units** (`cameraPath` in `theme.ts`) and read directly from
  scroll progress each frame, on Catmull-Rom splines for position and target.
- **The camera starts pulling back at 0.10, not 0.40.** The overview looks down at the sea,
  so the sunset and the first stars would never be on screen if the camera held still until
  0.40. The pull-back keeps the islands in the lower half of the frame so their windows can
  be seen lighting up. The climb starts at 0.45, the cloud base is crossed near 0.60 (navbar
  fades), the camera leaves the cloud tops near 0.78. Night still runs 0.10 to 0.50.
- **Pinning uses `position: sticky`** on the stage inside a 600vh track rather than a
  ScrollTrigger pin. Same visual result, no element reparenting, no pin-spacer jumps.
- **Lenis** smooths wheel scrolling (lerp 0.085). It is off under reduced motion.

## Rendering

- **One WebGL context.** `Renderer.tsx` replaces R3F's render with a priority-1 frame
  callback: world first, then the portrait scene on top after clearing depth only.
- **The name behind the portrait is drawn into a canvas texture** inside the portrait pass.
  HTML cannot sit between two layers of a single canvas. The DOM still has the name as text
  for screen readers and search engines.
- **Liquid trail:** two half-float render targets at 35% of the viewport, ping-ponged each
  frame. The brush is a gaussian stamped along the segment between the last two pointer
  positions (continuous strokes, no hard dots). The buffer drifts along a noise flow,
  diffuses, and decays with a 1 s time constant, so the reveal recedes 1 to 1.5 s after the
  pointer stops. The reveal mask thresholds the trail with animated fbm for liquid edges and
  adds a faint meniscus highlight. Both portrait alphas are respected.
- **Custom sky and stars** instead of drei `Sky` and `Stars`: the stylized gradient, sun
  glow, crescent moon and star opacity all need to follow the palette ramp.
- **drei `Clouds`** with a locally generated sprite (the default texture is fetched from a
  CDN) and an unlit material tinted by the palette, so moonlit clouds stay lighter than the
  night sky. Two groups: a dense bank on the flight path and a wide cloud sea for act 3.
- **No tone mapping** (`flat`), so palette hex values render as written.
- **No shadows and no bloom.** Additive glow sprites fake bloom around lamps and beacons.
  This keeps the frame cheap and the bundle small.
- **Window lights switch on one by one:** each window has a random threshold on the night
  ramp. LEDs on the server racks and the battery gauges are always on.
- **Water** is flat-shaded with screen-space derivatives (no extra vertices). Shoreline
  foam and shallow tint come from a coast-proximity texture computed once from the island
  height functions.
- **Draw calls:** about 28 in overview (one terrain and one merged landmark per island,
  one mesh for every window, instanced trees, rocks, buoys and birds, one cloud mesh).
- **DPR clamped to 1.5.** MSAA on for crisp low-poly edges.
- **Shader warm-up:** `renderer.compileAsync` on both scenes and the trail scene, then two
  frames are drawn before the loader lifts.

## Devices and accessibility

- **3D only when** the pointer is fine, the viewport is at least 1024 px wide and WebGL2
  works. Decided once at load: narrowing a desktop window later keeps the 3D page.
  `?3d` forces the experience, `?lite` forces the static page.
- **The 3D chunk is a dynamic import.** Phones download about 156 KB in total.
- **All island content is prerendered into `index.html`** by a small Vite plugin that reads
  `site.ts`. Crawlers and screen readers get it without JavaScript or WebGL, on mobile too.
  Its duplicate links are `tabindex="-1"` because the visible UI has the same links.
- **Reduced motion:** camera moves become 150 ms fade cuts, idle animation (water, trees,
  boats, birds, twinkle) freezes, the trail is off (portrait A only), Lenis is off and the
  scroll timeline snaps between two states (day map, night portrait) at 45% with a fade.

## Design

- **Direction:** an archipelago chart. The scene carries the color. The chrome is quiet ink
  navy (`#0c1630`, the night sky of act 3) with one warm accent, the lamplight amber of the
  island windows (`#ffc56b`).
- **Type:** Big Shoulders Display 800/900 (condensed, signage-like) for the name and titles,
  Instrument Sans for text. Latin subsets, self-hosted woff2, about 90 KB together.
- **Placeholder portraits** are generated locally (`scripts/gen-placeholders.py`): one soft
  shaded bust and one duotone halftone print, from a single shared alpha mask, so they align
  pixel for pixel.

## Process

- **Skills:** `webapp-testing` from `anthropics/skills` is installed in `.claude/skills/`.
  Its reconnaissance-then-action pattern is used with Node Playwright (already a dev
  dependency) instead of the Python bindings. `frontend-design` was already installed
  globally and guided the design plan.
- **Verification** runs headless Chromium with `--use-angle=gl`, which renders on the
  machine's GPU (Intel UHD Graphics, Comet Lake-H, here) instead of the SwiftShader software rasterizer.
- **Commits:** acts 1 to 3 share the render loop, atmosphere and timeline, so they were
  built together. The history still has one commit per phase, using intermediate versions
  of `Experience.tsx` and `Renderer.tsx` so each commit builds.
