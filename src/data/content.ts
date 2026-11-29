export type SectionId = 'about' | 'blog' | 'work' | 'contact';
export type VantageId = 'overview' | 'window' | 'desk' | 'telescreen' | 'alcove';

export interface BlogPost {
  slug: string;
  date: string;
  tag: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string[];
}

export interface WorkItem {
  period: string;
  role: string;
  org: string;
  accent: 'pink' | 'yellow' | 'cobalt';
  summary: string;
  tags: string[];
}

export const ABOUT_CONTENT = {
  kicker: 'ABOUT',
  title: 'HEY, I’M FRED.',
  lead: 'I build software, playful interfaces, and visual experiments on the web—somewhere between clean engineering and loud graphic design.',
  paragraphs: [
    'Welcome to Victory Mansions, my personal corner of the internet. It combines two things I love: the stark surveillance mood of George Orwell’s 1984 and the bold, saturated silkscreen energy of Andy Warhol’s Pop Art.',
    'Walk around the room using the floor arrows, peek out the rainy window at the Ministry of Truth, or open the hidden diary on the desk to read what I’ve been writing.',
  ],
  facts: [
    { label: 'BASED IN', value: 'Earth · Northern Hemisphere' },
    { label: 'FOCUS', value: 'Product Engineering & Creative Web' },
    { label: 'FAVORITE BOOK', value: '1984 — George Orwell' },
    { label: 'STATUS', value: 'Building & Writing' },
  ],
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'why-websites-should-feel-like-places',
    date: 'NOV 2026',
    tag: 'DESIGN',
    readTime: '4 MIN READ',
    title: 'Why personal websites should feel like places, not resumes',
    excerpt: 'Most portfolios look like identical SaaS landing pages. What happens when you treat a blog like a hand-inked room instead?',
    body: [
      'The best corners of the early web felt like walking into someone’s room. You immediately knew what they cared about—the posters on the wall, the books stacked by the desk, the odd little contraptions they built just because they could.',
      'Somewhere along the way, personal sites converged into a single neutral template: white background, grey subtitle, three rounded cards, done. Clean, sure—but completely forgettable five seconds after you close the tab.',
      'Treating a landing page like a 3D graphic novel doesn’t mean sacrificing readability. Let the room carry the personality and atmosphere, then snap into crisp warm paper and calm typography the moment someone wants to read.',
    ],
  },
  {
    slug: 'pop-art-shaders-in-the-browser',
    date: 'OCT 2026',
    tag: 'WEBGL',
    readTime: '6 MIN READ',
    title: 'Inking Ben-Day halftones at 60 frames per second',
    excerpt: 'How a screen-space Sobel normal outline pass, 2-step cel ramp, and Ben-Day dots turn 3D geometry into a living comic book.',
    body: [
      'Photorealism in the browser is a losing battle against file sizes and mobile GPUs. Cartoon ink stylization, on the other hand, looks sharper the cleaner your silhouettes are.',
      'By rendering view-space normals to an offscreen buffer and running a Sobel ink pass over them, every bevel, rivet, diary page, and window mullion gets a crisp hand-inked outline automatically.',
      'Pair that with a strict five-color Factory Pop palette—bubblegum pink, lemon yellow, cobalt blue, warm paper, and charcoal ink—and the whole room feels pulled straight from a silkscreen press.',
    ],
  },
  {
    slug: 'notes-on-the-telescreen',
    date: 'SEP 2026',
    tag: 'ESSAY',
    readTime: '5 MIN READ',
    title: 'Notes on having a blog in the age of telescreens',
    excerpt: 'Orwell imagined a screen on the wall that watches you back. Publishing a personal blog is a funnier, friendlier inversion of the same idea.',
    body: [
      'Publishing on the internet is a strange paradox. You put a glowing window into your own thoughts on display for strangers—equal parts performance and mild paranoia.',
      'So why not lean into the joke? On this site, the telescreen literally watches you explore the room, while the real writing stays tucked in the hidden diary under the yellow lamp.',
    ],
  },
];

export const WORK_ITEMS: WorkItem[] = [
  {
    period: '2024 — NOW',
    role: 'Staff Product Engineer',
    org: 'Independent & Studio',
    accent: 'pink',
    summary: 'Designing and shipping interactive web products, creative developer tools, and high-craft frontend systems.',
    tags: ['TypeScript', 'Astro', 'WebGL', 'Design Systems'],
  },
  {
    period: '2021 — 2024',
    role: 'Senior Frontend Architect',
    org: 'Factory Labs',
    accent: 'cobalt',
    summary: 'Led the web application platform, real-time collaborative canvas, and performance engineering across desktop and mobile.',
    tags: ['React', 'Canvas / Three.js', 'Architecture'],
  },
  {
    period: '2018 — 2021',
    role: 'Full-Stack Software Engineer',
    org: 'Northstar Digital',
    accent: 'yellow',
    summary: 'Built content publishing pipelines, interactive data stories, and fast edge-rendered web apps.',
    tags: ['Node.js', 'CSS', 'Data Viz'],
  },
];

export const CONTACT_CONTENT = {
  kicker: 'CONTACT',
  title: 'SEND A SIGNAL.',
  lead: 'Have an interesting project, a weird idea, or just want to say hello? Drop a line—no Ministry of Truth clearance required.',
  links: [
    { label: 'EMAIL', value: 'hello@fredkuiv.com', href: 'mailto:hello@fredkuiv.com' },
    { label: 'GITHUB', value: 'github.com/fredkuiv', href: 'https://github.com' },
    { label: 'X / TWITTER', value: '@fredkuiv', href: 'https://x.com' },
  ],
};

export const HOTSPOT_META: Record<SectionId, { tag: string; accent: string }> = {
  about: { tag: 'ABOUT', accent: '#FF4F9A' },
  blog: { tag: 'BLOG', accent: '#FFE347' },
  work: { tag: 'WORK', accent: '#2146E8' },
  contact: { tag: 'CONTACT', accent: '#FF4F9A' },
};
