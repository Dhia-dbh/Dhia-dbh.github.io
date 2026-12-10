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
  /**
   * Where the message form posts. FormSubmit emails each message to the address in the URL.
   * After the first message it sends an activation email, and once activated it offers a
   * random alias to use here instead of the address.
   */
  contactEndpoint: 'https://formsubmit.co/ajax/dhiabenhamouda.pro@gmail.com',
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
    links: [{ label: 'OZEOL internship post', href: 'https://lnkd.in/p/eYr_R9-V' }],
    gallery: [
      {
        src: 'islands/industry/proxym-office.jpg',
        alt: 'The Proxym Group office building',
        caption: 'Proxym Group, Sousse',
      },
      {
        src: 'islands/industry/proxym-desk.jpg',
        alt: 'A laptop and monitor with code and a web app during the Proxym internship',
        caption: 'My desk at Proxym',
      },
      {
        src: 'islands/industry/ozeol-team.jpg',
        alt: 'Dhia with the OZEOL team in front of a wall of flags',
        caption: 'With the OZEOL team',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/eDmxR5sP',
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
    org: '15+ hackathons, 5 first prizes',
    period: '2022 - 2025',
    summary: 'I like building fast, from 12-hour prototypes to tools I use every day.',
    blocks: [
      {
        items: [
          'AI NIGHT: 1st in all three challenges in one night, and three internship offers',
          '1st at AI Wave with a generative AI that runs social media accounts, and at Code of Duty with EducationAi',
          'A2SV: won the regional round and reached the Africa-wide semi-finals',
          'BtalaLos, my own job-search app that tailors CVs and tracks applications',
        ],
      },
    ],
    links: [
      { label: 'EducationAi', href: 'https://github.com/Dhia-dbh/EducationAi' },
      { label: 'BtalaLos', href: 'https://github.com/Dhia-dbh/BtalaLos' },
      { label: 'All projects', href: 'https://github.com/Dhia-dbh' },
    ],
    gallery: [
      {
        src: 'islands/projects/ai-night-prize.jpg',
        alt: 'Dhia and his teammates on stage holding the AI NIGHT first prize check',
        caption: 'One of our three first prizes at AI NIGHT',
      },
      {
        src: 'islands/projects/ai-night-pitch.jpg',
        alt: 'Dhia pitching on stage for the ClassQuiz challenge at AI NIGHT',
        caption: 'Pitching for the ClassQuiz challenge at AI NIGHT',
      },
      {
        src: 'islands/projects/ai-wave-prize.jpg',
        alt: 'The P for Positivity team receiving the AI Wave prize check',
        caption: 'First prize at AI Wave',
      },
      {
        src: 'islands/projects/ai-wave-group.jpg',
        alt: 'All AI Wave participants in a group photo',
        caption: 'AI Wave, 2nd edition',
      },
      {
        src: 'islands/projects/ieeextreme-prize.jpg',
        alt: 'An IEEE envelope marked First Prize',
        caption: 'IEEEXtreme 2021, first at ISIMM',
      },
      {
        src: 'islands/projects/ieeextreme-team.jpg',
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
    links: [
      {
        label: 'Official results',
        href: 'https://www.codabench.org/competitions/17982/#/results-tab',
        note: 'On Codabench, open the Sealed phase: it is the final, official ranking. The warm-up phase does not count.',
      },
    ],
    gallery: [
      {
        src: 'islands/eeg/competition.jpg',
        alt: 'Codabench page of Neural Interfaces 2026, Track 2: BCI decoding',
        caption: 'Neural Interfaces 2026, Track 2: BCI decoding',
      },
      {
        src: 'islands/eeg/leaderboard.jpg',
        alt: 'Leaderboard row: rank 43, user Dhiadbh, score 0.813',
        caption: 'Final leaderboard: 43rd with 0.813',
      },
    ],
    linkedinPost: 'https://lnkd.in/p/eT6j7Uer',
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
      "My end-of-studies internship: six months in a German lab on a DAAD scholarship, teaching models to read a battery's charge from its impedance.",
    blocks: [
      {
        items: [
          'Compared 5 data representations in one framework, testing on battery cells never seen in training',
          'Error down to 2.98 state-of-charge points',
          'Explained what the models rely on with SHAP and Grad-CAM',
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
    links: [
      {
        label: 'English C1 certificate',
        href: 'certificates/onset-english-c1.pdf',
        note: 'English C1 or higher on the onSET test (April 2025, 85%). The certificate carries its verification code.',
      },
    ],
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
    links: [{ label: 'GitHub', href: 'https://github.com/Dhia-dbh' }],
    landmark: 'books',
    seed: 79,
    position: [-38, -30],
    radius: 11,
    camera: { azimuth: 6, elevation: 26, distance: 44 },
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
  title: 'Dhia Ben Hamouda, software and AI engineer',
  description:
    'Dhia Ben Hamouda, software and AI engineer. Top 4% in the NeurIPS EEG Foundation Challenge, open to AI engineering roles and a PhD in EEG research.',
  ogImage: 'og-image.jpg',
  ogImageAlt: 'A map of seven low-poly islands, one per chapter of Dhia Ben Hamouda’s story',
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
    jobTitle: 'Software and AI Engineer',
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
      'Machine learning',
      'Deep learning',
      'Electroencephalography (EEG)',
      'Brain-computer interfaces',
      'Large language models',
      'Natural language processing',
      'AI agents',
      'Workflow automation',
      'Battery state-of-charge estimation',
      'Electrochemical impedance spectroscopy',
      'Explainable AI',
      'PyTorch',
      'scikit-learn',
      'MNE-Python',
      'Hugging Face',
      'LangChain',
      'MLflow',
      'Python',
      'TypeScript',
      'SQL',
      'FastAPI',
      'React',
      'Docker',
      'AWS',
    ],
    languages: ['Arabic', 'English', 'French', 'German'],
    awards: [
      'EEG Foundation Challenge 2026 (NeurIPS Brain and Body Workshop): 43rd of 1,199 participants',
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
