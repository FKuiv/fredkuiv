import {
  BLOG_POSTS,
  CV_CONTENT,
  HOBBIES_LIST,
  LINKEDIN_URL,
  SIDE_PROJECTS,
  type SectionId,
} from '../../data/portfolio';
import { type InputCategory, SWARM_INPUTS } from '../../data/swarmInputs';

export interface DrawerCallbacks {
  onOpenPost: (slug: string) => void;
  onBackToBlog: () => void;
  onLocateCell: (cellId: string) => void;
  onFilterLinks: (cat: InputCategory | 'ALL') => void;
}

export function getSectionKicker(section: SectionId): string {
  switch (section) {
    case 'cv':
      return CV_CONTENT.kicker;
    case 'blog':
      return 'OUT // BLOG & DISPATCHES';
    case 'hobbies':
      return 'IN // HOBBIES & OBSESSIONS';
    case 'links':
      return 'IN // CURATED LINKS ARCHIVE';
  }
}

export function renderDrawerHTML(
  section: SectionId,
  activePostSlug: string | null,
  linkFilter: InputCategory | 'ALL',
): string {
  if (section === 'cv') {
    const timelineHtml = CV_CONTENT.timeline
      .map(
        (item) => `
        <div class="tl-item">
          <span class="tl-dot ${item.accent}"></span>
          <div class="tl-period font-cond">${item.period}</div>
          <div class="tl-role font-cond">${item.role}</div>
          <div class="tl-org">${item.org}</div>
          <p class="tl-desc">${item.summary}</p>
          <div class="chip-row">
            ${item.tags.map((t) => `<span class="chip font-cond">${t}</span>`).join('')}
          </div>
        </div>`,
      )
      .join('');

    const sideProjectsHtml = SIDE_PROJECTS.map(
      (sp) => `
      <div class="mini-article-card" style="cursor:default">
        <div class="post-meta font-cond" style="margin-bottom:2px">
          <span class="post-tag">${sp.tag}</span>
          <span>${sp.period}</span>
        </div>
        <div class="mini-article-title">${sp.title}</div>
        <p class="mini-article-excerpt">${sp.summary}</p>
      </div>`,
    ).join('');

    return `
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <h1 class="drawer-display font-display">${CV_CONTENT.title}</h1>
        <a href="${LINKEDIN_URL}" target="_blank" rel="noopener noreferrer" class="back-pill font-cond" style="text-decoration:none">in // LINKEDIN PROFILE ↗</a>
      </div>
      <div class="cv-split">
        <div class="tl-col">${timelineHtml}</div>
        <div class="cv-right">
          <p class="drawer-lead">${CV_CONTENT.lead}</p>
          <div class="post-meta font-cond" style="margin:14px 0 8px">SIDE PROJECTS &amp; EXTRACURRICULARS</div>
          <div class="mini-grid" style="grid-template-columns:1fr">${sideProjectsHtml}</div>
        </div>
      </div>`;
  }

  if (section === 'blog') {
    if (activePostSlug) {
      const post = BLOG_POSTS.find((p) => p.slug === activePostSlug);
      if (post) {
        return `
          <button type="button" class="back-pill font-cond" data-back-blog>← ALL DISPATCHES</button>
          <div class="post-meta font-cond">
            <span class="post-tag">${post.tag}</span>
            <span>${post.date}</span>
            <span>${post.readTime}</span>
          </div>
          <h1 class="drawer-display small font-display">${post.title}</h1>
          ${post.body.map((p) => `<p class="drawer-body-p">${p}</p>`).join('')}`;
      }
    }

    return `
      <h1 class="drawer-display font-display">DISPATCHES</h1>
      <p class="drawer-lead">Essays on software craft, quantum computing, stylized WebGL, and building a personal corner of the web.</p>
      <div class="post-list">
        ${BLOG_POSTS.map(
          (p) => `
          <button type="button" class="post-card" data-open-post="${p.slug}">
            <div class="post-meta font-cond">
              <span class="post-tag">${p.tag}</span>
              <span>${p.date}</span>
              <span>${p.readTime}</span>
            </div>
            <h3 class="post-card-title font-cond">${p.title}</h3>
            <p class="post-card-excerpt">${p.excerpt}</p>
          </button>`,
        ).join('')}
      </div>`;
  }

  if (section === 'hobbies') {
    return `
      <h1 class="drawer-display font-display">RAW CURIOSITY</h1>
      <p class="drawer-lead">The side obsessions and late-night experiments that collide with my engineering work and feed the city above.</p>
      <div class="hobby-grid">
        ${HOBBIES_LIST.map(
          (h) => `
          <div class="hobby-card">
            <div class="hobby-head">
              <span class="hobby-badge ${h.accent} font-cond">${h.tag}</span>
              <button type="button" class="locate-btn font-cond" data-locate-cell="${h.linkedCellId}">LOCATE IN SWARM ↗</button>
            </div>
            <h3 class="hobby-title font-cond">${h.title}</h3>
            <p class="hobby-desc">${h.description}</p>
          </div>`,
        ).join('')}
      </div>`;
  }

  // LINKS archive
  const cats: (InputCategory | 'ALL')[] = [
    'ALL',
    'BOOK',
    'YOUTUBE',
    'PODCAST',
    'MUSIC',
    'ARTICLE',
    'HOBBY',
  ];
  const filtered =
    linkFilter === 'ALL'
      ? SWARM_INPUTS
      : SWARM_INPUTS.filter((i) => i.category === linkFilter);

  return `
    <h1 class="drawer-display font-display">WHAT BUILDS ME</h1>
    <p class="drawer-lead">Books, talks, podcasts, music, and essays I'm reading or recommend—each one lives as a glowing cell in the swarm underneath the city.</p>
    <div class="drawer-filter-row">
      ${cats
        .map(
          (c) => `
          <button type="button" class="drawer-filter-btn font-cond ${
            c === linkFilter ? 'active' : ''
          }" data-drawer-filter="${c}">${c === 'YOUTUBE' ? 'VIDEO' : c}</button>`,
        )
        .join('')}
    </div>
    <div class="links-grid">
      ${filtered
        .map(
          (item) => `
          <div class="link-card">
            <div class="link-card-top">
              <span class="link-badge ${item.color} font-cond">${
                item.category === 'YOUTUBE' ? 'VIDEO' : item.category
              } · ${item.year}</span>
              <button type="button" class="locate-btn font-cond" data-locate-cell="${
                item.id
              }">SWARM ↗</button>
            </div>
            <div class="link-title font-cond">${item.title}</div>
            <div class="link-source">${item.source}</div>
            <p class="link-note">${item.note}</p>
            <div class="link-fed font-cond">→ ${item.fedInto}</div>
          </div>`,
        )
        .join('')}
    </div>`;
}

export function bindDrawerEvents(
  container: HTMLElement,
  callbacks: DrawerCallbacks,
): void {
  container.querySelectorAll<HTMLElement>('[data-open-post]').forEach((el) => {
    el.addEventListener('click', () => {
      const slug = el.dataset.openPost;
      if (slug) callbacks.onOpenPost(slug);
    });
  });

  container.querySelectorAll<HTMLElement>('[data-back-blog]').forEach((el) => {
    el.addEventListener('click', () => callbacks.onBackToBlog());
  });

  container.querySelectorAll<HTMLElement>('[data-locate-cell]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.dataset.locateCell;
      if (id) callbacks.onLocateCell(id);
    });
  });

  container.querySelectorAll<HTMLElement>('[data-drawer-filter]').forEach((el) => {
    el.addEventListener('click', () => {
      const cat = (el.dataset.drawerFilter ?? 'ALL') as InputCategory | 'ALL';
      callbacks.onFilterLinks(cat);
    });
  });
}
