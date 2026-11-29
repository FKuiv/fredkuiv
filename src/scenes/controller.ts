import * as THREE from 'three';
import {
  ABOUT_CONTENT,
  BLOG_POSTS,
  CONTACT_CONTENT,
  HOTSPOT_META,
  WORK_ITEMS,
  type SectionId,
} from '../data/content';
import { Diorama25DShader, loadDioramaAssets, type DioramaPlateId } from './diorama1984';

type FocusTarget = SectionId | 'window' | null;

/** Exact normalized tag positions (x: 0..1 left->right, y: 0..1 bottom->top) on the HD hero room image */
const HERO_HOTSPOTS: Record<SectionId, { x: number; y: number }> = {
  about: { x: 0.24, y: 0.80 },
  work: { x: 0.46, y: 0.55 },
  contact: { x: 0.655, y: 0.66 },
  blog: { x: 0.59, y: 0.26 },
};

/** Direct clickable hit regions on the HD hero room image (y=0 bottom, y=1 top) */
const CLICK_REGIONS: { id: SectionId | 'window'; x0: number; x1: number; y0: number; y1: number }[] = [
  { id: 'about', x0: 0.02, x1: 0.39, y0: 0.20, y1: 0.88 },   // Telescreen
  { id: 'work', x0: 0.40, x1: 0.54, y0: 0.22, y1: 0.84 },    // Filing cabinet in alcove
  { id: 'contact', x0: 0.59, x1: 0.72, y0: 0.35, y1: 0.66 }, // Eye poster
  { id: 'blog', x0: 0.39, x1: 0.75, y0: 0.0, y1: 0.34 },     // Writing desk & diary
  { id: 'window', x0: 0.74, x1: 0.98, y0: 0.20, y1: 0.96 },  // 6-pane rainy window
];

