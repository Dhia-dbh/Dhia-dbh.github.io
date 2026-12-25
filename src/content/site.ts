/**
 * All site content lives here. Facts come from the CV, the GitHub profile README and the
 * EEG challenge write-up. House style (from the CV repo): no semicolons and no long dashes
 * in visible text, plain hyphens in date ranges.
 *
 * The islands are teasers, not a copy of the CV: a few lines each, impact first, with the
 * CV one click away. The site is aimed at product and software employers.
 *
 * This file must stay free of browser or Three.js imports: vite.config.ts also imports it
 * to prerender the crawlable, screen-reader friendly copy into index.html.
 */

export type LandmarkKind =
  'university' | 'observatory' | 'office' | 'antenna' | 'workshop' | 'servers' | 'books';

export interface Link {
  label: string;
  href: string;
  /** Short hint shown under the links, for example which tab to open. */
  note?: string;
}

export interface ContentBlock {
  heading?: string;
  meta?: string;
  /** Bullet points. */
  items?: string[];
  /** Short chips, used for tool lists. */
  tags?: string[];
}

/** One image of an island's slideshow. Put files in public/islands/<island id>/. */
export interface Slide {
  src: string;
  alt: string;
  caption?: string;
}

export interface CameraView {
  /** Horizontal angle around the island in degrees, 0 looks from the south (+z). */
  azimuth: number;
  /** Vertical angle above the horizon in degrees. */
  elevation: number;
  /** Distance from the island centre in world units. */
  distance: number;
}

export interface Island {
  id: string;
  /** Navbar label, keep it to one short word. */
  navLabel: string;
  /** Label shown on hover over the map. */
  mapLabel: string;
  title: string;
  /**
   * The one result a recruiter should take away, shown in amber right under the title, also
   * in the phone's peeking sheet. Lead with a number.
   */
  hook: string;
  org?: string;
  location?: string;
  period: string;
  summary: string;
  blocks: ContentBlock[];
  links?: Link[];
  /** Image slideshow at the top of the card. Hidden when empty. */
  gallery?: Slide[];
  /** URL of a LinkedIn post about this part of the story, shown top right. Hidden when empty. */
  linkedinPost?: string;
  /** Shows a button to the project demos (see `projects` below). */
  demosLink?: string;
  /** Flag on the landmark's flagpole. */
  flag?: 'tn' | 'de';
  /** Image on the landmark's signboard (path in public/). */
  sign?: string;
  /** Procedural generation and placement. */
  landmark: LandmarkKind;
  seed: number;
  position: [x: number, z: number];
  radius: number;
  camera: CameraView;
}

/**
 * One project of the demos carousel: a planet with a preview window. Prepare the files with
 * scripts/project-clip.sh, which writes public/projects/<id>.mp4 and <id>.jpg.
 */
export interface Project {
  id: string;
  /** Label in the carousel's picker, keep it short. */
  navLabel: string;
  title: string;
  /** What it is and what it is built with. */
  meta: string;
  /** One or two short lines. `\n` starts a new line. */
  description: string;
  /** 'video' plays the clip (muted, looped, 10 s at most), 'image' shows the still. */
  preview: 'video' | 'image';
  video?: string;
  /** The still: shown when `preview` is 'image', and before the clip plays. */
  image: string;
  /** Describes the still or the clip for screen readers. */
  alt: string;
  /** Where people can use it: the live site, or the download when there is none. */
  live: Link;
  repo: string;
  planet: Planet;
}

/** The project's planet or 3D logo. 'rocky' is a plain planet that takes any color. */
export type Planet =
  | { kind: 'tomato' }
  | { kind: 'ko' }
  | { kind: 'gnome' }
  | { kind: 'dachshund' }
  | { kind: 'rocky'; color: string };

