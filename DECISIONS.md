# Decisions

Choices made while building the prototype, with the reason for each. Anything marked
**confirm** is an assumption you may want to change.

## Content (first version, see the December 2026 section for what changed)

- **Islands are teasers, not the CV.** Each card has one line of summary, at most three
  bullets with the impact first, and the dates. The goal is to make a visitor want the CV,
  which is one click away in the top-right corner.
- **Seven islands:** Education (ISIMM), Industry (Proxym Group and OZEOL internships),
  Hackathons and side projects, EEG challenge, Research stay (TU Chemnitz), Skills, Research
  interests. The Projects island is labelled Hackathons because that is what it shows.
- **No Startup or Personal interests island.** Nothing in the CV, the GitHub profile README
  or the supporting documents mentions a startup or hobbies, and inventing them would put
  false claims on a recruiter-facing site.
- **The EEG challenge gets its own island.** It is the strongest single result (top 4% of
  1,199) and the clearest example of working well under constraints.
- **Facts from the motivation letter and the GitHub profile README, published with your
  approval:** the NeurIPS Brain and Body Workshop affiliation, the Meta FAIR sponsored track,
  "ahead of several university lab teams", the 4 GB laptop GPU with Kaggle's free GPUs, 15+
  hackathons, IEEEXtreme 2021, EducationAi and BtalaLos. No letter text is copied.
- **Hackathon details from your LinkedIn posts:** AI NIGHT (1st in all three challenges,
  three internship offers), AI Wave and A2SV (regional win, continental semi-finals). That
  makes 5 first prizes. Each card shows one LinkedIn post, top right (for Hackathons, the
  AI NIGHT ceremony). Other links sit at the bottom as small chips. The EEG card links to
  the official Codabench results, with a note to open the Sealed phase, not the warm-up. Why you stopped at the A2SV
  semi-finals is in the CV notes (`Hackathons_and_Competitions.md`), not on the site.
- **English certificate:** `public/certificates/onset-english-c1.pdf` is a redacted copy of
  your onSET certificate. The date of birth and the QR code are blanked out (the QR code
  links to the onSET check page with your birth date in the URL), and the page is flattened
  to an image so nothing remains underneath. Name, exam date, score, level and the
  verification code stay. The verification URL itself is not published for the same reason.
- **About me** follows your own words: a software engineer who enjoys building software,
  automating workflows and training AI models on EEG, interested in EEG research in medicine.
- **Status line:** "Open to software and AI engineering roles, and to EEG research in
  medicine", from the README badge ("Open to AI and Software Engineering roles") and your
  stated interest in medical EEG research.
- **Supervisors and referees are not named.** They are third parties. The site names the
  institutions only.
- **Slideshows** use your photos from five islands (Skills and Interests have none, and the
  fields are optional). `scripts/gen-gallery.py` frames them to 16:10 and strips all
  metadata: five of the phone photos carried GPS coordinates. Tall photos are shown whole
  over a blurred copy rather than cropped. The EEG leaderboard row was split into two lines
  so it stays readable at card size, with nothing removed. LinkedIn post links are optional
  and empty for now.
- **House style:** the CV repo's `CLAUDE.md` bans semicolons and long dashes in visible
  text. The site follows the same rule.

## December 2026: aimed at product and software employers

- **Audience.** The site now speaks to product and software employers first. PhD
  committees are out of scope for now. The headline, status line, SEO title and the
  schema.org job title follow the product CV (`base/jobs-product`): full-stack products and
  applied AI.
- **Islands, in navbar order:** Work, Products, EEG, ML, Hackathons, Education, Skills.
  Shipped work comes first. The Interests island is gone (research framing). Products took
  the server racks in the middle of the map and Skills took the tower of books. Map
  positions stay with their landmarks.
- **Work** leads with RGR Call Center (the client approved being named publicly). Its
  screenshots come from the v2 rebuild, which uses demo data only (the page itself says the
  companies, people and numbers are fictional), so no real client data is published.
