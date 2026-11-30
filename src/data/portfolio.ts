export type SectionId = 'cv' | 'hobbies' | 'blog' | 'links';

export interface TimelineItem {
  period: string;
  role: string;
  org: string;
  accent: 'pink' | 'yellow' | 'cobalt';
  summary: string;
  tags: string[];
  towerId: 'cv-tower' | 'site-tower' | 'blog-tower';
}

export interface BlogPost {
  slug: string;
  date: string;
  tag: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string[];
}

export interface HobbyItem {
  title: string;
  tag: string;
  accent: 'pink' | 'yellow' | 'cobalt';
  description: string;
  linkedCellId: string;
}

export const LINKEDIN_URL = 'https://www.linkedin.com/in/fred-kuiv-ab9039249/';

export interface SideProjectItem {
  title: string;
  tag: string;
  period: string;
  summary: string;
}

export const SIDE_PROJECTS: SideProjectItem[] = [
  {
    title: 'City in Superposition (3D WebGL)',
    tag: 'SIDE PROJECT',
    period: '2026',
    summary:
      'Procedural PBR cyberpunk portfolio built in Three.js & Astro with dynamic Day/Night Blade Runner atmospheres and an interactive nanotech underworld.',
  },
  {
    title: 'Quantum Circuit Visualizer & Labs',
    tag: 'EXTRACURRICULAR',
    period: '2025 — 2026',
    summary:
      'Interactive experiments translating qubit interference, Bloch spheres, and quantum gates into tactile browser tools.',
  },
  {
    title: 'Student Dev & Creative Tech Builds',
    tag: 'EXTRACURRICULAR',
    period: '2023 — 2025',
    summary:
      'Hackathons, university engineering projects, and rapid web prototypes built alongside fellow students and designers.',
  },
];

export const CV_CONTENT = {
  kicker: 'OUT // CV & WORK',
  title: 'BUILDING AT 22',
  lead: 'Computer science student, product engineer, and creative technologist—building playful, high-craft interfaces at the intersection of systems engineering, physics, and graphic design.',
  timeline: [
    {
      period: '2025 — 2026',
      role: 'QUANTUM EXCHANGE',
      org: 'Exchange Semester · Quantum Computing',
      accent: 'pink',
      summary:
        'Studied quantum computing, superposition, entanglement, and quantum algorithms—rethinking how probability and state transitions can inspire interactive software.',
      tags: ['Quantum Computing', 'Linear Algebra', 'Qiskit'],
      towerId: 'site-tower',
    },
    {
      period: '2024 — NOW',
      role: 'PRODUCT ENGINEERING',
      org: 'Independent & Creative Web',
      accent: 'yellow',
      summary:
        'Designing and shipping fast Astro web apps, custom Three.js / GLSL shader experiences, and clean developer tools with strong architectural typography.',
      tags: ['TypeScript', 'Astro', 'Three.js / GLSL', 'Design Systems'],
      towerId: 'cv-tower',
    },
    {
      period: '2022 — 2024',
      role: 'SOFTWARE FOUNDATIONS',
      org: 'University & Full-Stack Builds',
      accent: 'cobalt',
      summary:
        'Built full-stack applications, data visualizations, and systems projects while exploring human-computer interaction and graphic design.',
      tags: ['Full-Stack', 'Systems', 'UI Architecture'],
      towerId: 'cv-tower',
    },
  ] as TimelineItem[],
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'quantum-computing-and-software',
    date: 'NOV 2026',
    tag: 'QUANTUM',
    readTime: '4 MIN READ',
    title: 'What learning quantum computing taught me about building software',
    excerpt:
      'An exchange semester studying qubits and superposition completely changed how I think about career paths and unfinished ideas.',
    body: [
      'When you are 22, most of your future skills do not exist as solid, completed milestones yet—they exist as overlapping possibilities. Studying quantum computing gave me the cleanest metaphor for that feeling: superposition.',
      'In this portfolio, the finished towers represent work I have already shipped, the cranes represent what I am actively constructing right now, and the shimmering pink wireframe houses are future skills hovering in superposition until I commit to collapsing them into reality.',
      'Treating a personal website like a living architectural model forces honesty. Instead of pretending everything is finished, you can show the scaffolding, the inputs feeding your curiosity, and the exact trajectory of how you are building yourself.',
    ],
  },
  {
    slug: 'why-a-22-year-olds-portfolio-should-be-half-built',
    date: 'OCT 2026',
    tag: 'DESIGN',
    readTime: '3 MIN READ',
    title: 'Why a 22-year-old’s portfolio should look half-built',
    excerpt:
      'Most personal sites pretend the author is a finished product. Showing the cranes, raw inputs, and time scrubber tells a truer story.',
    body: [
      'The best personal websites feel like stepping into someone’s studio mid-project. You can see what they are reading on the table, what half-finished prototype is sitting under the lamp, and where they are headed next.',
      'By splitting this site into two halves—the City above (what I build: CV & Blog) and the Idea Swarm below (what builds me: Books, Videos, Podcasts, Music, Hobbies)—every single piece of content connects into one continuous loop.',
      'And when someone just wants to read calmly, one click slides in crisp Warm Paper and clean typography with zero friction.',
    ],
  },
  {
    slug: 'cel-shading-and-ink-outlines-in-threejs',
    date: 'SEP 2026',
    tag: 'WEBGL',
    readTime: '5 MIN READ',
    title: 'Sharp architectural ink outlines and selective bloom in Three.js',
    excerpt:
      'How a 2-tone GLSL cel shader, volumetric instanced steel trusses, and HDR bloom thresholds turn WebGL into a living graphic print.',
    body: [
      'Photorealism on the web often looks muddy and weighs tens of megabytes. Architectural cel-shading paired with razor-sharp edge geometry, on the other hand, renders at native Retina sharpness in kilobytes.',
      'The secret to keeping Warm Paper faces crisp alongside glowing neon wireframes is selective bloom: keep all architectural surfaces below a 1.0 luminance ceiling, set the UnrealBloomPass threshold to 1.05, and only push explicit HDR emissives above it.',
    ],
  },
];

export const HOBBIES_LIST: HobbyItem[] = [
  {
    title: 'GLSL Shaders & Generative Art',
    tag: 'CREATIVE CODING',
    accent: 'pink',
    description:
      'Building custom WebGL shaders, particle self-assembly experiments, and stylized 3D worlds late at night.',
    linkedCellId: 'creative-coding-hobby',
  },
  {
    title: 'Quantum Computing & Frontier Physics',
    tag: 'SCIENCE',
    accent: 'cobalt',
    description:
      'Fascinated by quantum mechanics, molecular nanotechnology, and how microscopic rules create macroscopic structure.',
    linkedCellId: '3b1b-quantum',
  },
  {
    title: 'Deep-Tech Podcasts & Science Books',
    tag: 'CURIOSITY',
    accent: 'yellow',
    description:
      'Collecting talks, essays, and books on systems thinking, architecture, space, and engineering craft.',
    linkedCellId: 'dwarkesh-podcast',
  },
  {
    title: 'Synthesizers & Atmospheric Music',
    tag: 'SOUND',
    accent: 'pink',
    description:
      'Curating ambient electronic and modular synth soundtracks that pair with deep focus and design work.',
    linkedCellId: 'ambient-coding-playlist',
  },
];
