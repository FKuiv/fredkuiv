import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  CAMERA_POSES,
  type CameraPreset,
  type TowerFocusId,
  buildCityScene,
} from './cityScene';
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

function sectionToTower(section: SectionId): TowerFocusId {
  if (section === 'blog') return 'blog-tower';
  if (section === 'cv') return 'cv-tower';
  return 'site-tower';
}

export function bootCityInSuperposition(): void {
  const canvas = document.getElementById('stage-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;

  // --- Renderer ---
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // --- Camera ---
  const camera = new THREE.PerspectiveCamera(
    25,
    window.innerWidth / window.innerHeight,
    0.1,
    160,
  );
  camera.position.copy(CAMERA_POSES.sideview.position);

  // --- Smooth 360° Mouse OrbitControls ---
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 12;
  controls.maxDistance = 58;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.78;
  controls.target.copy(CAMERA_POSES.sideview.target);
  controls.update();

  // --- Scene ---
  const city = buildCityScene();

  // --- Selective Bloom Post-Processing ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(city.scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.34,
    0.42,
    1.05,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // --- Interactive State ---
  let year = 2026;
  let activeFilter: InputCategory | 'ALL' = 'ALL';
  let selectedCellId: string | null = null;
  let hoveredCellId: string | null = null;

  let activeSection: SectionId | null = null;
  let activePostSlug: string | null = null;
  let drawerLinkFilter: InputCategory | 'ALL' = 'ALL';
  let lastNonDrawerPreset: CameraPreset = 'sideview';

  let isTransitioning = false;
  let transitionTargetPos = CAMERA_POSES.sideview.position.clone();
  let transitionTargetLook = CAMERA_POSES.sideview.target.clone();

  const pointerNdc = new THREE.Vector2(-9, -9);
  const raycaster = new THREE.Raycaster();
  let pointerDownX = 0;
  let pointerDownY = 0;

  controls.addEventListener('start', () => {
    isTransitioning = false;
  });

  // --- HUD Elements ---
  const navBtns = document.querySelectorAll<HTMLButtonElement>('.hud-nav button');
  const depthBtns = document.querySelectorAll<HTMLButtonElement>('[data-camera]');
  const filterBtns = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
  const timeSlider = document.getElementById('time-slider') as HTMLInputElement | null;
  const yearBadge = document.getElementById('year-badge');
  const collapseToast = document.getElementById('collapse-toast');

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

  function setCameraPreset(preset: CameraPreset) {
    if (preset !== 'drawer') lastNonDrawerPreset = preset;
    transitionTargetPos = CAMERA_POSES[preset].position.clone();
    transitionTargetLook = CAMERA_POSES[preset].target.clone();
    isTransitioning = true;
    depthBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.camera === preset);
    });
    if (preset === 'swarm' && !selectedCellId) {
      selectCell('engines-of-creation');
    }
  }

  function selectCell(id: string | null) {
    selectedCellId = id;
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
        activeSection = 'blog';
        activePostSlug = slug;
        navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === 'blog'));
        refreshDrawer();
      },
      onBackToBlog: () => {
        activePostSlug = null;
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

  function openDrawer(section: SectionId) {
    selectCell(null);
    activeSection = section;
    if (section !== 'blog') activePostSlug = null;
    navBtns.forEach((b) => b.classList.toggle('active', b.dataset.section === section));
    refreshDrawer();
    drawerEl?.classList.add('open');
    setCameraPreset('drawer');
  }

  function closeDrawer(restoreCamera = true) {
    activeSection = null;
    activePostSlug = null;
    navBtns.forEach((b) => b.classList.remove('active'));
    drawerEl?.classList.remove('open');
    leaderSvg?.classList.remove('visible');
    if (restoreCamera) setCameraPreset(lastNonDrawerPreset);
  }

  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = btn.dataset.section as SectionId | undefined;
      if (!sec) return;
      if (activeSection === sec) closeDrawer();
      else openDrawer(sec);
    });
  });

  drawerCloseBtn?.addEventListener('click', () => closeDrawer());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeSection) closeDrawer();
  });

  cellCardClose?.addEventListener('click', () => selectCell(null));

  depthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.camera as CameraPreset | undefined;
      if (p && p in CAMERA_POSES) {
        if (activeSection) closeDrawer(false);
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

  // Raycasting for Idea Cells & Superposition Houses
  const cellHitMeshes = city.swarm.cells.map((c) => c.hitMesh);
  const houseHitMeshes = city.superpositionHouses.flatMap((h) => [h.ghostA, h.ghostB]);

  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (activeSection) {
      hoveredCellId = null;
      canvas.style.cursor = 'grab';
      return;
    }
    pointerNdc.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, camera);

    const cellHits = raycaster.intersectObjects(cellHitMeshes, false);
    if (cellHits.length > 0) {
      hoveredCellId = (cellHits[0].object.userData.cellId as string) ?? null;
      canvas.style.cursor = 'pointer';
      return;
    }
    hoveredCellId = null;

    const houseHits = raycaster.intersectObjects(houseHitMeshes, false);
    canvas.style.cursor = houseHits.length > 0 ? 'pointer' : 'grab';
  });

  canvas.addEventListener('click', (e) => {
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved > 6) return;
    if (activeSection) return;

    raycaster.setFromCamera(pointerNdc, camera);

    const cellHits = raycaster.intersectObjects(cellHitMeshes, false);
    if (cellHits.length > 0) {
      const id = cellHits[0].object.userData.cellId as string;
      selectCell(selectedCellId === id ? null : id);
      return;
    }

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

    if (selectedCellId) selectCell(null);
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  });

  (window as unknown as Record<string, unknown>).__city = {
    setCameraPreset,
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
    // 1. Live dotted yellow leader line from highlighted 3D tower -> Warm Paper Drawer edge!
    if (activeSection && focusedTower && drawerEl && leaderSvg && leaderLine && leaderDot) {
      const anchor = city.getTowerAnchor(focusedTower);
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
      const placeLeft = sx > window.innerWidth * 0.62;
      const cx = placeLeft ? Math.max(24, sx - 332) : Math.min(window.innerWidth - 310, sx + 56);
      const cy = THREE.MathUtils.clamp(sy - 64, 96, window.innerHeight - 230);
      cellCard.style.transform = `translate(${cx}px, ${cy}px)`;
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

    // Compute active tower focus: either from open drawer OR from hovered/selected swarm cell (causality!)
    let focusedTower: TowerFocusId | null = null;
    if (activeSection) {
      focusedTower = sectionToTower(activeSection);
    } else {
      const activeCellId = selectedCellId ?? hoveredCellId;
      if (activeCellId) {
        const cell = city.swarm.cells.find((c) => c.data.id === activeCellId);
        if (cell) focusedTower = inferTowerFromFedInto(cell.data.fedInto);
      }
    }

    controls.update();
    city.update(
      elapsed,
      dt,
      year,
      activeFilter,
      selectedCellId,
      hoveredCellId,
      camera.quaternion,
      activeSection !== null,
      focusedTower,
    );
    composer.render();
    updateOverlays(focusedTower);
  }

  animate();
}
