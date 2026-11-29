import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  CAMERA_POSES,
  type CameraPreset,
  buildCityScene,
} from './cityScene';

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
  controls.maxDistance = 56;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI * 0.68;
  controls.target.copy(CAMERA_POSES.sideview.target);
  controls.update();

  // --- Scene ---
  const city = buildCityScene();

  // --- Selective Bloom Post-Processing ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(city.scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.32,
    0.38,
    1.05,
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  // --- Interactive State ---
  let year = 2026;
  let isTransitioning = false;
  let transitionTargetPos = CAMERA_POSES.sideview.position.clone();
  let transitionTargetLook = CAMERA_POSES.sideview.target.clone();

  const pointerNdc = new THREE.Vector2(-9, -9);
  const raycaster = new THREE.Raycaster();
  let pointerDownX = 0;
  let pointerDownY = 0;

  // Hand immediate control back to the user the instant they drag or zoom!
  controls.addEventListener('start', () => {
    isTransitioning = false;
  });

  // --- HUD Bindings ---
  const depthBtns = document.querySelectorAll<HTMLButtonElement>('[data-camera]');
  const timeSlider = document.getElementById('time-slider') as HTMLInputElement | null;
  const yearBadge = document.getElementById('year-badge');
  const collapseToast = document.getElementById('collapse-toast');

  function setCameraPreset(preset: CameraPreset) {
    transitionTargetPos = CAMERA_POSES[preset].position.clone();
    transitionTargetLook = CAMERA_POSES[preset].target.clone();
    isTransitioning = true;
    depthBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.camera === preset);
    });
  }

  depthBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = btn.dataset.camera as CameraPreset | undefined;
      if (p && p in CAMERA_POSES) setCameraPreset(p);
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

  // Hover cursor & click-vs-drag check on Quantum Superposition Houses
  canvas.addEventListener('pointerdown', (e) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    pointerNdc.set(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1,
    );
    raycaster.setFromCamera(pointerNdc, camera);
    const houseMeshes = city.superpositionHouses.flatMap((h) => [h.ghostA, h.ghostB]);
    const hits = raycaster.intersectObjects(houseMeshes, false);
    canvas.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  });

  canvas.addEventListener('click', (e) => {
    // Ignore orbit drags
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved > 6) return;

    raycaster.setFromCamera(pointerNdc, camera);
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
        break;
      }
    }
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
    setYear: (y: number) => {
      year = y;
      if (timeSlider) {
        timeSlider.value = String(y);
        timeSlider.dispatchEvent(new Event('input'));
      }
    },
  };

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

    controls.update();
    city.update(elapsed, dt, year);
    composer.render();
  }

  animate();
}
