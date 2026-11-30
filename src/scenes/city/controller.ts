import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  type BuildingClickMeta,
  CAMERA_POSES,
  type CameraPreset,
  type SceneTheme,
  type TowerFocusId,
  buildCityScene,
} from './cityScene';
import {
  createBladeRunnerDayEnvMap,
  createCyberpunkEnvMap,
} from './pbrTextures';
import type { InputCategory } from '../../data/swarmInputs';
import type { SectionId } from '../../data/portfolio';
import {
  bindDrawerEvents,
  getSectionKicker,
  renderDrawerHTML,
} from './drawerRenderer';

function inferTowerFromFedInto(fedInto: string): TowerFocusId {
  const upper = fedInto.toUpperCase();
  if (upper.includes('BLOG') || upper.includes('DISPATCH')) return 'blog-tower';
  if (
    upper.includes('QUANTUM') ||
    upper.includes('NANOTECH') ||
    upper.includes('SITE') ||
    upper.includes('SUPERPOSITION')
  ) {
    return 'site-tower';
  }
  return 'cv-tower';
}

function sectionToTower(section: SectionId): TowerFocusId | null {
  if (section === 'blog') return 'blog-tower';
  if (section === 'cv') return 'cv-tower';
  return null; // LINKS & HOBBIES live in the lower Swarm!
}