export const profile = {
  name: 'Dhia Ben Hamouda',
  /** Split used by the large name behind the portrait. */
  nameLines: ['Dhia', 'Ben Hamouda'],
  role: 'Software Engineer',
  focus: 'full-stack products and applied AI',
  /** Words of the shooting stars around the portrait, in the order they follow each other. */
  steps: ['Research', 'Build', 'Deploy'],
  /** Bottom-left of the portrait section. */
  tagline:
    'I design, build and ship software, from the first idea to the app people use every day.',
  /** Bottom-right of the portrait section. */
  status: 'Open to software, full-stack and AI product engineering roles, remote or in Europe.',
  summary:
    "I'm a full-stack and AI product engineer. I design, build and maintain software. A platform I built has run a call center's daily work for 1.5 years, and I bring an applied machine learning background to the products I build.",
  email: 'dhiabenhamouda.pro@gmail.com',
  links: {
    github: 'https://github.com/Dhia-dbh',
    linkedin: 'https://linkedin.com/in/dhiabenhamouda',
    cv: 'BenHamouda_Dhia-CV.pdf',
  },
  /**
   * Where the message form posts. FormSubmit emails each message to the address in the URL.
   * After the first message it sends an activation email, and once activated it offers a
   * random alias to use here instead of the address.
   */
  contactEndpoint: 'https://formsubmit.co/ajax/dhiabenhamouda.pro@gmail.com',
  /** Public URL (used for absolute Open Graph links when SITE_URL is not set). */
  siteUrl: 'https://dhia-dbh.github.io/',
} as const;

/**
 * Order here is the navbar and card order, aimed at product and software employers: shipped
 * work first. Positions run west to east in the same order, so the map reads like the navbar:
 * left to right on desktop (camera from the south), top to bottom on phones (camera from the east).
 */
