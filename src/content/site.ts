/**
 * All site content lives here. Facts come from the CV, the GitHub profile README and the
 * EEG challenge write-up. House style (from the CV repo): no semicolons and no long dashes
 * in visible text, plain hyphens in date ranges.
 *
 * The islands are teasers, not a copy of the CV: a few lines each, impact first, with the
 * CV one click away.
 *
 * This file must stay free of browser or Three.js imports: vite.config.ts also imports it
 * to prerender the crawlable, screen-reader friendly copy into index.html.
 */

export type LandmarkKind =
  'university' | 'observatory' | 'office' | 'antenna' | 'workshop' | 'servers' | 'books';

export interface Link {
  label: string;
  href: string;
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
  org?: string;
  location?: string;
  period: string;
  summary: string;
  blocks: ContentBlock[];
  links?: Link[];
  /** Image slideshow at the top of the card. Hidden when empty. */
  gallery?: Slide[];
  /** URL of a LinkedIn post about this part of the story. Hidden when empty. */
  linkedinPost?: string;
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

export const profile = {
  name: 'Dhia Ben Hamouda',
  /** Split used by the large name behind the portrait. */
  nameLines: ['Dhia', 'Ben Hamouda'],
  role: 'Software Engineer',
  focus: 'AI, automation and EEG',
  /** Bottom-left of the portrait section. */
  tagline: 'I build software, automate workflows and train AI models on brain signals.',
  /** Bottom-right of the portrait section. */
  status: 'Open to software and AI engineering roles, and to EEG research in medicine.',
  summary:
    "I'm a software engineer who enjoys building software, automating workflows and training AI models on EEG. I'm especially interested in EEG research in the medical field.",
  email: 'dhiabenhamouda.pro@gmail.com',
  links: {
    github: 'https://github.com/Dhia-dbh',
    linkedin: 'https://linkedin.com/in/dhiabenhamouda',
    cv: 'cv.pdf',
  },
  /** Public URL (used for absolute Open Graph links when SITE_URL is not set). */
  siteUrl: 'https://dhia-dbh.github.io/',
} as const;

export const islands: Island[] = [
  {
    id: 'education',
    navLabel: 'Education',
    mapLabel: 'Education',
    title: 'Computer Science Engineering',
    org: 'ISIMM, University of Monastir',
    location: 'Tunisia',
    period: '09/2021 - 10/2026',
    summary: 'A five-year software engineering degree, finished with the highest honors.',
    blocks: [
      {
        items: [
          '1st of 57 in my class in 2024',
          'Highest honors (Mention Excellent), in the top 5% every year',
          'Thesis on machine learning for batteries, graded 18/20',
        ],
      },
    ],
    gallery: [],
    linkedinPost: '',
    flag: 'tn',
    landmark: 'university',
    seed: 11,
    position: [-52, 12],
    radius: 12,
    camera: { azimuth: 8, elevation: 24, distance: 44 },
  },
  {
    id: 'industry',
    navLabel: 'Industry',
    mapLabel: 'Industry',
    title: 'AI engineering internships',
    org: 'Proxym Group and OZEOL',
    location: 'Sousse, Tunisia',
    period: '2024 - 2025',
    summary: 'LLM and NLP prototypes taken from an idea to a service people used at work.',
    blocks: [
      {
        heading: 'Proxym Group',
        meta: 'Junior AI Engineer, 06/2025 - 08/2025',
        items: ['LLM-as-a-Judge for SQL, a reported 12% faster query runtime on 162 queries'],
      },
      {
        heading: 'OZEOL',
        meta: 'AI Automation Engineer, 06/2024 - 09/2024',
        items: ['OCR and NLP pipeline that cut document-processing time by about 50%'],
      },
    ],
    gallery: [],
    linkedinPost: '',
    landmark: 'office',
    seed: 23,
    position: [-24, 30],
    radius: 11,
    camera: { azimuth: 4, elevation: 24, distance: 48 },
  },
  {
    id: 'projects',
    navLabel: 'Hackathons',
    mapLabel: 'Hackathons',
    title: 'Hackathons and side projects',
    org: '15+ hackathons, 3 first prizes',
    period: '2022 - 2025',
    summary: 'I like building fast, from 12-hour prototypes to tools I use every day.',
    blocks: [
      {
        items: [
          '1st prize at AI NIGHT, AI Wave and Code of Duty, all in spring 2024',
          'EducationAi, built from scratch in under 12 hours, won Code of Duty',
          '1st at ISIMM in IEEEXtreme 2022',
        ],
      },
    ],
    links: [
      { label: 'EducationAi', href: 'https://github.com/Dhia-dbh/EducationAi' },
      { label: 'BtalaLos', href: 'https://github.com/Dhia-dbh/BtalaLos' },
      { label: 'All projects', href: 'https://github.com/Dhia-dbh' },
    ],
    gallery: [],
    linkedinPost: '',
    landmark: 'workshop',
    seed: 37,
    position: [12, 26],
    radius: 11,
    camera: { azimuth: -4, elevation: 20, distance: 37 },
  },
  {
    id: 'eeg',
    navLabel: 'EEG',
    mapLabel: 'EEG challenge',
    title: 'EEG Foundation Challenge',
    org: 'NeurIPS Brain and Body Workshop',
    period: '2025 - 2026',
    summary:
      "An international brain-computer interface competition, with a track sponsored by Meta FAIR. I entered two years in a row, on my own, with a 4 GB laptop GPU and Kaggle's free cloud GPUs (kudos to Kaggle).",
    blocks: [
      {
        items: [
          'Ranked 43rd of 1,199 participants in 2026 (top 4%), ahead of several university lab teams',
          '0.813 balanced accuracy on people and sessions the model had never seen (chance is 0.33)',
          'Small, careful models beat much larger EEG foundation models',
        ],
      },
    ],
    gallery: [],
    linkedinPost: '',
    landmark: 'antenna',
    seed: 41,
    position: [48, 8],
    radius: 11,
    camera: { azimuth: -10, elevation: 24, distance: 50 },
  },
  {
    id: 'research',
    navLabel: 'Research',
    mapLabel: 'Research stay',
    title: 'Research stay in Germany',
    org: 'TU Chemnitz, Measurement and Sensor Technology',
    location: 'Chemnitz, Germany',
    period: '02/2026 - 07/2026',
    summary:
      "Six months in a German lab on a DAAD scholarship, teaching models to read a battery's charge from its impedance.",
    blocks: [
      {
        items: [
          'Compared 5 data representations in one framework, testing on battery cells never seen in training',
          'Error down to 2.98 state-of-charge points',
          'Explained what the models rely on with SHAP and Grad-CAM',
        ],
      },
    ],
    gallery: [],
    linkedinPost: '',
    flag: 'de',
    sign: 'textures/sign-tuc-mst.png',
    landmark: 'observatory',
    seed: 53,
    position: [30, -28],
    radius: 13,
    camera: { azimuth: -6, elevation: 20, distance: 40 },
  },
  {
    id: 'skills',
    navLabel: 'Skills',
    mapLabel: 'Skills',
    title: 'Tech stack',
    org: 'Tools I use day to day',
    period: 'As of 2026',
    summary: 'From brain signals and model training to APIs, interfaces and the cloud.',
    blocks: [
      {
        heading: 'AI and data',
        tags: ['PyTorch', 'scikit-learn', 'MNE-Python', 'Hugging Face', 'LangChain', 'MLflow'],
      },
      {
        heading: 'Software',
        tags: ['Python', 'TypeScript', 'SQL', 'FastAPI', 'React', 'Docker', 'AWS'],
      },
      {
        heading: 'Languages',
        tags: ['Arabic', 'English C1', 'French B2', 'German B1'],
      },
    ],
    gallery: [],
    linkedinPost: '',
    landmark: 'servers',
    seed: 67,
    position: [-4, -16],
    radius: 10,
    camera: { azimuth: 0, elevation: 26, distance: 40 },
  },
  {
    id: 'interests',
    navLabel: 'Interests',
    mapLabel: 'Research interests',
    title: 'What I want to work on',
    org: 'Questions I keep coming back to',
    period: 'Next',
    summary: 'Most of all, EEG research that can help in medicine.',
    blocks: [
      {
        items: [
          'EEG decoding that works for people a model has never seen',
          'Small, reliable AI agents built on good design and evaluation, not scale',
          'Machine learning for batteries',
        ],
      },
    ],
    gallery: [],
    linkedinPost: '',
    landmark: 'books',
    seed: 79,
    position: [-38, -30],
    radius: 11,
    camera: { azimuth: 6, elevation: 26, distance: 44 },
  },
];

export const selectedWork: { title: string; context: string; year: string; note: string }[] = [
  {
    title: 'EEG Foundation Challenge',
    context: 'International competition',
    year: '2025 - 2026',
    note: 'Top 4% of 1,199, trained on a 4 GB laptop GPU and free Kaggle GPUs.',
  },
  {
    title: 'Battery charge from impedance',
    context: 'Thesis, TU Chemnitz',
    year: '2026',
    note: 'Five data representations compared on cells the models had never seen.',
  },
  {
    title: 'LLM-as-a-Judge for SQL',
    context: 'Proxym Group',
    year: '2025',
    note: 'A reported 12% faster query runtime.',
  },
  {
    title: 'Document automation',
    context: 'OZEOL',
    year: '2024',
    note: 'About 50% less document-processing time.',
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
  title: 'Dhia Ben Hamouda, software engineer',
  description:
    'Dhia Ben Hamouda, software engineer who builds software, automates workflows and trains AI models on EEG.',
  ogImage: 'og-image.jpg',
};