export function bootCityInSuperposition(): void {
  const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  const isMobileViewport = () => window.innerWidth <= 820;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const isMobileOptimized = isCoarsePointer || isMobileViewport();

  function getResponsiveFov(aspect: number): number {
    const t = THREE.MathUtils.clamp((1.15 - aspect) / (1.15 - 0.45), 0, 1);
    return THREE.MathUtils.lerp(25, 38, t);
  }

  function getResponsivePose(preset: CameraPreset): {
    position: THREE.Vector3;
    target: THREE.Vector3;
  } {
    const base = CAMERA_POSES[preset];
    const target = base.target.clone();
    const offset = base.position.clone().sub(base.target);
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);

    if (aspect < 1.05) {
      const isWideShot = preset === 'sideview' || preset === 'isometric';
      const maxScale = isWideShot ? 1.32 : 1.2;
      const t = THREE.MathUtils.clamp((1.05 - aspect) / (1.05 - 0.45), 0, 1);
      offset.multiplyScalar(THREE.MathUtils.lerp(1.0, maxScale, t));
      if (preset === 'sideview') {
        target.x = 0.15;
      }
    }

    return {
      position: target.clone().add(offset),
      target,
    };
  }

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, isMobileOptimized ? 1.5 : 2),
  );
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // --- Camera ---
  const initialAspect = window.innerWidth / Math.max(1, window.innerHeight);
  const camera = new THREE.PerspectiveCamera(
    getResponsiveFov(initialAspect),
    initialAspect,
    0.1,
    240,
  );
  const initialPose = getResponsivePose('sideview');
  camera.position.copy(initialPose.position);

  // --- Smooth 360° Orbit + 2-Finger Pan & Zoom Controls ---
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.panSpeed = 0.85;
  controls.rotateSpeed = 0.78;
  controls.zoomSpeed = 0.95;
  controls.enableZoom = true;
  controls.minDistance = 10;
  controls.maxDistance = 62;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };
  controls.target.copy(initialPose.target);
  controls.update();

  // Keep panning comfortably bounded around the floating city & underworld swarm
  const PAN_MIN = new THREE.Vector3(-8.5, -4.8, -6.5);
  const PAN_MAX = new THREE.Vector3(8.5, 6.0, 6.5);
  const prevTarget = new THREE.Vector3();
  const targetDelta = new THREE.Vector3();

  function clampPanTarget() {
    prevTarget.copy(controls.target);
    controls.target.clamp(PAN_MIN, PAN_MAX);
    targetDelta.subVectors(controls.target, prevTarget);
    if (targetDelta.lengthSq() > 0) {
      camera.position.add(targetDelta);
    }
  }

  // --- Scene & Dual Procedural HDRI Environments (Night Neon & Blade Runner 2049 Dust) ---
  const city = buildCityScene({ mobileOptimized: isMobileOptimized });
  const darkEnvMap = createCyberpunkEnvMap(renderer);
  const lightEnvMap = createBladeRunnerDayEnvMap(renderer);
  city.scene.environment = darkEnvMap;

  // --- Selective Cinematic Bloom Post-Processing ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(city.scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.46,
    0.58,
    0.92,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // --- Interactive State ---
  let theme: SceneTheme =
    (localStorage.getItem('city-theme') as SceneTheme | null) === 'light' ? 'light' : 'dark';
  let lightMix = theme === 'light' ? 1.0 : 0.0;
  let year = 2026;
  let activeFilter: InputCategory | 'ALL' = 'ALL';
  let selectedCellId: string | null = null;
  let hoveredCellId: string | null = null;
  let hoveredBuilding: BuildingClickMeta | null = null;

  let activeSection: SectionId | null = null;
  let activePostSlug: string | null = null;
  let activeLayout: 'center' | 'side' = 'center';
  let activeCustomAnchor: THREE.Vector3 | null = null;
  let activeCustomTower: TowerFocusId | null = null;
  let drawerLinkFilter: InputCategory | 'ALL' = 'ALL';
  let lastNonDrawerPreset: CameraPreset = 'sideview';

  let mobileMenuOpen = false;
  let mobileTimeOpen = false;

  let isTransitioning = false;
  let transitionTargetPos = initialPose.position.clone();
  let transitionTargetLook = initialPose.target.clone();

  const pointerNdc = new THREE.Vector2(-9, -9);
  const raycaster = new THREE.Raycaster();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let lastPointerType = 'mouse';
  let lastMultiTouchTime = 0;
  const activePointers = new Set<number>();

  controls.addEventListener('start', () => {
    isTransitioning = false;
    document.body.classList.add('mobile-interacted');
  });

  // --- HUD Elements ---
  const navBtns = document.querySelectorAll<HTMLButtonElement>('.hud-nav button[data-section]');
  const navMenuLinks = document.getElementById('nav-menu-links');
  const mobileMenuToggle = document.getElementById('mobile-menu-toggle') as HTMLButtonElement | null;
  const themeToggleBtn = document.getElementById('theme-toggle') as HTMLButtonElement | null;
  const depthBtns = document.querySelectorAll<HTMLButtonElement>('[data-camera]');
  const mobileTimeToggle = document.getElementById('mobile-time-toggle') as HTMLButtonElement | null;
  const mobileResetView = document.getElementById('mobile-reset-view') as HTMLButtonElement | null;
  const filterBtns = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
  const timeSlider = document.getElementById('time-slider') as HTMLInputElement | null;
  const yearBadge = document.getElementById('year-badge');
  const collapseToast = document.getElementById('collapse-toast');
  const hoverTooltip = document.getElementById('hover-tooltip');
  const hoverTooltipTitle = document.getElementById('hover-tooltip-title');
  const hoverTooltipSub = document.getElementById('hover-tooltip-sub');

  const cellReticle = document.getElementById('cell-reticle');
  const cellCard = document.getElementById('cell-card');
  const cellCardMeta = document.getElementById('cell-card-meta');
  const cellCardTitle = document.getElementById('cell-card-title');
  const cellCardFed = document.getElementById('cell-card-fed');
  const cellCardNote = document.getElementById('cell-card-note');
  const cellCardClose = document.getElementById('cell-card-close');

  const drawerEl = document.getElementById('editorial-drawer');
  const drawerKicker = document.getElementById('drawer-kicker');
  const drawerBody = document.getElementById('drawer-body');
  const drawerCloseBtn = document.getElementById('drawer-close');
  const leaderSvg = document.getElementById('leader-svg');
  const leaderLine = document.getElementById('leader-line');
  const leaderDot = document.getElementById('leader-dot');

  function setMobileMenuOpen(open: boolean) {
    mobileMenuOpen = open;
    navMenuLinks?.classList.toggle('open', open);
    if (mobileMenuToggle) {
      mobileMenuToggle.setAttribute('aria-expanded', String(open));
      mobileMenuToggle.setAttribute(
        'aria-label',
        open ? 'Close navigation menu' : 'Open navigation menu',
      );
      mobileMenuToggle.textContent = open ? 'CLOSE ×' : 'MENU';
    }
  }

  function setMobileTimeOpen(open: boolean) {
    mobileTimeOpen = open;
    document.body.classList.toggle('mobile-time-open', open);
    if (mobileTimeToggle) {
      mobileTimeToggle.classList.toggle('active', open);
      mobileTimeToggle.setAttribute('aria-expanded', String(open));
    }
  }

  mobileMenuToggle?.addEventListener('click', (e) => {
    e.stopPropagation();
    setMobileMenuOpen(!mobileMenuOpen);
  });

  mobileTimeToggle?.addEventListener('click', () => {
    setMobileMenuOpen(false);
    setMobileTimeOpen(!mobileTimeOpen);
  });

  mobileResetView?.addEventListener('click', () => {
    setMobileMenuOpen(false);
    setCameraPreset(lastNonDrawerPreset);
  });

  document.addEventListener('click', (e) => {
    if (!mobileMenuOpen) return;
    const target = e.target as Node | null;
    if (
      target &&
      !navMenuLinks?.contains(target) &&
      !mobileMenuToggle?.contains(target)
    ) {
      setMobileMenuOpen(false);
    }
  });

  function applyTheme(next: SceneTheme) {
    theme = next;
    localStorage.setItem('city-theme', theme);
    document.body.dataset.theme = theme;
    city.scene.environment = theme === 'light' ? lightEnvMap : darkEnvMap;
    if (themeToggleBtn) {
      themeToggleBtn.textContent = theme === 'light' ? '☾ NIGHT' : '☀ 2049';
      themeToggleBtn.setAttribute(
        'aria-label',
        theme === 'light' ? 'Switch to dark night mode' : 'Switch to Blade Runner 2049 light mode',
      );
    }
  }
  applyTheme(theme);

  themeToggleBtn?.addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  });

  function setCameraPreset(preset: CameraPreset) {
    if (preset !== 'drawer' && preset !== 'drawer-swarm') {
      lastNonDrawerPreset = preset;
    }
    const pose = getResponsivePose(preset);
    transitionTargetPos = pose.position.clone();
    transitionTargetLook = pose.target.clone();
    isTransitioning = true;
    depthBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.camera === preset);
    });
    document.body.classList.toggle(
      'mobile-swarm-active',
      preset === 'swarm' || preset === 'drawer-swarm',
    );
    if (preset === 'swarm' && !selectedCellId && !activeSection) {
      selectCell('engines-of-creation');
    }
  }

  function selectCell(id: string | null) {
    selectedCellId = id;
    document.body.classList.toggle('mobile-cell-open', Boolean(id));
    if (!id || !cellCard) {
      cellCard?.classList.remove('visible');
      cellReticle?.classList.remove('visible');
      return;
    }
    const found = city.swarm.cells.find((c) => c.data.id === id);
    if (!found) return;

    if (cellCardMeta) cellCardMeta.textContent = `${found.data.category} · ${found.data.year}`;
    if (cellCardTitle) cellCardTitle.textContent = found.data.title;
    if (cellCardFed) cellCardFed.textContent = `→ FED INTO: ${found.data.fedInto}`;
    if (cellCardNote) cellCardNote.textContent = found.data.note;
    cellCard.classList.add('visible');
    cellReticle?.classList.add('visible');
  }

  function flyCameraToPose(pose: { position: THREE.Vector3; target: THREE.Vector3 }) {
    transitionTargetPos = pose.position.clone();
    transitionTargetLook = pose.target.clone();
    isTransitioning = true;
  }

  function refreshDrawer() {
    if (!activeSection || !drawerBody || !drawerKicker) return;
    drawerKicker.textContent = getSectionKicker(activeSection);
    drawerBody.innerHTML = renderDrawerHTML(
      activeSection,
      activePostSlug,
      drawerLinkFilter,
    );
    drawerBody.scrollTop = 0;

    bindDrawerEvents(drawerBody, {
      onOpenPost: (slug) => {
        // Clicking any specific blog post zooms the 3D scene directly into that
        // blog post's floor level AND opens the post cleanly in the CENTER!
        activeSection = 'blog';
        activePostSlug = slug;
        activeLayout = 'center';
        activeCustomTower = 'blog-tower';
        activeCustomAnchor = null;
        navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === 'blog'));
        drawerEl?.classList.add('centered');
        flyCameraToPose(city.getBlogFloorCameraPose(slug));
        refreshDrawer();
      },
      onBackToBlog: () => {
        activePostSlug = null;
        activeCustomAnchor = null;
        // Return cleanly to the centered blog list view
        activeLayout = 'center';
        drawerEl?.classList.add('centered');
        setCameraPreset('sideview');
        refreshDrawer();
      },
      onLocateCell: (cellId) => {
        closeDrawer(false);
        setCameraPreset('swarm');
        selectCell(cellId);
      },
      onFilterLinks: (cat) => {
        drawerLinkFilter = cat;
        refreshDrawer();
      },
    });
  }

  function openDrawer(
    section: SectionId,
    opts?: {
      layout?: 'center' | 'side';
      postSlug?: string;
      customAnchor?: THREE.Vector3;
      customTower?: TowerFocusId;
    },
  ) {
    setMobileMenuOpen(false);
    selectCell(null);
    hoverTooltip?.classList.remove('visible');
    hoveredBuilding = null;

    activeSection = section;
    activePostSlug = opts?.postSlug ?? null;
    activeLayout = opts?.layout ?? 'center';
    activeCustomAnchor = opts?.customAnchor ?? null;
    activeCustomTower = opts?.customTower ?? null;

    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === section));
    drawerEl?.classList.toggle('centered', activeLayout === 'center');
    refreshDrawer();
    drawerEl?.classList.add('open');
    document.body.classList.add('mobile-drawer-open');

    // Camera choreography:
    // - Specific blog post -> zoom directly into that exact building floor!
    // - LINKS / HOBBIES -> pivot down to the underside swarm!
    // - Side-docked district drawer -> shift isometric city left with leader line!
    // - Centered CV/BLOG group modal -> frame the city cleanly behind it!
    if (section === 'blog' && activePostSlug) {
      flyCameraToPose(city.getBlogFloorCameraPose(activePostSlug));
    } else if (section === 'links' || section === 'hobbies') {
      setCameraPreset(activeLayout === 'side' ? 'drawer-swarm' : 'swarm');
    } else if (activeLayout === 'side') {
      setCameraPreset('drawer');
    } else {
      setCameraPreset('isometric');
    }
  }

  function closeDrawer(restoreCamera = true) {
    activeSection = null;
    activePostSlug = null;
    activeCustomAnchor = null;
    activeCustomTower = null;
    navBtns.forEach((b) => b.classList.remove('active'));
    drawerEl?.classList.remove('open');
    document.body.classList.remove('mobile-drawer-open');
    leaderSvg?.classList.remove('visible');
    if (restoreCamera) setCameraPreset(lastNonDrawerPreset);
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = btn.dataset.section as SectionId | undefined;
      if (!sec) return;
      setMobileMenuOpen(false);
      if (activeSection === sec && !activePostSlug && activeLayout === 'center') {
        closeDrawer();
      } else {
        openDrawer(sec, { layout: 'center' });
      }
    });
  });

  drawerCloseBtn?.addEventListener('click', () => closeDrawer());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (mobileMenuOpen) setMobileMenuOpen(false);
      else if (activeSection) closeDrawer();
    }
  });

  cellCardClose?.addEventListener('click', () => selectCell(null));

  depthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.camera as CameraPreset | undefined;
      if (p && p in CAMERA_POSES) {
        setMobileMenuOpen(false);
        if (activeSection) closeDrawer(false);
        if (isMobileViewport() && p !== 'swarm' && selectedCellId) {
          selectCell(null);
        }
        setCameraPreset(p);
      }
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const f = (btn.dataset.filter ?? 'ALL') as InputCategory | 'ALL';
      activeFilter = f;
      filterBtns.forEach((b) => b.classList.toggle('active', b === btn));
      if (selectedCellId && activeFilter !== 'ALL') {
        const cur = city.swarm.cells.find((c) => c.data.id === selectedCellId);
        if (cur && cur.data.category !== activeFilter) selectCell(null);
      }
    });
  });

  if (timeSlider) {
    timeSlider.addEventListener('input', () => {
      year = parseFloat(timeSlider.value);
      if (yearBadge) {
        const yInt = Math.floor(year);
        yearBadge.textContent =
          year > 2026.2 ? `${yInt} [FUTURE]` : yInt === 2026 ? '2026 [NOW]' : `${yInt}`;
      }
    });
  }

  // Raycasting for Idea Cells, Superposition Houses, AND Interactive Buildings / Blog Floors!
  const cellHitMeshes = city.swarm.cells.map((c) => c.hitMesh);
  const houseHitMeshes = city.superpositionHouses.flatMap((h) => [h.ghostA, h.ghostB]);
  const buildingHitMeshes = city.interactiveBuildingMeshes;

  function showTooltip(x: number, y: number, title: string, sub: string) {
    if (!hoverTooltip || !hoverTooltipTitle || !hoverTooltipSub) return;
    hoverTooltipTitle.textContent = title;
    hoverTooltipSub.textContent = sub;
    const tx = Math.min(window.innerWidth - 270, x + 16);
    const ty = Math.max(82, y - 54);
    hoverTooltip.style.transform = `translate(${tx}px, ${ty}px)`;
    hoverTooltip.classList.add('visible');
  }

  function hideTooltip() {
    hoverTooltip?.classList.remove('visible');
  }

  canvas.addEventListener('pointerdown', (e) => {
    activePointers.add(e.pointerId);
    if (activePointers.size > 1) {
      lastMultiTouchTime = performance.now();
    }
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastPointerType = e.pointerType;
    if (mobileMenuOpen) setMobileMenuOpen(false);
  });

  const handlePointerRelease = (e: PointerEvent) => {
    if (activePointers.size > 1) {
      lastMultiTouchTime = performance.now();
    }
    activePointers.delete(e.pointerId);
  };
  window.addEventListener('pointerup', handlePointerRelease);
  window.addEventListener('pointercancel', handlePointerRelease);

  window.addEventListener('pointermove', (e) => {
    // Skip hover raycasting & desktop tooltips for touch gestures
    if (e.pointerType === 'touch') return;

    if (activeSection) {
      hoveredCellId = null;
      hoveredBuilding = null;
      hideTooltip();
      canvas.style.cursor = 'grab';
      return;
    }

    pointerNdc.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, camera);

    // 1. Check Idea Cells
    const cellHits = raycaster.intersectObjects(cellHitMeshes, false);
    if (cellHits.length > 0) {
      hoveredCellId = (cellHits[0].object.userData.cellId as string) ?? null;
      hoveredBuilding = null;
      hideTooltip();
      canvas.style.cursor = 'pointer';
      return;
    }
    hoveredCellId = null;

    // 2. Check Quantum Superposition Houses
    const houseHits = raycaster.intersectObjects(houseHitMeshes, false);
    if (houseHits.length > 0) {
      hoveredBuilding = null;
      showTooltip(
        e.clientX,
        e.clientY,
        'FUTURE SKILL // SUPERPOSITION',
        'CLICK TO COLLAPSE WAVEFUNCTION',
      );
      canvas.style.cursor = 'pointer';
      return;
    }

    // 3. Check Buildings & Individual Blog Floors (only visible blocks!)
    const buildingHits = raycaster
      .intersectObjects(buildingHitMeshes, false)
      .filter((hit) => {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (!obj.visible) return false;
          obj = obj.parent;
        }
        return true;
      });

    if (buildingHits.length > 0) {
      const meta = buildingHits[0].object.userData.buildingMeta as
        | BuildingClickMeta
        | undefined;
      if (meta) {
        hoveredBuilding = meta;
        showTooltip(e.clientX, e.clientY, meta.label, meta.sublabel);
        canvas.style.cursor = 'pointer';
        return;
      }
    }

    hoveredBuilding = null;
    hideTooltip();
    canvas.style.cursor = 'grab';
  });

  canvas.addEventListener('click', (e) => {
    // Never treat the release of a 2-finger pan/pinch gesture as a tap
    if (performance.now() - lastMultiTouchTime < 350) return;

    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    const maxMove = lastPointerType === 'touch' ? 14 : 6;
    if (moved > maxMove) return;

    if (activeSection) {
      closeDrawer();
      return;
    }

    pointerNdc.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, camera);

    // 1. Idea Cells
    const cellHits = raycaster.intersectObjects(cellHitMeshes, false);
    if (cellHits.length > 0) {
      const id = cellHits[0].object.userData.cellId as string;
      selectCell(selectedCellId === id ? null : id);
      return;
    }

    // 2. Quantum Superposition Houses
    for (const h of city.superpositionHouses) {
      const hits = raycaster.intersectObjects([h.ghostA, h.ghostB], false);
      if (hits.length > 0) {
        h.collapsed = !h.collapsed;
        if (collapseToast) {
          collapseToast.textContent = h.collapsed
            ? 'WAVEFUNCTION COLLAPSED → FUTURE SKILL LOCKED'
            : 'SUPERPOSITION RESTORED';
          collapseToast.classList.add('visible');
          window.setTimeout(() => collapseToast.classList.remove('visible'), 2200);
        }
        return;
      }
    }

    // 3. Buildings & Individual Blog Floors -> open CV or that EXACT Blog Post!
    const buildingHits = raycaster
      .intersectObjects(buildingHitMeshes, false)
      .filter((hit) => {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (!obj.visible) return false;
          obj = obj.parent;
        }
        return true;
      });

    if (buildingHits.length > 0) {
      const meta = buildingHits[0].object.userData.buildingMeta as
        | BuildingClickMeta
        | undefined;
      if (meta) {
        if (meta.type === 'external-url' && meta.url) {
          // Clicking rooftop LinkedIn hologram opens Fred's LinkedIn directly in a new tab!
          window.open(meta.url, '_blank', 'noopener,noreferrer');
        } else if (meta.type === 'blog-post' && meta.slug) {
          // Clicking an individual blog floor zooms into that level & opens the post CENTERED!
          openDrawer('blog', {
            layout: 'center',
            postSlug: meta.slug,
            customAnchor: meta.anchor.clone(),
            customTower: 'blog-tower',
          });
        } else if (meta.type === 'blog-list') {
          openDrawer('blog', {
            layout: 'side',
            customAnchor: meta.anchor.clone(),
            customTower: 'blog-tower',
          });
        } else if (meta.type === 'hobbies') {
          openDrawer('hobbies', {
            layout: 'center',
            customAnchor: meta.anchor.clone(),
            customTower: meta.towerId,
          });
        } else {
          // Clicking CV Tower, CV Spire, or Side Projects Lab opens the CV modal!
          openDrawer('cv', {
            layout: 'side',
            customAnchor: meta.anchor.clone(),
            customTower: meta.towerId,
          });
        }
        return;
      }
    }

    if (selectedCellId) selectCell(null);
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = getResponsiveFov(aspect);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isCoarsePointer || w <= 820 ? 1.5 : 2),
    );
    renderer.setSize(w, h);
    composer.setSize(w, h);
    if (!isMobileViewport() && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  });

  (window as unknown as Record<string, unknown>).__city = {
    setCameraPreset,
    setTheme: applyTheme,
    selectCell,
    openDrawer,
    closeDrawer,
    setYear: (y: number) => {
      year = y;
      if (timeSlider) {
        timeSlider.value = String(y);
        timeSlider.dispatchEvent(new Event('input'));
      }
    },
  };

  // --- Screen-Space Projection for Reticle, Floating Cell Card & Dotted Leader Line ---
  const projVec = new THREE.Vector3();

  function updateOverlays(focusedTower: TowerFocusId | null) {
    const mobile = isMobileViewport();

    // 1. Live dotted yellow leader line ONLY in desktop right-side ('side') drawer mode!
    if (
      !mobile &&
      activeSection &&
      activeLayout === 'side' &&
      drawerEl &&
      leaderSvg &&
      leaderLine &&
      leaderDot
    ) {
      const isSwarmDrawer = activeSection === 'links' || activeSection === 'hobbies';
      const anchor = activeCustomAnchor
        ? activeCustomAnchor.clone()
        : isSwarmDrawer
          ? new THREE.Vector3(0.3, -3.55, 1.4) // Central featured cell in the underside swarm
          : focusedTower
            ? city.getTowerAnchor(focusedTower)
            : null;

      if (anchor) {
        anchor.project(camera);
        const sx = (anchor.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-anchor.y * 0.5 + 0.5) * window.innerHeight;
        const rect = drawerEl.getBoundingClientRect();

        leaderLine.setAttribute('x1', sx.toFixed(1));
        leaderLine.setAttribute('y1', sy.toFixed(1));
        leaderLine.setAttribute('x2', rect.left.toFixed(1));
        leaderLine.setAttribute('y2', sy.toFixed(1));
        leaderDot.setAttribute('cx', sx.toFixed(1));
        leaderDot.setAttribute('cy', sy.toFixed(1));
        leaderSvg.classList.add('visible');
      } else {
        leaderSvg.classList.remove('visible');
      }
    } else {
      leaderSvg?.classList.remove('visible');
    }

    // 2. Reticle & Floating Card for hovered/selected Idea Cell
    const activeId = activeSection ? null : (selectedCellId ?? hoveredCellId);
    if (!activeId || !cellReticle) {
      cellReticle?.classList.remove('visible');
      return;
    }
    const found = city.swarm.cells.find((c) => c.data.id === activeId);
    if (!found) return;

    found.group.getWorldPosition(projVec);
    projVec.project(camera);

    const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;

    cellReticle.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
    cellReticle.classList.add('visible');

    if (selectedCellId && cellCard) {
      if (mobile) {
        cellCard.style.transform = '';
      } else {
        const placeLeft = sx > window.innerWidth * 0.62;
        const cx = placeLeft ? Math.max(24, sx - 332) : Math.min(window.innerWidth - 310, sx + 56);
        const cy = THREE.MathUtils.clamp(sy - 64, 96, window.innerHeight - 230);
        cellCard.style.transform = `translate(${cx}px, ${cy}px)`;
      }
    }
  }

  // --- Animation Loop ---
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (isTransitioning) {
      const smooth = 1 - Math.exp(-dt * 5.2);
      camera.position.lerp(transitionTargetPos, smooth);
      controls.target.lerp(transitionTargetLook, smooth);
      if (
        camera.position.distanceTo(transitionTargetPos) < 0.08 &&
        controls.target.distanceTo(transitionTargetLook) < 0.05
      ) {
        isTransitioning = false;
      }
    }

    // Compute active tower focus: drawer > hovered building > hovered/selected swarm cell
    let focusedTower: TowerFocusId | null = null;
    if (activeSection) {
      focusedTower = activeCustomTower ?? sectionToTower(activeSection);
    } else if (hoveredBuilding) {
      focusedTower = hoveredBuilding.towerId;
    } else {
      const activeCellId = selectedCellId ?? hoveredCellId;
      if (activeCellId) {
        const cell = city.swarm.cells.find((c) => c.data.id === activeCellId);
        if (cell) focusedTower = inferTowerFromFedInto(cell.data.fedInto);
      }
    }

    const isUpperDrawerOpen = activeSection === 'cv' || activeSection === 'blog';

    // Smoothly transition between Cyberpunk Night (0) and Blade Runner 2049 Orange Mist (1)
    const targetLight = theme === 'light' ? 1.0 : 0.0;
    lightMix += (targetLight - lightMix) * Math.min(1, dt * 4.5);
    bloomPass.strength = THREE.MathUtils.lerp(0.46, 0.28, lightMix);
    bloomPass.threshold = THREE.MathUtils.lerp(0.92, 1.02, lightMix);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 1.06, lightMix);

    controls.update();
    clampPanTarget();
    city.update(
      elapsed,
      dt,
      year,
      activeFilter,
      selectedCellId,
      hoveredCellId,
      camera.quaternion,
      isUpperDrawerOpen,
      focusedTower,
      hoveredBuilding?.floorKey ?? null,
      lightMix,
    );
    composer.render();
    updateOverlays(focusedTower);
  }

  animate();
}
