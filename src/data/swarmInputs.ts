export type InputCategory =
  | 'BOOK'
  | 'YOUTUBE'
  | 'ARTICLE'
  | 'PODCAST'
  | 'MUSIC'
  | 'HOBBY';

export interface SwarmInputItem {
  id: string;
  category: InputCategory;
  year: number;
  title: string;
  source: string;
  fedInto: string;
  note: string;
  color: 'cobalt' | 'pink' | 'yellow' | 'paper';
  /** 3D position beneath the city platform */
  pos: [number, number, number];
  radius: number;
  featured?: boolean;
}

export const SWARM_INPUTS: SwarmInputItem[] = [
  {
    id: 'engines-of-creation',
    category: 'BOOK',
    year: 2025,
    title: 'ENGINES OF CREATION',
    source: 'K. Eric Drexler',
    fedInto: 'NANOTECH & CV SPIRE',
    note: 'The founding vision of molecular nanotechnology—how bottom-up self-assembly builds macro structures.',
    color: 'yellow',
    pos: [0.3, -3.55, 1.4],
    radius: 0.78,
    featured: true,
  },
  {
    id: '3b1b-quantum',
    category: 'YOUTUBE',
    year: 2025,
    title: 'BUT WHAT IS QUANTUM COMPUTING?',
    source: '3Blue1Brown',
    fedInto: 'QUANTUM EXCHANGE & SUPERPOSITION',
    note: 'Intuitive geometric look at state vectors, interference, and why quantum algorithms feel magical.',
    color: 'pink',
    pos: [-3.1, -3.4, 0.9],
    radius: 0.74,
    featured: true,
  },
  {
    id: 'nielsen-chuang',
    category: 'BOOK',
    year: 2025,
    title: 'QUANTUM COMPUTATION & INFO',
    source: 'Nielsen & Chuang',
    fedInto: 'AGE 22 // QUANTUM LAB',
    note: 'Exchange semester bible on qubits, entanglement, and thinking in probability amplitudes.',
    color: 'cobalt',
    pos: [-5.6, -3.2, 0.4],
    radius: 0.7,
    featured: true,
  },
  {
    id: 'dwarkesh-podcast',
    category: 'PODCAST',
    year: 2025,
    title: 'DEEP TECH & FRONTIER SCIENCE',
    source: 'Podcast Episodes',
    fedInto: 'FUTURE // SUPERPOSITION HOUSES',
    note: 'Long-form conversations with physicists, AI researchers, and builders shaping the next decade.',
    color: 'yellow',
    pos: [4.7, -3.35, 0.8],
    radius: 0.72,
    featured: true,
  },
  {
    id: 'web-as-a-place',
    category: 'ARTICLE',
    year: 2024,
    title: 'THE WEB AS A PLACE, NOT A FEED',
    source: 'Independent Web Essay',
    fedInto: 'BLOG // DISPATCH SQ',
    note: 'Why personal websites should feel like architectural spaces you step into rather than sterile templates.',
    color: 'cobalt',
    pos: [-1.45, -3.95, -0.7],
    radius: 0.64,
  },
  {
    id: 'veritasium-physics',
    category: 'YOUTUBE',
    year: 2024,
    title: 'PARALLEL WORLDS PROBABLY EXIST',
    source: 'Veritasium',
    fedInto: 'FUTURE // SUPERPOSITION HOUSES',
    note: 'Many-worlds interpretation & decoherence—sparked the idea of future skills hovering in superposition.',
    color: 'pink',
    pos: [2.35, -3.85, 0.5],
    radius: 0.66,
    featured: true,
  },
  {
    id: 'ambient-coding-playlist',
    category: 'MUSIC',
    year: 2024,
    title: 'LATE-NIGHT SYNTH & AMBIENT',
    source: 'Curated Soundtrack',
    fedInto: 'FLOW STATE & CREATIVE CODING',
    note: 'Modular synth records and atmospheric electronic albums that fuel late-night building sessions.',
    color: 'paper',
    pos: [-4.4, -4.35, -1.1],
    radius: 0.62,
  },
  {
    id: 'creative-coding-hobby',
    category: 'HOBBY',
    year: 2023,
    title: 'GLSL SHADERS & GENERATIVE ART',
    source: 'Personal Craft',
    fedInto: 'CITY VISUAL ENGINE',
    note: 'Playing with cel-shading, quantum shaders, and particle swarms just to see what the GPU can paint.',
    color: 'pink',
    pos: [6.2, -3.9, -0.5],
    radius: 0.62,
  },
  {
    id: 'thinking-in-systems',
    category: 'BOOK',
    year: 2022,
    title: 'THINKING IN SYSTEMS',
    source: 'Donella Meadows',
    fedInto: 'CV // ARCHITECTURE',
    note: 'Feedback loops, stocks, and flows—the direct inspiration for modeling this site as Inputs → Outputs.',
    color: 'cobalt',
    pos: [3.45, -4.5, -1.2],
    radius: 0.58,
  },
  {
    id: 'powers-of-ten-film',
    category: 'YOUTUBE',
    year: 2020,
    title: 'POWERS OF TEN (1977)',
    source: 'Charles & Ray Eames',
    fedInto: 'MACRO ↔ NANO ZOOM',
    note: 'Nine minutes that permanently rewired how I think about zoom, scale, and storytelling.',
    color: 'yellow',
    pos: [-6.6, -4.15, -0.8],
    radius: 0.56,
  },
  {
    id: 'bionic-architecture',
    category: 'ARTICLE',
    year: 2026,
    title: 'METABOLIST MEGASTRUCTURES',
    source: 'Architectural Review',
    fedInto: 'AGE 22 // SITE 02',
    note: 'Cities designed as living, modular organisms whose cells plug in and evolve over decades.',
    color: 'cobalt',
    pos: [-0.85, -4.7, 1.85],
    radius: 0.58,
  },
  {
    id: 'synth-podcast',
    category: 'PODCAST',
    year: 2023,
    title: 'DESIGN & HARDWARE STORIES',
    source: 'Podcast',
    fedInto: 'INTERACTIVE CONTROLS',
    note: 'Stories behind iconic industrial design, tactile instruments, and playful software.',
    color: 'pink',
    pos: [1.3, -4.75, -1.5],
    radius: 0.56,
  },
];
