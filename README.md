# Dhia Ben Hamouda, portfolio

A single-page portfolio told as a short journey: a low-poly archipelago by day (one island
per part of the CV), nightfall and a climb through the clouds as you scroll, a solar system
where every planet carries the demo of a project, a portrait with a liquid cursor reveal
with three shooting stars around it, then a plain contact page.

Vite, React, TypeScript, React Three Fiber, drei, Three.js, GSAP ScrollTrigger and Lenis.
Phones and tablets get the 3D map with a bottom navbar instead of the scroll story. Browsers
without WebGL2 get a lightweight static page and never download the 3D code.

## Run it

Requires Node 20 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
```

Useful URL flags:

| Flag      | Effect                                                   |
| --------- | -------------------------------------------------------- |
| `?debug`  | FPS, draw calls and triangle overlay, test hooks         |
| `?3d`     | Force the 3D experience (if WebGL2 exists)               |
| `?phone`  | Force the phone map                                      |
| `?lite`   | Force the static page                                    |

## Build, check, preview

```bash
npm run build        # type check + production build into dist/
npm run lint
npm run format:check
npm run preview      # serves dist/ on http://localhost:4173
```

End-to-end checks with screenshots (needs the preview server running and a Playwright
Chromium, install it once with `npx playwright install chromium`):

```bash
npm run verify       # writes screenshots/ and screenshots/report.json
```

To check one part only, name its sections: `node scripts/verify.mjs http://localhost:4173 demos phone`
(`map`, `story`, `demos`, `reduced`, `phone`, `lite`, `seo`). Sections can run side by side.
`node scripts/snap.mjs` takes quick screenshots at any point of the page, on any screen size.

## Deploy

The build is a static folder (`dist/`).

- **Vercel:** import the repo, framework preset "Vite". Build `npm run build`, output `dist`.
- **Netlify:** build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** `.github/workflows/deploy.yml` builds and deploys on every push to
  `main`. It reads the base path and public URL from the Pages settings, so the same
  workflow works for a user site (repo named `<user>.github.io`, served at the root) and a
  project site (any repo name, served at `/<repo>/`). One-time setup: push the repo to
  GitHub, then under Settings, Pages, set Source to "GitHub Actions".

  To build for a project site by hand: `BASE_PATH=/<repo>/ SITE_URL=https://<user>.github.io/<repo>/ npm run build`.

Outside the Pages workflow, set `profile.siteUrl` in `src/content/site.ts` to the public URL
so the Open Graph image, canonical and sitemap links point to the right site.

## Search engines and crawlers

The build writes everything crawlers need, generated from `src/content/site.ts`, so there is
nothing to keep in sync by hand:

- **`index.html`**: title, description, Open Graph and Twitter tags, a canonical URL, a
  `robots` meta tag that allows full snippets and large image previews, schema.org
  structured data (JSON-LD: `WebSite`, `ProfilePage` and `Person` with education, skills,
  languages, awards and links), and a plain-HTML copy of every island with its links and
  photo descriptions, readable without JavaScript or WebGL.