export function bootRoom1984() {
  const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const assets = loadDioramaAssets();

  const uniforms = THREE.UniformsUtils.clone(Diorama25DShader.uniforms);
  uniforms.uTexA.value = assets.textures.hero;
  uniforms.uDepthA.value = assets.depths.hero;
  uniforms.uTexB.value = assets.textures.hero;
  uniforms.uDepthB.value = assets.depths.hero;
  uniforms.uPlateA.value = 0;
  uniforms.uPlateB.value = 0;
  uniforms.uParallax.value.set(0, 0);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: Diorama25DShader.vertexShader,
    fragmentShader: Diorama25DShader.fragmentShader,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  const IMAGE_ASPECT = 1376 / 768;

  function syncSize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uViewportAspect.value = window.innerWidth / window.innerHeight;
  }
  syncSize();
  window.addEventListener('resize', syncSize);

  /** Converts a normalized image coordinate (0..1, y=0 bottom) into viewport pixel (left, top) */
  function imageToScreen(ix: number, iy: number, camCenter: THREE.Vector2, camZoom: number): [number, number] {
    const vpAspect = window.innerWidth / window.innerHeight;
    let dx = (ix - camCenter.x) * camZoom;
    let dy = (iy - camCenter.y) * camZoom;
    if (vpAspect > IMAGE_ASPECT) {
      dy /= IMAGE_ASPECT / vpAspect;
    } else {
      dx /= vpAspect / IMAGE_ASPECT;
    }
    return [(dx + 0.5) * window.innerWidth, (0.5 - dy) * window.innerHeight];
  }

  /** Converts a viewport client (x, y) into normalized image coordinates (0..1, y=0 bottom) */
  function screenToImage(clientX: number, clientY: number, camCenter: THREE.Vector2, camZoom: number): [number, number] {
    const vpAspect = window.innerWidth / window.innerHeight;
    let dx = clientX / window.innerWidth - 0.5;
    let dy = 0.5 - clientY / window.innerHeight;
    if (vpAspect > IMAGE_ASPECT) {
      dy *= IMAGE_ASPECT / vpAspect;
    } else {
      dx *= vpAspect / IMAGE_ASPECT;
    }
    return [dx / camZoom + camCenter.x, dy / camZoom + camCenter.y];
  }

  function hitTestHero(clientX: number, clientY: number): SectionId | 'window' | null {
    const [ix, iy] = screenToImage(clientX, clientY, currentCenter, currentZoom);
    for (const r of CLICK_REGIONS) {
      if (ix >= r.x0 && ix <= r.x1 && iy >= r.y0 && iy <= r.y1) {
        return r.id;
      }
    }
    return null;
  }

  // DOM References
  const introOverlay = document.getElementById('intro-overlay')!;
  const drawer = document.getElementById('content-drawer')!;
  const drawerKicker = document.getElementById('drawer-kicker')!;
  const drawerBody = document.getElementById('drawer-body')!;
  const drawerClose = document.getElementById('drawer-close')!;
  const brandBtn = document.getElementById('brand-btn')!;
  const rainBtn = document.getElementById('rain-btn')!;
  const resetViewBtn = document.getElementById('reset-view-btn')!;
  const navBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-section]'));

  const tagEls: Record<SectionId, HTMLElement> = {
    about: document.getElementById('tag-about')!,
    blog: document.getElementById('tag-blog')!,
    work: document.getElementById('tag-work')!,
    contact: document.getElementById('tag-contact')!,
  };

  (Object.keys(tagEls) as SectionId[]).forEach((id) => {
    const el = tagEls[id];
    const lbl = el.querySelector('.tag-label');
    const dot = el.querySelector('.spatial-dot-badge') as HTMLElement | null;
    if (lbl) lbl.textContent = HOTSPOT_META[id].tag;
    if (dot) dot.style.background = HOTSPOT_META[id].accent;
  });

  // State
  let focusTarget: FocusTarget = null;
  let hoveredRegion: SectionId | 'window' | null = null;
  let currentPlate: DioramaPlateId = 'hero';
  let rainEnabled = false;

  const currentCenter = new THREE.Vector2(0.5, 0.5);
  const targetCenter = new THREE.Vector2(0.5, 0.5);
  let currentZoom = 1.08;
  let targetZoom = 1.0;

  let plateMix = 1.0;
  let chromaticPulse = 0.0;
  const pointer = new THREE.Vector2(0, 0);

  function setPlate(nextPlate: DioramaPlateId) {
    if (nextPlate === currentPlate) return;
    uniforms.uTexA.value = assets.textures[currentPlate];
    uniforms.uDepthA.value = assets.depths[currentPlate];
    uniforms.uPlateA.value = assets.plateIndex[currentPlate];

    uniforms.uTexB.value = assets.textures[nextPlate];
    uniforms.uDepthB.value = assets.depths[nextPlate];
    uniforms.uPlateB.value = assets.plateIndex[nextPlate];

    currentPlate = nextPlate;
    plateMix = 0.0;
    chromaticPulse = 0.6;
  }

  function renderDrawerContent(section: SectionId, openPostSlug?: string) {
    drawer.classList.toggle('accent-pink', section === 'about' || section === 'contact');

    if (section === 'about') {
      drawerKicker.textContent = ABOUT_CONTENT.kicker;
      drawerBody.innerHTML = `
        <h2 class="drawer-title">${ABOUT_CONTENT.title}</h2>
        <p class="drawer-lead">${ABOUT_CONTENT.lead}</p>
        ${ABOUT_CONTENT.paragraphs.map((p) => `<p class="drawer-p">${p}</p>`).join('')}
        <div class="fact-grid">
          ${ABOUT_CONTENT.facts
            .map(
              (f) => `
            <div class="fact-card">
              <div class="fact-label">${f.label}</div>
              <div class="fact-value">${f.value}</div>
            </div>`
            )
            .join('')}
        </div>
      `;
    } else if (section === 'blog') {
      drawerKicker.textContent = 'BLOG';
      if (openPostSlug) {
        const post = BLOG_POSTS.find((p) => p.slug === openPostSlug) ?? BLOG_POSTS[0];
        drawerBody.innerHTML = `
          <button id="blog-back-btn" class="back-btn">← ALL ENTRIES</button>
          <div class="post-meta">
            <span class="post-tag">${post.tag}</span>
            <span>${post.date}</span>
            <span>· ${post.readTime}</span>
          </div>
          <h2 class="drawer-title" style="font-size:38px;">${post.title}</h2>
          ${post.body.map((p) => `<p class="drawer-p">${p}</p>`).join('')}
        `;
        document.getElementById('blog-back-btn')?.addEventListener('click', () => renderDrawerContent('blog'));
      } else {
        drawerBody.innerHTML = `
          <h2 class="drawer-title">THE JOURNAL.</h2>
          <p class="drawer-lead">Essays on creative engineering, web craft, and building worlds.</p>
          ${BLOG_POSTS.map(
            (post) => `
            <article class="post-card" data-slug="${post.slug}">
              <div class="post-meta">
                <span class="post-tag">${post.tag}</span>
                <span>${post.date}</span>
                <span>· ${post.readTime}</span>
              </div>
              <h3>${post.title}</h3>
              <p>${post.excerpt}</p>
            </article>`
          ).join('')}
        `;
        drawerBody.querySelectorAll<HTMLElement>('.post-card').forEach((card) => {
          card.addEventListener('click', () => renderDrawerContent('blog', card.dataset.slug));
        });
      }
    } else if (section === 'work') {
      drawerKicker.textContent = 'WORK';
      drawerBody.innerHTML = `
        <h2 class="drawer-title">WORK &amp; TIMELINE.</h2>
        <p class="drawer-lead">Selected roles, systems, and experiments shipped over the years.</p>
        <div style="margin-top:18px;">
          ${WORK_ITEMS.map(
            (item) => `
            <div class="work-item">
              <div class="work-dot ${item.accent}"></div>
              <div class="work-period">${item.period}</div>
              <div class="work-role">${item.role} <span class="work-org">@ ${item.org}</span></div>
              <p class="drawer-p" style="margin-bottom:6px; font-size:16px;">${item.summary}</p>
              <div class="tag-row">
                ${item.tags.map((t) => `<span class="chip">${t}</span>`).join('')}
              </div>
            </div>`
          ).join('')}
        </div>
      `;
    } else if (section === 'contact') {
      drawerKicker.textContent = CONTACT_CONTENT.kicker;
      drawerBody.innerHTML = `
        <h2 class="drawer-title">${CONTACT_CONTENT.title}</h2>
        <p class="drawer-lead">${CONTACT_CONTENT.lead}</p>
        <div style="margin-top:18px;">
          ${CONTACT_CONTENT.links
            .map(
              (l) => `
            <a class="contact-link" href="${l.href}" target="_blank" rel="noreferrer">
              <span class="font-cond" style="font-size:13px; font-weight:700;">${l.label}</span>
              <span class="val">${l.value} ↗</span>
            </a>`
            )
            .join('')}
        </div>
      `;
    }
  }

  function returnToRoom() {
    focusTarget = null;
    navBtns.forEach((b) => b.classList.remove('active'));
    drawer.classList.add('closed');
    resetViewBtn.classList.remove('visible');
    setPlate('hero');
    targetCenter.set(0.5, 0.5);
    targetZoom = 1.0;
  }

  function focusOn(target: SectionId | 'window') {
    // Clicking the currently focused item again returns to the whole room!
    if (focusTarget === target) {
      returnToRoom();
      return;
    }

    focusTarget = target;

    if (target === 'window') {
      navBtns.forEach((b) => b.classList.remove('active'));
      drawer.classList.add('closed');
      setPlate('hero');
      targetCenter.set(0.85, 0.56);
      targetZoom = 1.88;
      resetViewBtn.classList.add('visible');
      return;
    }

    // Section focus + drawer
    if (target === 'about') {
      setPlate('telescreen');
      targetCenter.set(0.62, 0.5);
      targetZoom = 1.08;
    } else if (target === 'blog') {
      setPlate('diary');
      targetCenter.set(0.56, 0.5);
      targetZoom = 1.08;
    } else if (target === 'work') {
      setPlate('hero');
      targetCenter.set(0.56, 0.48);
      targetZoom = 1.65;
    } else if (target === 'contact') {
      setPlate('hero');
      targetCenter.set(0.72, 0.54);
      targetZoom = 1.7;
    }

    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === target));
    renderDrawerContent(target);
    drawer.classList.remove('closed');
    resetViewBtn.classList.remove('visible');
  }

  // Optional procedural WebAudio rain ambience
  let audioCtx: AudioContext | null = null;
  let audioGain: GainNode | null = null;

  function setRainAudio(enabled: boolean) {
    if (enabled) {
      if (!audioCtx) {
        audioCtx = new AudioContext();
        const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 880;
        filter.Q.value = 0.7;
        audioGain = audioCtx.createGain();
        audioGain.gain.value = 0.055;
        src.connect(filter);
        filter.connect(audioGain);
        audioGain.connect(audioCtx.destination);
        src.start();
      } else if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      if (audioGain) audioGain.gain.setTargetAtTime(0.055, audioCtx.currentTime, 0.2);
    } else if (audioGain && audioCtx) {
      audioGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.18);
    }
  }

  // Event Listeners
  navBtns.forEach((btn) => btn.addEventListener('click', () => focusOn(btn.dataset.section as SectionId)));
  (Object.keys(tagEls) as SectionId[]).forEach((id) => {
    tagEls[id].addEventListener('click', (e) => {
      e.stopPropagation();
      focusOn(id);
    });
  });

  drawerClose.addEventListener('click', returnToRoom);
  brandBtn.addEventListener('click', returnToRoom);
  resetViewBtn.addEventListener('click', returnToRoom);

  rainBtn.addEventListener('click', () => {
    rainEnabled = !rainEnabled;
    setRainAudio(rainEnabled);
    rainBtn.textContent = rainEnabled ? 'RAIN: ON' : 'RAIN: OFF';
  });

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;

    if (!focusTarget) {
      hoveredRegion = hitTestHero(e.clientX, e.clientY);
      canvas.style.cursor = hoveredRegion ? 'pointer' : 'default';
    } else {
      hoveredRegion = null;
      canvas.style.cursor = 'pointer';
    }
  });

  canvas.addEventListener('click', (e) => {
    // If already focused on any item (like the window or a section), clicking again returns to the whole room!
    if (focusTarget) {
      returnToRoom();
      return;
    }
    const hit = hitTestHero(e.clientX, e.clientY);
    if (hit) {
      focusOn(hit);
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && focusTarget) {
      returnToRoom();
    }
  });

  // Intro fade
  setTimeout(() => introOverlay.classList.add('hidden'), prefersReduced ? 100 : 750);

  // Main Animation Loop
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    const ease = Math.min(1, dt * 5.2);
    currentCenter.lerp(targetCenter, ease);
    currentZoom += (targetZoom - currentZoom) * ease;

    if (plateMix < 1.0) {
      plateMix = Math.min(1.0, plateMix + dt * 2.8);
    }
    chromaticPulse += (0 - chromaticPulse) * Math.min(1, dt * 5.0);

    uniforms.uMix.value = plateMix;
    uniforms.uCamCenter.value.copy(currentCenter);
    uniforms.uCamZoom.value = currentZoom;
    uniforms.uParallax.value.set(0, 0);
    uniforms.uPointer.value.copy(pointer);
    uniforms.uTime.value = elapsed;
    uniforms.uChromatic.value = chromaticPulse;

    // Position clean object tags only in overview mode
    const showTags = !focusTarget;
    (Object.keys(tagEls) as SectionId[]).forEach((id) => {
      const el = tagEls[id];
      if (showTags) {
        const pt = HERO_HOTSPOTS[id];
        const [sx, sy] = imageToScreen(pt.x, pt.y, currentCenter, currentZoom);
        el.style.left = `${sx}px`;
        el.style.top = `${sy}px`;
        el.classList.add('visible');
        el.classList.toggle('hovered', hoveredRegion === id);
      } else {
        el.classList.remove('visible');
      }
    });

    renderer.render(scene, camera);
  }

  animate();
}