export const islands: Island[] = [
  {
    id: 'work',
    navLabel: 'Work',
    mapLabel: 'Work',
    title: 'Work experience',
    hook: "A platform I built has run a call center's daily work for 1.5 years",
    org: 'RGR Call Center, Proxym Group and OZEOL',
    period: '2024 - 2026',
    summary: 'Software people rely on at work, from a call center platform to LLM and document AI.',
    blocks: [
      {
        heading: 'RGR Call Center, Italy',
        meta: 'Freelance Full-Stack Developer, 06/2024 - 09/2026, remote',
        items: [
          'Built its main platform in React, Tailwind CSS and Supabase, used daily by its agents and admins since 06/2025',
          'Ran maintenance and support after launch, from bug fixes and outages to change requests',
          'Started a v2 rebuild on my own initiative, tested end to end with pgTAP and Playwright',
        ],
      },
      {
        heading: 'Proxym Group',
        meta: 'Junior AI Engineer, 06/2025 - 08/2025, Sousse',
        items: [
          'LLM-as-a-Judge for SQL with LangChain and LangGraph, a reported 12% faster query runtime on 162 queries',
          'Credit decision support prototype with a FastAPI service and a React interface',
        ],
      },
      {
        heading: 'OZEOL',
        meta: 'AI Automation Engineer, 06/2024 - 09/2024, Sousse',
        items: ['OCR and NLP pipeline that cut document-processing time by about 50%'],
      },
    ],
    links: [{ label: 'OZEOL internship post', href: 'https://lnkd.in/p/eYr_R9-V' }],
    gallery: [
      {
        src: 'islands/work/rgr-admin.jpg',
        alt: 'Admin overview of the RGR Call Center platform: monthly appointments chart, appointments to review and operator ranking',
        caption: 'RGR Call Center, the v2 admin overview (demo data)',
      },
      {
        src: 'islands/work/rgr-agent.jpg',
        alt: "An agent's appointment list in the RGR Call Center platform, with a monthly chart and appointments to reschedule",
        caption: "An agent's appointments in v2 (demo data)",
      },
      {
        src: 'islands/work/proxym-office.jpg',
        alt: 'The Proxym Group office building',
        caption: 'Proxym Group, Sousse',
      },
      {
        src: 'islands/work/proxym-desk.jpg',
        alt: 'A laptop and monitor with code and a web app during the Proxym internship',
        caption: 'My desk at Proxym',
      },
      {
        src: 'islands/work/ozeol-team.jpg',
        alt: 'Dhia with the OZEOL team in front of a wall of flags',
        caption: 'With the OZEOL team',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/eDmxR5sP',
    landmark: 'office',
    seed: 23,
    position: [-52, 12],
    radius: 11,
    camera: { azimuth: 4, elevation: 24, distance: 48 },
  },
  {
    id: 'products',
    navLabel: 'Products',
    mapLabel: 'Products',
    title: 'Products I built',
    hook: '4 apps designed, built and released on my own, all open source',
    org: 'AI Session Tracking System, TwinKO, Pomdora and Casement',
    period: '2026',
    summary: 'Apps I took from the idea and the architecture to people using them.',
    blocks: [
      {
        heading: 'AI Session Tracking System',
        meta: 'GNOME extension, JavaScript',
        items: [
          'Tracks parallel Claude and Codex sessions so attention goes where it is needed. Increased productivity by 27%',
          'Tested on the most used Linux distributions and 10 GNOME versions',
        ],
      },
      {
        heading: 'TwinKO',
        meta: 'Android and desktop, Flutter',
        items: [
          'On-device duplicate photo cleaner, comparing photos with MobileNetV4 and DINOv2 embeddings on ONNX Runtime',
          'Test users cleared 3 GB of storage on average on their first day',
        ],
      },
      {
        heading: 'Pomdora',
        meta: 'Web app, Svelte and Supabase',
        items: [
          'Gamified focus timer with a live companion, a shop, offline mode and leaderboards with friends',
          "Adaptive breaks that follow the user's concentration as motivation and energy change",
        ],
      },
      {
        heading: 'Casement',
        meta: 'Desktop app for Windows, macOS and Linux, Electron',
        items: [
          'Turns any website into its own desktop app, all on one shared browser engine that updates itself',
          'About half the engine memory of nativefier with three apps open, 175 MB instead of 340 MB on Linux',
        ],
      },
    ],
    links: [
      {
        label: 'Session tracker',
        href: 'https://github.com/Dhia-dbh/gnome-claude-codex-sessions',
        note: 'The session tracker README has a demo video.',
      },
      { label: 'TwinKO', href: 'https://github.com/Dhia-dbh/twinko' },
      { label: 'Try Pomdora', href: 'https://pomdora.vercel.app' },
      { label: 'Casement', href: 'https://casement-app.vercel.app' },
    ],
    gallery: [
      {
        src: 'islands/products/session-tracker.jpg',
        alt: 'Session tracker menu listing Claude Code and Codex accounts with usage bars and the state of each session',
        caption: 'AI Session Tracking System in the GNOME top bar',
      },
      {
        src: 'islands/products/twinko.jpg',
        alt: 'TwinKO showing five near-identical mountain photos, two of them marked to keep',
        caption: 'TwinKO, keeping the best shots of one moment',
      },
      {
        src: 'islands/products/twinko-phone.jpg',
        alt: 'TwinKO on a phone, reviewing four photos of the same eclipse',
        caption: 'TwinKO on Android',
      },
      {
        src: 'islands/products/pomdora.jpg',
        alt: 'Pomdora focus timer with a pixel-art companion, an adaptive focus plan and daily stats',
        caption: 'Pomdora, live on Vercel',
      },
      {
        src: 'islands/products/casement.jpg',
        alt: 'Casement listing five websites as apps, with the status, memory and storage of each and an always-on switch',
        caption: 'Casement, every website app in one console',
      },
    ],
    demosLink: 'Watch the demos',
    landmark: 'servers',
    seed: 67,
    position: [-38, -30],
    radius: 10,
    camera: { azimuth: 0, elevation: 26, distance: 40 },
  },
  {
    id: 'eeg',
    navLabel: 'NeurIPS',
    mapLabel: 'NeurIPS competition',
    title: 'EEG Foundation Challenge',
    hook: 'Top 3%: 36th of 1,199 in a NeurIPS 2026 competition',
    org: 'NeurIPS 2026 Competition Track',
    period: '2025 - 2026',
    summary:
      "An international AI competition on decoding brain signals, with a track sponsored by Meta FAIR. I entered two years in a row, on my own, with a 4 GB laptop GPU and Kaggle's free cloud GPUs (kudos to Kaggle).",
    blocks: [
      {
        items: [
          'Ahead of several university lab teams, as a solo entrant',
          '0.813 balanced accuracy on people and sessions the model had never seen (chance is 0.33)',
          'Small, careful models beat much larger EEG foundation models',
        ],
      },
    ],
    links: [{ label: 'Official certificate', href: 'certificates/eeg-challenge-2026.pdf' }],
    gallery: [
      {
        src: 'islands/eeg/competition.jpg',
        alt: 'Codabench page of Neural Interfaces 2026, Track 2: BCI decoding',
        caption: 'Neural Interfaces 2026, Track 2: BCI decoding',
      },
      {
        src: 'islands/eeg/certificate.jpg',
        alt: 'Certificate of the EEG/EMG Foundation Challenge 2026: Dhia Ben Hamouda ranked 36th in Track 2, BCI decoding',
        caption: 'Official certificate: 36th in Track 2',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/eT6j7Uer',
    landmark: 'antenna',
    seed: 41,
    position: [-24, 30],
    radius: 11,
    camera: { azimuth: -10, elevation: 24, distance: 50 },
  },
  {
    id: 'research',
    navLabel: 'Germany',
    mapLabel: 'Internship in Germany',
    title: 'ML and AI Internship',
    hook: 'Selected for a DAAD scholarship: 6 months in a German university lab',
    org: 'TU Chemnitz, Measurement and Sensor Technology',
    location: 'Chemnitz, Germany',
    period: '02/2026 - 07/2026',
    summary:
      "My end-of-studies internship as a junior ML and AI engineer: teaching models to read a battery's charge from its impedance.",
    blocks: [
      {
        items: [
          'Models in PyTorch and scikit-learn that predict charge level with a 2.98% RMSE on battery cells never seen in training',
          'Explainable AI (SHAP, Grad-CAM) to show what drives each prediction',
          'Deployed the models, with inference served through an API',
        ],
      },
    ],
    gallery: [
      {
        src: 'islands/research/campus.jpg',
        alt: 'A modern TU Chemnitz building under a blue sky',
        caption: 'TU Chemnitz',
      },
      {
        src: 'islands/research/lab.jpg',
        alt: 'Dhia wearing blue laser safety goggles in the lab',
        caption: 'Safety first in the lab',
      },
      {
        src: 'islands/research/city.jpg',
        alt: 'Chemnitz buildings and a tram seen through a window',
        caption: 'A view over Chemnitz',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/eaRDHhHx',
    flag: 'de',
    sign: 'textures/sign-tuc-mst.png',
    landmark: 'observatory',
    seed: 53,
    position: [-4, -16],
    radius: 13,
    camera: { azimuth: -6, elevation: 20, distance: 40 },
  },
  {
    id: 'hackathons',
    navLabel: 'Hackathons',
    mapLabel: 'Hackathons',
    title: 'Hackathons',
    hook: '5 first prizes in 15+ hackathons',
    org: 'AI NIGHT, AI Wave, Code of Duty, A2SV and IEEEXtreme',
    period: '2021 - 2024',
    summary: 'Where I learned to build fast: working prototypes in 12 hours, pitched on stage.',
    blocks: [
      {
        items: [
          'AI NIGHT: 1st in all three challenges in one night, and three internship offers',
          '1st at AI Wave with a generative AI that runs social media accounts, and at Code of Duty with EducationAi',
          'A2SV: won the regional round and reached the Africa-wide semi-finals',
        ],
      },
    ],
    links: [
      { label: 'EducationAi', href: 'https://github.com/Dhia-dbh/EducationAi' },
      { label: 'All projects', href: 'https://github.com/Dhia-dbh' },
    ],
    gallery: [
      {
        src: 'islands/hackathons/ai-night-prize.jpg',
        alt: 'Dhia and his teammates on stage holding the AI NIGHT first prize check',
        caption: 'One of our three first prizes at AI NIGHT',
      },
      {
        src: 'islands/hackathons/ai-night-pitch.jpg',
        alt: 'Dhia pitching on stage for the ClassQuiz challenge at AI NIGHT',
        caption: 'Pitching for the ClassQuiz challenge at AI NIGHT',
      },
      {
        src: 'islands/hackathons/ai-wave-prize.jpg',
        alt: 'The P for Positivity team receiving the AI Wave prize check',
        caption: 'First prize at AI Wave',
      },
      {
        src: 'islands/hackathons/ai-wave-group.jpg',
        alt: 'All AI Wave participants in a group photo',
        caption: 'AI Wave, 2nd edition',
      },
      {
        src: 'islands/hackathons/ieeextreme-prize.jpg',
        alt: 'An IEEE envelope marked First Prize',
        caption: 'IEEEXtreme 2021, first at ISIMM',
      },
      {
        src: 'islands/hackathons/ieeextreme-team.jpg',
        alt: 'Dhia and two teammates holding IEEEXtreme certificates',
        caption: 'The IEEEXtreme 2021 team',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/e5xXAGYU',
    landmark: 'workshop',
    seed: 37,
    position: [12, 26],
    radius: 11,
    camera: { azimuth: -4, elevation: 20, distance: 37 },
  },
  {
    id: 'education',
    navLabel: 'Education',
    mapLabel: 'Education',
    title: 'Computer Science Engineering',
    hook: '1st of 57 in 2024, in the top 5% of my class every year',
    org: 'ISIMM, University of Monastir',
    location: 'Tunisia',
    period: '09/2021 - 10/2026',
    summary: 'A five-year software engineering degree, finished with the highest honors.',
    blocks: [
      {
        items: [
          "Software engineering specialisation, comparable to a German Master's degree",
          'Highest honors (Mention Excellent)',
          'Thesis on machine learning for batteries at TU Chemnitz, graded 18/20',
        ],
      },
    ],
    gallery: [
      {
        src: 'islands/education/graduation.jpg',
        alt: 'Dhia smiling in his graduation gown and ISIMM stole',
        caption: 'Graduation day, 2026',
      },
      {
        src: 'islands/education/graduation-friends.jpg',
        alt: 'Dhia in his graduation gown with six friends in the ISIMM courtyard',
        caption: 'With friends from ISIMM',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/en4FpSr2',
    flag: 'tn',
    landmark: 'university',
    seed: 11,
    position: [30, -28],
    radius: 12,
    camera: { azimuth: 8, elevation: 24, distance: 44 },
  },
  {
    id: 'skills',
    navLabel: 'Skills',
    mapLabel: 'Skills',
    title: 'Tech stack',
    hook: 'TypeScript, React and Supabase for products, Python and PyTorch for AI',
    org: 'Tools I use day to day',
    period: 'As of 2026',
    summary: 'From the interface and the database to the models behind them.',
    blocks: [
      {
        heading: 'Product engineering',
        tags: [
          'TypeScript',
          'React',
          'Tailwind CSS',
          'Svelte',
          'Supabase',
          'PostgreSQL',
          'FastAPI',
          'Node.js',
          'Flutter',
        ],
      },
      {
        heading: 'AI and ML',
        tags: [
          'Python',
          'PyTorch',
          'scikit-learn',
          'Hugging Face',
          'ONNX Runtime',
          'LangChain',
          'LangGraph',
          'SHAP',
        ],
      },
      {
        heading: 'Testing and delivery',
        tags: ['Playwright', 'Vitest', 'pgTAP', 'Docker', 'AWS', 'Vercel', 'GitHub Actions'],
      },
      {
        heading: 'Agentic development',
        items: ['Claude Code and Codex, under my own review and tests'],
      },
      {
        heading: 'Languages',
        tags: ['Arabic', 'English C1', 'French B2', 'German B1'],
      },
    ],
    links: [
      {
        label: 'English C1 certificate',
        href: 'certificates/onset-english-c1.pdf',
        note: 'English C1 or higher on the onSET test (April 2025, 85%). The certificate carries its verification code.',
      },
    ],
    landmark: 'books',
    seed: 79,
    position: [48, 8],
    radius: 11,
    camera: { azimuth: 6, elevation: 26, distance: 44 },
  },
];

/** Heading and navbar label of the carousel. */
export const demos = { title: 'Project demos', navLabel: 'Demos' };

/** The carousel's projects, in order. The first one opens it. */
export const projects: Project[] = [
  {
    id: 'pomdora',
    navLabel: 'Pomdora',
    title: 'Pomdora',
    meta: 'Web app, Svelte and Supabase',
    description: 'A focus buddy with a twist\nAdaptive session time to match your energy levels.',
    preview: 'video',
    video: 'projects/pomdora.mp4',
    image: 'projects/pomdora.jpg',
    alt: 'Pomdora: the tomato companion chases the cursor and bites it, gets thrown in the air and floats down on a parachute, while a focus session starts and its timer counts up',
    live: { label: 'Visit live app', href: 'https://pomdora.vercel.app' },
    repo: 'https://github.com/Dhia-dbh/pomdora',
    planet: { kind: 'tomato' },
  },
  {
    id: 'twinko',
    navLabel: 'TwinKO',
    title: 'TwinKO',
    meta: 'Android and desktop app, Flutter and ONNX Runtime',
    description:
      'Free up space on your phone or in old backups\nFinds the lookalike photos, you keep the best.',
    preview: 'video',
    video: 'projects/twinko.mp4',
    image: 'projects/twinko.jpg',
    alt: 'TwinKO: 30 photos are scanned, 8 groups of look-alikes are found, and one tap keeps the best photo of a group',
    // starts with the tour, https://twinko.vercel.app/#try opens its demo directly
    live: { label: 'Visit live site', href: 'https://twinko.vercel.app' },
    repo: 'https://github.com/Dhia-dbh/twinko',
    planet: { kind: 'ko' },
  },
  {
    id: 'session-tracker',
    navLabel: 'Session tracker',
    title: 'AI Session Tracking System',
    meta: 'GNOME extension, JavaScript',
    description:
      'Get more done with multiple AI sessions across providers. See at a glance which one needs you.',
    preview: 'video',
    video: 'projects/session-tracker.mp4',
    image: 'projects/session-tracker.jpg',
    alt: 'The GNOME top bar: the menu lists each account and its limits, a light blinks red when a session asks for permission, then turns green',
    live: {
      label: 'Get the extension',
      href: 'https://github.com/Dhia-dbh/gnome-claude-codex-sessions/releases/latest',
    },
    repo: 'https://github.com/Dhia-dbh/gnome-claude-codex-sessions',
    planet: { kind: 'gnome' },
  },
  {
    id: 'casement',
    navLabel: 'Casement',
    title: 'Casement',
    meta: 'Desktop app for Windows, macOS and Linux, Electron',
    description:
      'Turn any website into its own app\nStop digging for WhatsApp among your browser tabs.',
    preview: 'video',
    video: 'projects/casement.mp4',
    image: 'projects/casement.jpg',
    alt: "Casement's website is a game: the dog's neck stretches past 40 browser tabs to sniff out WhatsApp, then WhatsApp leaves the browser, becomes its own app and is found again 64% faster",
    // the page is a game: the dog on it sniffs out WhatsApp among the tabs
    live: { label: 'Visit live site', href: 'https://casement-app.vercel.app' },
    repo: 'https://github.com/Dhia-dbh/casement',
    planet: { kind: 'dachshund' },
  },
];

export const loaderPhrases = [
  'Charting the islands…',
  'Raising the tide…',
  'Planting the palms…',
  'Waiting for nightfall…',
  'Polishing the stars…',
];

export const seo = {
  title: 'Dhia Ben Hamouda, software engineer for full-stack products and applied AI',
  description:
    'Dhia Ben Hamouda, full-stack and AI product engineer. Built a call center platform in daily use for 1.5 years, released four open-source apps and finished top 3% in the NeurIPS EEG Foundation Challenge.',
  ogImage: 'og-image.jpg',
  ogImageAlt:
    'Dhia Ben Hamouda, software engineer, with three key results beside a map of seven low-poly islands',
  /** Photo of the person in the structured data (path in public/). */
  photo: 'portrait/portrait-a.webp',
  /**
   * Google Search Console verification token (the content of its HTML-tag method). Leave
   * empty to skip the tag. See "Search engines and crawlers" in the README.
   */
  googleSiteVerification: '5nG_l0Kf6YKHG2RTfzyS8Li3Su0h7FnleAMVbebdno8',
  /**
   * Facts for the schema.org Person that search engines read as structured data. Not shown
   * on the page, so keep them in line with the islands above.
   */
  person: {
    givenName: 'Dhia',
    familyName: 'Ben Hamouda',
    jobTitle: 'Software Engineer',
    alumniOf: [
      {
        name: 'Higher Institute of Computer Science and Mathematics of Monastir (ISIMM)',
        alternateName: 'ISIMM',
        parent: 'University of Monastir',
      },
      {
        name: 'Chemnitz University of Technology',
        alternateName: 'TU Chemnitz',
        url: 'https://www.tu-chemnitz.de/',
      },
    ],
    knowsAbout: [
      'Software engineering',
      'Full-stack development',
      'Product engineering',
      'Web applications',
      'End-to-end testing',
      'Machine learning',
      'Deep learning',
      'Large language models',
      'LLM evaluation',
      'AI agents',
      'Natural language processing',
      'Workflow automation',
      'Explainable AI',
      'Electroencephalography (EEG)',
      'Brain-computer interfaces',
      'TypeScript',
      'React',
      'Tailwind CSS',
      'Svelte',
      'Supabase',
      'PostgreSQL',
      'FastAPI',
      'Node.js',
      'Flutter',
      'Python',
      'PyTorch',
      'scikit-learn',
      'Hugging Face',
      'ONNX Runtime',
      'LangChain',
      'LangGraph',
      'Playwright',
      'Docker',
      'AWS',
    ],
    languages: ['Arabic', 'English', 'French', 'German'],
    awards: [
      'EEG Foundation Challenge 2026 (NeurIPS Brain and Body Workshop): 36th of 1,199 participants',
      'DAAD KOSPIE scholarship, 2026',
      'Highest honors (Mention Excellent), engineering degree, ISIMM',
      '1st of 57 in class, ISIMM, 2024',
      'AI NIGHT: 1st prize in all three challenges',
      '1st prize, AI Wave hackathon',
      '1st prize, Code of Duty hackathon',
      'A2SV hackathon: regional winner and Africa-wide semi-finalist',
    ],
  },
};