- **`robots.txt`**: allows every crawler, AI crawlers included, and points to the sitemap.
- **`sitemap.xml`**: the page with its images, the CV and the certificate PDF.
- **`llms.txt`**: a Markdown copy of the site for AI assistants ([llmstxt.org](https://llmstxt.org)).

The structured data's extra facts (school names, skills, awards) live in `seo.person` in
`site.ts`. Keep them in line with the islands when the content changes.

One-time steps only you can do, as they need your accounts:

1. **Google Search Console** ([search.google.com/search-console](https://search.google.com/search-console)):
   add a URL-prefix property for `https://dhia-dbh.github.io/`, choose the "HTML tag"
   method, and copy the `content` value into `seo.googleSiteVerification` in `site.ts`.
   Push, wait for the deploy, then click Verify. Under Sitemaps, submit `sitemap.xml`, and
   use URL Inspection, "Request indexing" on the home page.
2. **Bing Webmaster Tools** ([bing.com/webmasters](https://www.bing.com/webmasters)): import
   the site from Search Console. Bing also feeds DuckDuckGo, Yahoo and ChatGPT search.
3. **Links to the site** are what get it found and ranked: put the URL in the LinkedIn
   "Website" field and Contact info, the GitHub profile (Website field and the profile
   README of `Dhia-dbh/Dhia-dbh`), the CV header, and Kaggle or Codabench profiles.
4. **Check the result** with Google's [Rich Results Test](https://search.google.com/test/rich-results)
   and the [Schema Markup Validator](https://validator.schema.org/), and preview link cards
   with LinkedIn's [Post Inspector](https://www.linkedin.com/post-inspector/).

## Swap in your real photos

1. Prepare two PNGs with transparent backgrounds, **identical canvas size and framing**
   (the shader blends them pixel for pixel). The placeholders are 1000 x 1250 (4:5), head
   and shoulders, shoulders touching the bottom edge, head in the upper third.
   - `portrait-a.webp` is shown by default.
   - `portrait-b.webp` appears under the cursor trail.
2. Compress them (for example with [Squoosh](https://squoosh.app) or `oxipng`). Aim for
   under 400 KB each.
3. Replace `public/portrait/portrait-a.webp` and `public/portrait/portrait-b.webp` (WebP
   keeps transparency at a fraction of PNG's size, for example with Pillow:
   `Image.open('me.png').save('portrait-a.webp', quality=88, method=6)`). Nothing else is
   required. The aspect ratio is read from `portrait-a.webp`.
4. Optional: `trail.portraitHeight` in `src/config/theme.ts` sets the portrait height as a
   share of the viewport (default 0.9).

## Edit content

Everything you can read on the site lives in **`src/content/site.ts`**:

- `profile`: name, role, tagline and status (act 3 corners), summary (act 4), email and
  links (GitHub, LinkedIn, CV).
- `islands`: per island the navbar label, hover label, title, period, summary, blocks of
  bullets or tags, optional links, the slideshow (`gallery`), a `linkedinPost`, the flag
  and signboard image, the landmark kind, the generation seed, map position, radius and
  the focused camera view (`azimuth`, `elevation`, `distance`).
- `projects`: the demos carousel, see [Project demos](#project-demos).
- `profile.contactEndpoint`: where the message form posts (FormSubmit, see the comment there).
- `loaderPhrases` and `seo` (title, description, Open Graph image, structured data facts).

The same file feeds the crawlable copy prerendered into `index.html` and the crawler files
(see [Search engines and crawlers](#search-engines-and-crawlers)), so there is
nothing else to update. Changing a `seed` regenerates that island's shape.

The CV download is `public/cv.pdf`. Rebuild it from the LaTeX source with
`npm run cv` (it strips the phone number).

## Add photos and a LinkedIn post to an island

1. Prepare the images with `python3 scripts/gen-gallery.py public/islands/<island id> <photos>`
   (for example `public/islands/eeg`). It frames each one to the slideshow's 16:10 shape
   (tall photos are shown whole over a blurred copy), resizes it, and removes all metadata,
   including the GPS location phones store in photos. The file name becomes `<name>.jpg`.
2. In `src/content/site.ts`, fill that island's `gallery`:

   ```ts
   gallery: [
     { src: 'islands/eeg/leaderboard.jpg', alt: 'Final leaderboard', caption: 'Top 4% in 2026' },
     { src: 'islands/eeg/setup.jpg', alt: 'My laptop training setup' },
   ],
   linkedinPost: 'https://www.linkedin.com/posts/...',
   ```

3. The slideshow and the "LinkedIn post" button appear on the card. Both fields are
   optional: leave them out (as Skills does) and the card simply has none.

## Project demos

The carousel shows `projects` in `src/content/site.ts`, in that order. Each one has a name, a
meta line, a description of one or two short lines (`\n` starts a new line), a preview, two
buttons and a planet.

**Video or image, per project:** set `preview` to `'video'` (the clip plays muted and loops
while its window is in front) or `'image'` (the still). The still also shows before the clip
plays, and for visitors who ask for less motion.

**Replace a preview or add a project** (needs `ffmpeg`):

```bash
scripts/project-clip.sh pomdora recording.mp4 12 8   # 8 seconds, starting at second 12
scripts/project-clip.sh pomdora screenshot.png       # a still only
```

It writes `public/projects/<id>.mp4` and `<id>.jpg` at 1280 x 720 without sound, and refuses
clips over 10 seconds. `STILL_AT=3` picks the second the still is taken from. For a new
project, add an entry to `projects` with the same id and `planet: { kind: 'rocky', color: '#5fae8b' }`
for a plain planet in any color. The orbit makes room by itself.

**Buttons:** `live` is the main one (label and address), `repo` the GitHub one. The GNOME
extension has no page to visit, so its button opens the latest release. Change `live` when
that changes.

The planets are in `src/experience/orbit/planets.ts`, their colors and the orbit under `orbit`
in `theme.ts`. After changing a planet, run `npm run stills -- http://localhost:4173 orbit` to
refresh the picture of the static page.

## Change colors and motion

Visual tuning lives in **`src/config/theme.ts`**:

- `palettes.day`, `palettes.dusk`, `palettes.night`: sky, sun, ambient light, fog, water,
  clouds, window glass, star and moon opacity. Values between them are interpolated.
- `celestial`: sun path and moon direction. `windowGlow`: lit window color.
- `islandsStyle` and `landmarkColors`: terrain, trees and landmark materials.
- `timeline`: when everything happens, in screens scrolled from the top of the page.
- `cameraPath`, `overviewView`, `camera`: the flight and the overview orbit limits. Keep the
  heights and pitches of `cameraPath` going up, `npm run verify` checks it.
- `orbitView`, `space`, `orbit`: the camera, sky, planets and orbit of the project demos.
- `shootingStars`: orbits, colors, speed and words' size of the stars around the portrait.
- `clouds`, `water`, `trail`: cloud layer, waves, liquid reveal parameters.

UI colors are CSS custom properties at the top of **`src/styles/global.css`** (`--ink`,
`--lamp`, `--text` and friends). Keep `ui` in `theme.ts` in sync if you change them.

## Regenerate assets

```bash
npm run placeholders   # portraits and cloud sprite (Python 3 with numpy and Pillow)
npm run og-image       # public/og-image.jpg from the live overview (preview server running)
npm run stills         # island and solar system pictures of the static page (same)
npm run cv             # public/cv.pdf from the LaTeX CV (latexmk)
python3 scripts/gen-sign.py <tu-chemnitz-logo.png> <mst-logo.png>   # research island sign
```

## Project layout

```
src/
  content/site.ts         all text, links, island layout and camera views
  content/seo.ts          crawlable HTML, structured data, robots.txt, sitemap, llms.txt
  config/theme.ts         palettes, timeline, camera path, clouds, water, trail
  lib/                    device check, state store, scroll timeline, orbit layout, noise
  ui/                     loader, static page, navbar, info card, demos carousel, contact page
  experience/
    Experience.tsx        canvas, stage and page layout
    Renderer.tsx          render loop (world + portrait pass), shader warm-up, stats
    camera/               camera rig state machine and flight path
    world/                island generator, landmarks, water, sky, atmosphere,
                          vegetation, clouds, boats and birds
    portrait/             trail simulation, liquid reveal and name pass
    orbit/                solar system and planets of the project demos
    comets/               shooting stars around the portrait
scripts/                  verification, project clips, OG image, placeholders, CV build
```

## Notes

- Fonts: Big Shoulders Display and Instrument Sans, both SIL Open Font License, latin
  subsets in `src/assets/fonts`.
- Design and implementation decisions are listed in `DECISIONS.md`.
