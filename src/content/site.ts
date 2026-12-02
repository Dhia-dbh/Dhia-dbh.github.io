/**
 * All site content lives here. Text is taken from the CV and the thesis summary in the
 * LaTeX project. House style (from the CV repo): no semicolons and no long dashes in
 * visible text, plain hyphens in date ranges.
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
  role: 'Computer Science Engineer',
  focus: 'AI engineering and machine learning',
  /** Bottom-left of the portrait section. */
  tagline: 'EEG decoding, battery state estimation and LLM evaluation.',
  /** Bottom-right of the portrait section. */
  status:
    'Engineering degree with highest honors, 2026. Open to AI engineering roles and PhD positions.',
  summary:
    'I am a computer science engineer focused on machine learning and AI engineering. I graduated from ISIMM, University of Monastir, with highest honors in 2026, after a six-month research stay at TU Chemnitz funded by a DAAD KOSPIE scholarship, where I compared impedance spectroscopy representations for battery state-of-charge estimation. In industry internships I built LLM-as-a-Judge evaluation and multilingual document-processing pipelines, and in the EEG Foundation Challenge I ranked in the top 4% of 1,199 participants decoding brain-computer interface commands.',
  email: 'dhiabenhamouda.pro@gmail.com',
  links: {
    github: 'https://github.com/Dhia-dbh',
    linkedin: 'https://linkedin.com/in/dhiabenhamouda',
    cv: 'cv.pdf',
  },
  /** Public URL once deployed (used for absolute Open Graph links). */
  siteUrl: '#TODO',
} as const;