- **Products:** AI Session Tracking System, TwinKO, Pomdora and Casement, with screenshots from their
  repos (TwinKO's home screen shows a local folder path, so its review screens are used)
  and a fresh capture of pomdora.vercel.app.
- **BtalaLos is no longer on the site.**
- **EEG rank is 36th of 1,199 (top 3%).** The proof is the official certificate
  (`public/certificates/eeg-challenge-2026.pdf`, no private data on it), which replaces the
  leaderboard screenshot and the Codabench link. The Codabench sealed table shows a
  different position, so linking it would contradict the site.
- **CV download** is built from the `base/jobs-product` branch by `scripts/build-cv.sh`,
  whatever branch is checked out in the CV repo.

- **Every island leads with a hook:** one amber line under the title with the result a
  recruiter should take away, a number first (`hook` in `site.ts`). It also fills the phone's
  peeking sheet, the desktop card, the list view and the crawler copy. The education hook
  uses top 5%, as in the CV.
- **Navbar names:** "NeurIPS" instead of "EEG" (recruiters know the conference, and the
  official certificate says the challenge ran as part of the NeurIPS 2026 Competition Track),
  "Germany" instead of "ML" for the TU Chemnitz internship, titled "ML and AI Internship"
  with the DAAD scholarship as its hook. "ML engineering in Germany" read like a job title
  and hid the scholarship and the stay abroad.
- **No tap flash:** `-webkit-tap-highlight-color: transparent` on the root. Keyboard focus
  rings are unchanged.

## Phones: the 3D map

- **Phones get the real 3D map** (`PhoneExperience`), without the desktop scroll story
  (no night, clouds or portrait act). Chosen over a static page because the site should
  stay interactive on phones.
- **Bottom navbar in thumb reach:** Map, one item per island, Contact. It scrolls sideways
  and keeps the active item centred. Tapping an item flies the camera there.
- **Islands open as a peeking sheet** (`PhoneSheet`): a grab handle, thumbnail, dates,
  title, organisation and a two-line summary, small enough that the whole island stays in
  view. The camera frames the island in the band between the title and the sheet, computed
  from the real screen height (`phoneFocusPose`). Swipe up, tap the sheet or press Details
  to expand it to almost the full screen (a strip of map stays visible so it reads as a
  popup). Swipe down to shrink it, and again to close it. Switching islands from the navbar
  or the arrows while it is expanded shrinks it first, then the camera flies
  (`goToIsland`), so the move is never hidden behind the sheet. Chosen over keeping the
  half-screen card with a lower camera, because the peek shows the island whole and the
  details stay one swipe away, the pattern people know from map apps.
- **Overview, framed for a tall screen:** the map is seen from the east, so its long axis
  runs down the screen, at the smallest distance that fits every island
  (`phoneOverviewPose`, refitted on rotation). One finger pans, two fingers pinch zoom
  towards the fingers, bounded to the archipelago, no rotation, so nobody gets lost. Islands
  can be tapped. Taps are detected by hand because the pan gesture swallows the browser's
  click.
- **Contact sheet:** portrait, summary, email, CV, the message form and a link to the list
  view.
- **Cost:** about 1.1 MB on first load (three.js and the world) instead of about 160 KB, and
  60 fps in the emulated Pixel 7 test on this machine's GPU. Real cheap Android phones may
  run slower, DPR stays clamped to 1.5.
- **Found on the way:** the island hover labels (drei `Html`) had a centring wrapper that
  caught the pointer, so a click right on a landmark was measured against the label and
  missed. The wrappers are now click-through, on desktop too.

## Lite page: the voyage

- **Browsers without WebGL2 (and `?lite`) get a vertical voyage:** the portrait and name,
  then each island as a still from the 3D scene followed by the same content as the desktop
  card (`IslandContent`, shared with `InfoCard`), linked by a dashed sea route. Island chips
  are fixed at the bottom, in thumb reach, and highlight the island in view. The message form
  and CV button close the page. The phone map's contact sheet links to it as the list view.
- **The stills** are rendered once on a desktop GPU by `npm run stills`
  (`scripts/island-stills.mjs`) into `public/islands/stills/`. Rerun it against
  `npm run preview` after changing an island or a landmark.
- **Slideshows accept swipes** on touch screens.

## Project demos: the solar system

- **One more climb.** The page already goes from day to night and up through the clouds, so
  the demos continue the same way: the sky darkens to space and each project is a planet
  around a low-poly sun.
- **The projects come before the name and photo** (Dhia's choice, December 2026), and the
  camera only ever goes up. A first version flew back down to the cloud sea for the portrait,
  which read as having skipped it. The planets sit just above the clouds, so they are in sight
  as soon as the camera breaks through.
- **Every stop is further out: sea, clouds, planets, open space.** Clouds and the moon were
  behind the portrait before, which made no sense above a solar system. The Milky Way with the
  islands as a constellation came next.
- **Three shooting stars circle the portrait: Research, Build, Deploy** (Dhia's choice). They
  share one orbit time, so they keep that order and never catch up. The orbits lean three ways.
  The near half of an orbit, where a star is biggest, passes in front of the portrait, the far
  half behind it and the name, which is what gives the picture depth (Dhia's idea). So the
  scene is drawn, then the portrait, then a layer with everything on a near half. A star
  changes layers at the ends of its orbit, a tail is cut there. In front the word hangs under
  its star, so it crosses the chest and never the face.
- **TwinKO and the session tracker have 3D logos, not planets**: Ko's face from the logo file
  and GNOME's foot from the logo's SVG outlines, both solid with rounded edges. Ko has a face
  on both sides. In front they turn all the way round, at the sides they wait facing forward,
  so a logo always arrives face first.
- **One curve for the whole flight.** Height, distance and pitch are monotone cubic curves over
  the scroll position (`lib/curve.ts`), so the speed never jumps and nothing overshoots. The
  spline before it eased in and out at every key, which made the climb pulse. The story takes
  5.9 screens of scrolling instead of 10.
- **The whole scene is drawn once behind the loader,** hidden parts too. Before, the planets
  and the portrait went to the graphics card when they first appeared, which cost a visible
  stutter in the middle of the climb.
- **Every planet says something about its project.** Pomdora is a tomato with a focus timer
  as its ring (8 of 12 blocks done). TwinKO is its own logo. The session tracker is GNOME's
  foot with three lights around it, one blinks because a session needs you. Casement is the
  dachshund from the game on its website, in the same coat and lime collar. He turns like the
  logos, starts side-on because his length is the joke, and wags harder in front.
- **The previews are HTML windows, not textures.** They hang under their planets, moved every
  frame from the planets' screen position. Text stays sharp, links and the video are real
  elements, and the browser decodes the video. The planet in front covers the sun, so the
  eclipse lights the middle of the screen, where the open window is.
- **The layout is solved from the window.** `lib/orbit.ts` first fits the window to the
  screen, then derives the orbit that puts the planets above the windows. It works for any
  number of projects.
- **Buttons, arrow keys, drag or swipe, the picker, or a click on a side window** turn the
  orbit, always the short way round. It never turns by itself: a demo should not leave while
  someone watches it.
- **Only the window in front plays.** Clips are muted, last 10 seconds at most and have a
  pause button. Nothing of the demos downloads on the map: pictures load once the visitor
  is through the clouds, a clip when it plays. With reduced motion the still stays until the
  visitor presses play.
- **On the phone map** the demos are a navbar item between the islands and Contact. The
  camera flies up while night falls, and comes back down to daylight. The page without WebGL
  shows the same windows in a row to swipe, under a picture of the solar system.
- **The Products card links to them** ("Watch the demos"), so nobody has to find them by
  scrolling.
- **confirm: the GNOME extension links to its latest GitHub release** instead of a live
  version. It had no public page in December 2026.
- **The clips:** Pomdora is recorded from the live app with a demo balance of 140 coins: the
  companion eats the cursor, gets thrown, comes down on its parachute, and the timer counts
  up. TwinKO is recorded from the demo on its live site, with that site's sample photos, in a
  window tall enough for the whole panel and its buttons. Still moments are cut out of both. The session tracker clip is a part of its existing demo video, with
  made-up accounts. Casement is recorded from the game on its live site, 8% faster to stay
  under 10 seconds.
- **Casement's numbers** (175 MB of engine memory against 340 MB) are the measurements on its
  website: Linux, December 2026, three apps open and signed out.

## Message form

- **The contact page has a message form instead of Selected work.** GitHub Pages has no
  server, and a GitHub secret cannot hide an API key from a static page (anything the
  browser uses ships in the public JavaScript). So the form posts to FormSubmit, which
  emails the message to you with the visitor's address as reply-to. No key is involved.
  A hidden honeypot field drops most bots. The first message triggers a one-time
  activation email from FormSubmit. If the service fails, the form shows your email
  address instead.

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
- **External links** always show a small arrow and tell screen readers "(opens in a new
  tab)". The top-right shortcut is a CV download button plus LinkedIn and GitHub icons, each
  with that arrow. Email and the CV download are not external, so they have no arrow.
- **Focus management:** the card announces itself through a polite live region. Esc or
  "Back to map" moves keyboard focus back to the navbar if it was inside the card.

## Scroll timeline

- **One GSAP timeline** drives the night ramp, the portrait fade and the DOM overlays. It is
  scrubbed from ScrollTrigger progress, so scrolling up reverses everything.
- **Camera path keyed in screens of scrolling** (`cameraPath` in `theme.ts`) and read directly
  from the scroll position each frame, on one smooth curve each for height, distance and pitch.
- **The camera starts pulling back early.** The overview looks down at the sea,
  so the sunset and the first stars would never be on screen if the camera held still until
  nightfall. The pull-back keeps the islands in the lower half of the frame so their windows can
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
- **The liquid is visible everywhere, not only over the portrait.** The first version only
  showed the reveal over the face, and the placeholder sweaters were the same navy in both
  images, so moving the mouse over most of the screen seemed to do nothing. Now the layer
  behind the portrait bends the name like water, turns the letters lamp amber and draws a
  faint moonlit sheen with a meniscus. Portrait B's placeholder prints its darkest tones
  violet so the reveal shows on the clothes too. The name sits above the head (the head
  only overlaps the bottom of the middle letters) and the moon moved up to clear it.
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
  night sky. Two groups: a dense bank on the flight path and the wide cloud sea it breaks out
  of.
- **No tone mapping** (`flat`), so palette hex values render as written.
- **No shadows and no bloom.** Additive glow sprites fake bloom around lamps and beacons.
  This keeps the frame cheap and the bundle small.
- **Landmarks tell the story:** the university is a neoclassical hall with a portico, wings
  and a copper dome. Flags (Tunisia on the university, Germany on the research lab) are
  drawn on a canvas and wave with a vertex shader. The research island has a signboard with
  the TU Chemnitz and MST lab logos (`scripts/gen-sign.py`), lit at night. On the
  Hackathons island two people hold a giant "1ST PRIZE" check while a third throws a trophy
  up and catches it. Landmarks declare anchor points for these props and clearings that
  keep trees out of the way (for example in front of the batteries).
- **Window lights switch on one by one:** each window has a random threshold on the night
  ramp. LEDs on the server racks and the battery gauges are always on.
- **Water** is flat-shaded with screen-space derivatives (no extra vertices). Shoreline
  foam and shallow tint come from a coast-proximity texture computed once from the island
  height functions.
- **Draw calls:** about 35 in overview (one terrain and one merged landmark per island,
  one mesh for every window, instanced trees, rocks, buoys and birds, one cloud mesh).
- **DPR clamped to 1.5.** MSAA on for crisp low-poly edges.
- **Shader warm-up:** `renderer.compileAsync` on both scenes and the trail scene, then two
  frames are drawn before the loader lifts.

## Devices and accessibility

- **Desktop story only when** the pointer is fine, the viewport is at least 1024 px wide
  and WebGL2 works. Phones and tablets get the phone map, no WebGL2 gets the lite page. Decided once at load: narrowing a desktop window later keeps the 3D page.
  `?3d` forces the desktop story, `?phone` the phone map, `?lite` the static page.
- **The 3D chunk is a dynamic import.** Phones download about 156 KB in total.
- **All island content is prerendered into `index.html`** by a small Vite plugin that reads
  `site.ts`. Crawlers and screen readers get it without JavaScript or WebGL, on mobile too.
  Its duplicate links are `tabindex="-1"` because the visible UI has the same links.
- **Crawlers get structured data, not just text.** The same plugin adds a canonical URL
  (`?3d`, `?lite` and `?debug` would otherwise look like separate pages), schema.org JSON-LD
  for the person behind the site, and writes `robots.txt`, `sitemap.xml` and `llms.txt`
  at build time so their absolute URLs follow `SITE_URL`. Every crawler is allowed, AI
  crawlers included: the site exists to be found. Photos are listed as links in the HTML
  copy and as image entries in the sitemap rather than as `<img>`, so the 3D page does not
  download all 17 on load.
- **Reduced motion:** camera moves become 150 ms fade cuts, idle animation (water, trees,
  boats, birds, twinkle) freezes, the trail is off (portrait A only), Lenis is off and the
  scroll timeline snaps between its stops (day map, demos, night portrait) with a fade.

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