export const islands: Island[] = [
  {
    id: 'education',
    navLabel: 'Education',
    mapLabel: 'Education',
    title: 'Engineering Degree in Computer Science',
    org: 'ISIMM, University of Monastir',
    location: 'Monastir, Tunisia',
    period: '09/2021 - 10/2026',
    summary:
      "Diplôme National d'Ingénieur with a Software Engineering specialisation, comparable to a German Master's degree (Anabin).",
    blocks: [
      {
        items: [
          'Highest honors (Mention Excellent), consistently in the top 5%',
          'Ranked 1st of 57 students in 2024',
          'Engineering thesis on machine learning for battery state-of-charge estimation, graded 18/20 and defended in October 2026',
        ],
      },
      {
        heading: 'Selected coursework',
        tags: [
          'Mathematics of Neural Networks',
          'Image Processing and Pattern Recognition',
          'Stochastic Processes',
          'Combinatorial Optimisation',
          'Distributed Systems Modelling',
          'Cloud Computing and Virtualisation',
        ],
      },
    ],
    landmark: 'university',
    seed: 11,
    position: [-52, 12],
    radius: 12,
    camera: { azimuth: 8, elevation: 26, distance: 46 },
  },
  {
    id: 'industry',
    navLabel: 'Industry',
    mapLabel: 'Industry',
    title: 'AI engineering internships',
    org: 'Proxym Group and OZEOL.com',
    location: 'Sousse, Tunisia',
    period: '2024 - 2025',
    summary: 'Two internships taking LLM and NLP prototypes from an idea to a working service.',
    blocks: [
      {
        heading: 'Junior AI Engineer, Proxym Group',
        meta: '06/2025 - 08/2025',
        items: [
          'Built an LLM-as-a-Judge SQL evaluation prototype with a Performer-Judge workflow and evaluated 162 internal queries, with a reported 12% reduction in query runtime',
          'Prototyped human-reviewed credit decision support combining rule-guided ML and LLM reasoning, served through FastAPI and a React interface',
        ],
      },
      {
        heading: 'AI Automation Engineer, OZEOL.com',
        meta: '06/2024 - 09/2024',
        items: [
          'Reduced average document-processing time by about 50% by combining OCR, language detection and NLP classification for multilingual files',
          'Delivered document extraction and normalisation through a Flask API and React interface, with reported precision above 85% across PDF, Word, Excel and image inputs',
        ],
      },
    ],
    landmark: 'office',
    seed: 23,
    position: [-24, 30],
    radius: 11,
    camera: { azimuth: 4, elevation: 24, distance: 48 },
  },
  {
    id: 'projects',
    navLabel: 'Projects',
    mapLabel: 'Projects',
    title: 'Projects and hackathons',
    org: 'Academic and competition work',
    period: '2024 - 2025',
    summary: 'Cloud deployment, Arabic NLP and three hackathon wins in three months.',
    blocks: [
      {
        heading: 'AWS three-tier web application',
        meta: 'Academic project, 2025',
        items: [
          'Deployed Angular and Node.js on AWS with Auto Scaling, RDS MySQL and restricted inter-tier communication',
          'Automated EC2 setup and application startup with Bash, PM2 and systemd, and configured Nginx and internal load balancing',
        ],
      },
      {
        heading: 'Arabic ethical quotation classification',
        meta: 'Academic NLP project, 2024',
        items: [
          'Combined text normalisation and stemming with TF-IDF and bag-of-words features, then compared classical classifiers and an LSTM',
          'Analysed per-class errors with classification reports and confusion matrices',
        ],
      },
      {
        heading: 'Hackathon winner',
        meta: '03/2024 - 05/2024',
        items: [
          'Three first prizes: AI NIGHT (ARSII), AI Wave (GDG Sousse) and Code of Duty (GDSC EPI)',
        ],
      },
    ],
    links: [{ label: 'GitHub profile', href: 'https://github.com/Dhia-dbh' }],
    landmark: 'workshop',
    seed: 37,
    position: [12, 26],
    radius: 11,
    camera: { azimuth: -4, elevation: 26, distance: 47 },
  },
  {
    id: 'eeg',
    navLabel: 'EEG',
    mapLabel: 'EEG challenge',
    title: 'EEG Foundation Challenge',
    org: 'International competition, 2025 and 2026 editions',
    period: '2025 - 2026',
    summary:
      'Decoding brain-computer interface commands and reaction times from EEG, scored by the organizers on hidden data.',
    blocks: [
      {
        heading: '2026, BCI decoding',
        meta: '41-channel EEG',
        items: [
          'Ranked 43rd of 1,199 registered participants (top 4%)',
          '0.813 balanced accuracy on unseen sessions, against a chance level of 0.33',
          'Motor imagery, mental subtraction and word generation tasks',
          'Compact ensembles of EEGNet, ShallowConvNet, CNN-LSTM and CNN-Transformer models beat the LaBraM, EEGPT and CBraMod foundation models',
          'Euclidean alignment, session-wise BatchNorm, multi-dataset pretraining, test-time adaptation, pseudo-labelling and Riemannian tangent space features',
        ],
      },
      {
        heading: '2025, reaction-time decoding',
        meta: '129-channel high-density EEG, 10,500 trials',
        items: [
          'MNE-Python epoching with subject-level splits and memory-mapped PyTorch datasets',
          'MLP and multi-head channel-attention regressors',
        ],
      },
    ],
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
    title: 'Research Intern, Engineering Thesis',
    org: 'TU Chemnitz, Measurement and Sensor Technology',
    location: 'Chemnitz, Germany',
    period: '02/2026 - 07/2026',
    summary:
      'Machine learning for battery state-of-charge (SoC) estimation from electrochemical impedance spectroscopy (EIS), during a six-month research stay funded by a DAAD KOSPIE scholarship.',
    blocks: [
      {
        items: [
          'Built a shared framework comparing 5 EIS representations: raw spectra, characteristic points, equivalent circuit parameters, DRT and Gaussian-mixture DRT descriptors',
          'Leave-one-cell-out evaluation of conventional ML, MLP and CNN models, reaching an RMSE of 2.98 ± 1.01 SoC points',
          'Feature selection with A*-mRMR and conditional mutual information to keep inputs informative and compact',
          'Applied SHAP and Grad-CAM to identify influential features and spectral regions, then interpreted their physical meaning',
        ],
      },
      {
        heading: 'Thesis',
        meta: 'Defended October 2026',
        items: [
          'Comparative Analysis of Electrochemical Impedance Spectroscopy Representations for Machine-Learning-Based State-of-Charge Estimation of Lithium-Ion Batteries',
        ],
      },
    ],
    landmark: 'observatory',
    seed: 53,
    position: [30, -28],
    radius: 13,
    camera: { azimuth: -6, elevation: 26, distance: 46 },
  },
  {
    id: 'skills',
    navLabel: 'Skills',
    mapLabel: 'Skills',
    title: 'Tech stack',
    org: 'Tools I use day to day',
    period: 'As of 2026',
    summary: 'From signal processing and model training to APIs, interfaces and cloud deployment.',
    blocks: [
      {
        heading: 'ML and LLMs',
        tags: [
          'PyTorch',
          'scikit-learn',
          'CNN',
          'LSTM',
          'SHAP',
          'Grad-CAM',
          'LangChain',
          'Hugging Face',
          'LLM-as-a-Judge',
        ],
      },
      {
        heading: 'Programming and data',
        tags: ['Python', 'SQL', 'Java', 'JavaScript', 'TypeScript', 'NumPy', 'SciPy', 'Pandas'],
      },
      {
        heading: 'Backend and cloud',
        tags: [
          'FastAPI',
          'Flask',
          'Pydantic',
          'React',
          'Node.js',
          'PostgreSQL',
          'MySQL',
          'Docker',
          'AWS',
        ],
      },
      {
        heading: 'Signal and text processing',
        tags: ['EEG with MNE-Python', 'OCR with PaddleOCR', 'Arabic text preprocessing'],
      },
      {
        heading: 'Languages',
        tags: ['Arabic (native)', 'English (C1 or higher)', 'French (B2)', 'German (B1)'],
      },
      {
        heading: 'Certifications',
        items: [
          'DeepLearning.AI Deep Learning and NLP specializations',
          'NVIDIA Deep Learning Institute: deep learning, transformer NLP and predictive maintenance',
          'AWS Academy Cloud Foundations and Cloud Security Foundations',
          'Microsoft Azure AI Fundamentals (AI-900)',
        ],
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
    title: 'Research interests',
    org: 'Questions I keep coming back to',
    period: 'Next',
    summary: 'Directions that grew out of the thesis, the EEG challenge and my industry work.',
    blocks: [
      {
        items: [
          'EEG decoding that holds up on new sessions and on people a model has never seen',
          'Agentic AI: tool-augmented language-model systems and how to evaluate them',
          'Machine learning for batteries: state estimation across cells, temperatures and ageing',
          'Explainable AI: reading SHAP and Grad-CAM attributions as evidence of what a model relies on',
          'Intelligent automation of document and data workflows with human review',
        ],
      },
    ],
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
    note: 'Top 4% of 1,199 participants, 0.813 balanced accuracy on unseen BCI sessions.',
  },
  {
    title: 'EIS representations for battery SoC estimation',
    context: 'Engineering thesis, TU Chemnitz',
    year: '2026',
    note: 'Five representations compared under one leave-one-cell-out framework, RMSE 2.98 SoC points.',
  },
  {
    title: 'LLM-as-a-Judge SQL evaluation',
    context: 'Proxym Group',
    year: '2025',
    note: 'Performer-Judge workflow over 162 internal queries, reported 12% faster query runtime.',
  },
  {
    title: 'Multilingual document processing',
    context: 'OZEOL.com',
    year: '2024',
    note: 'OCR, language detection and NLP classification, about 50% faster processing.',
  },
  {
    title: 'AWS three-tier deployment',
    context: 'Academic project',
    year: '2025',
    note: 'Angular and Node.js with Auto Scaling, RDS MySQL and automated EC2 setup.',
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
  title: 'Dhia Ben Hamouda, AI engineering and machine learning',
  description:
    'Portfolio of Dhia Ben Hamouda, computer science engineer working on machine learning for EEG decoding, battery state estimation and LLM evaluation.',
  ogImage: 'og-image.jpg',
};
