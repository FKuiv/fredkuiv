import * as THREE from 'three';
import {
  type DistrictMaterialHandle,
  PALETTE,
  createCyberpunkSkyMaterial,
  createGlowMaterial,
  createSharedPBRMaterials,
  updateDistrictPBRState,
} from './materials';
import {
  type BuilderDroneCrewHandle,
  type ConstructionTowerHandle,
  type FloorSignHandle,
  type HoloSignHandle,
  type LatticeCraneHandle,
  type StoryBlock,
  type SuperpositionHouseHandle,
  createBuilderDroneCrew,
  createCyberStreetLamp,
  createFinishedTower,
  createFloorWindowSign,
  createHolographicRooftopSign,
  createLatticeCrane,
  createLinkedInHologram,
  createSuperpositionHouse,
  createUnderConstructionTower,
  updateModularAssembly,
} from './architecturalKit';
import { type IdeaSwarmHandle, buildIdeaSwarm } from './ideaSwarm';
import { createCityCircuitBoard } from './circuitBoard';
import type { InputCategory } from '../../data/swarmInputs';
import { BLOG_POSTS, LINKEDIN_URL } from '../../data/portfolio';

export type CameraPreset =
  | 'sideview'
  | 'isometric'
  | 'rooftop'
  | 'swarm'
  | 'drawer'
  | 'drawer-swarm';
export type TowerFocusId = 'cv-tower' | 'site-tower' | 'blog-tower';

export interface BuildingClickMeta {
  type: 'cv' | 'hobbies' | 'blog-post' | 'blog-list' | 'external-url';
  section?: 'cv' | 'blog' | 'hobbies';
  towerId: TowerFocusId;
  floorKey?: string;
  label: string;
  sublabel: string;
  slug?: string;
  url?: string;
  anchor: THREE.Vector3;
}

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export const CAMERA_POSES: Record<CameraPreset, CameraPose> = {
  sideview: {
    position: new THREE.Vector3(6.2, 3.2, 36.5),
    target: new THREE.Vector3(0.4, 0.3, 0),
  },
  isometric: {
    position: new THREE.Vector3(21.5, 16.8, 25.0),
    target: new THREE.Vector3(0.6, 1.8, 0),
  },
  rooftop: {
    position: new THREE.Vector3(11.8, 8.2, 15.2),
    target: new THREE.Vector3(3.2, 3.2, 0.5),
  },
  swarm: {
    position: new THREE.Vector3(0.6, -3.5, 18.8),
    target: new THREE.Vector3(0.2, -3.1, 0),
  },
  drawer: {
    position: new THREE.Vector3(16.5, 11.4, 24.5),
    target: new THREE.Vector3(5.8, 2.2, 0.2),
  },
  'drawer-swarm': {
    position: new THREE.Vector3(3.6, -3.4, 22.8),
    target: new THREE.Vector3(3.6, -3.1, 0),
  },
};

interface ModularBuildingEntry {
  blocks: StoryBlock[];
  minYear: number;
  fullYear: number;
}

interface TrafficSpinner {
  mesh: THREE.Group;
  angle: number;
  radius: number;
  y: number;
  speed: number;
}

export type SceneTheme = 'dark' | 'light';

export interface CitySceneHandle {
  scene: THREE.Scene;
  cityRoot: THREE.Group;
  superpositionHouses: SuperpositionHouseHandle[];
  interactiveBuildingMeshes: THREE.Mesh[];
  swarm: IdeaSwarmHandle;
  getTowerAnchor: (id: TowerFocusId) => THREE.Vector3;
  getBlogFloorCameraPose: (slug: string) => CameraPose;
  update: (
    elapsed: number,
    dt: number,
    year: number,
    activeFilter: InputCategory | 'ALL',
    selectedCellId: string | null,
    hoveredCellId: string | null,
    cameraQuaternion: THREE.Quaternion,
    drawerOpen: boolean,
    focusedTower: TowerFocusId | null,
    hoveredFloorKey: string | null,
    lightMix: number,
  ) => void;
}

/**
 * Builds the distant Blade Runner 2049 megacity silhouette ring fading into smog
 * so 360° orbiting reveals a vast, cinematic cyberpunk metropolis atmosphere.
 */
function buildDistantMegacity(
  scene: THREE.Scene,
  distantMat: THREE.MeshStandardMaterial,
): TrafficSpinner[] {
  const silhouetteMat = distantMat.clone();
  silhouetteMat.color.setHex(0x161724);
  silhouetteMat.emissiveIntensity = 0.24;
  silhouetteMat.roughness = 0.92;
  silhouetteMat.metalness = 0.2;

  const count = 42;
  const geom = new THREE.BoxGeometry(1, 1, 1);
  const instanced = new THREE.InstancedMesh(geom, silhouetteMat, count);
  const dummy = new THREE.Object3D();

  let seed = 909;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    const dist = 64 + rand() * 32;
    const w = 3.5 + rand() * 6.5;
    const d = 3.5 + rand() * 6.5;
    const h = 14 + rand() * 34;
    dummy.position.set(Math.cos(angle) * dist, h * 0.5 - 12, Math.sin(angle) * dist);
    dummy.rotation.y = rand() * Math.PI;
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
  }
  instanced.instanceMatrix.needsUpdate = true;
  scene.add(instanced);

  // Subtle distant flying spinner / drone traffic gliding through the haze
  const spinners: TrafficSpinner[] = [];
  const headMat = createGlowMaterial(PALETTE.cyan, 1.8);
  const tailMat = createGlowMaterial(PALETTE.pink, 1.8);
  const hullMat = new THREE.MeshBasicMaterial({ color: 0x141520 });

  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.18), hullMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.14), headMat);
    head.position.x = 0.22;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.14), tailMat);
    tail.position.x = -0.24;
    g.add(body, head, tail);

    const radius = 16 + (i % 5) * 5.2;
    const y = 1.5 + (i % 6) * 1.45;
    const angle = (i / 14) * Math.PI * 2;
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = (0.14 + (i % 4) * 0.045) * dir;
    scene.add(g);
    spinners.push({ mesh: g, angle, radius, y, speed });
  }

  return spinners;
}

export function buildCityScene(opts?: { mobileOptimized?: boolean }): CitySceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.void);
  const fog = new THREE.FogExp2(0x0f0e1a, 0.0115);
  scene.fog = fog;

  // Blade Runner 2049 Atmospheric Sky Dome (supports both Night & 2049 Orange Dust Day)
  const skyMat = createCyberpunkSkyMaterial();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(125, 32, 20),
    skyMat,
  );
  scene.add(skyDome);

  // --- SHARED PBR MATERIALS ---
  const shared = createSharedPBRMaterials();

  // Distant Megacity Silhouettes & Flying Spinners
  const spinners = buildDistantMegacity(scene, shared.bg.facadeMat);

  // --- PHYSICALLY-BASED CYBERPUNK LIGHTING RIG ---
  // 1. Soft atmospheric hemisphere bounce (cool cobalt zenith / warm underworld magenta-violet)
  const hemiLight = new THREE.HemisphereLight(0x5275ff, 0x2a1428, 0.85);
  scene.add(hemiLight);

  // 2. Primary Key Directional Light (Warm Paper / Sodium moonlight from upper front-left)
  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  keyLight.position.set(-14, 22, 18);
  keyLight.castShadow = true;
  const shadowRes = opts?.mobileOptimized ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowRes, shadowRes);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 65;
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 16;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  // 3. Electric Cobalt Rim Light (crisp Blade Runner silhouette separation from rear-right)
  const rimLight = new THREE.DirectionalLight(PALETTE.cobalt, 1.75);
  rimLight.position.set(18, 12, -16);
  scene.add(rimLight);

  // 4. Practical Point Lights anchored to key architectural districts
  const siteFloodLight = new THREE.PointLight(PALETTE.yellow, 14, 16, 1.5);
  siteFloodLight.position.set(0.2, 6.2, 2.2);
  scene.add(siteFloodLight);

  const pinkHoloLight = new THREE.PointLight(PALETTE.pink, 12, 14, 1.6);
  pinkHoloLight.position.set(6.8, 4.4, 1.4);
  scene.add(pinkHoloLight);

  const cvNeonLight = new THREE.PointLight(PALETTE.cobalt, 13, 15, 1.5);
  cvNeonLight.position.set(-4.8, 3.6, 2.8);
  scene.add(cvNeonLight);

  const underworldReactorLight = new THREE.PointLight(PALETTE.cyan, 16, 18, 1.4);
  underworldReactorLight.position.set(0, -2.9, 1.5);
  scene.add(underworldReactorLight);

  const underworldWarmLight = new THREE.PointLight(PALETTE.amber, 8, 15, 1.6);
  underworldWarmLight.position.set(4.5, -3.2, 1.0);
  scene.add(underworldWarmLight);

  const cityRoot = new THREE.Group();
  scene.add(cityRoot);

  // --- 1. WET CYBERPUNK FLOATING MEGASTRUCTURE PLATFORM DECK ---
  const slabW = 17.8;
  const slabD = 10.8;
  const slabH = 0.44;

  // Main wet rain-slicked concrete/asphalt top deck + dark titanium structural underside
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(slabW, slabH, slabD), [
    shared.darkSteel,
    shared.darkSteel,
    shared.wetDeck, // Top road/plaza surface
    shared.darkSteel, // Structural titanium underbelly
    shared.darkSteel,
    shared.darkSteel,
  ]);
  mainDeck.position.set(0, -slabH * 0.5, 0);
  mainDeck.receiveShadow = true;
  mainDeck.castShadow = true;
  cityRoot.add(mainDeck);

  // Heavy industrial dark-steel perimeter armor trim around the floating island
  const rimThick = 0.18;
  const rimH = 0.52;
  const addRim = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), shared.darkSteel);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = true;
    cityRoot.add(m);
  };
  addRim(slabW + rimThick * 2, rimH, rimThick, 0, -slabH * 0.5 + 0.02, slabD * 0.5 + rimThick * 0.5);
  addRim(slabW + rimThick * 2, rimH, rimThick, 0, -slabH * 0.5 + 0.02, -slabD * 0.5 - rimThick * 0.5);
  addRim(rimThick, rimH, slabD, -slabW * 0.5 - rimThick * 0.5, -slabH * 0.5 + 0.02, 0);
  addRim(rimThick, rimH, slabD, slabW * 0.5 + rimThick * 0.5, -slabH * 0.5 + 0.02, 0);

  // Signature Split Glowing Perimeter Curb Strips (Hyper Cobalt Left / Warm Paper-Yellow Right!)
  const leftCurb = new THREE.Mesh(
    new THREE.BoxGeometry(slabW * 0.49, 0.045, 0.06),
    createGlowMaterial(PALETTE.cobalt, 1.75),
  );
  leftCurb.position.set(-slabW * 0.25, 0.03, slabD * 0.5 + 0.09);
  cityRoot.add(leftCurb);

  const rightCurb = new THREE.Mesh(
    new THREE.BoxGeometry(slabW * 0.49, 0.045, 0.06),
    createGlowMaterial(PALETTE.yellow, 1.55),
  );
  rightCurb.position.set(slabW * 0.25, 0.03, slabD * 0.5 + 0.09);
  cityRoot.add(rightCurb);

  // Subtle wet road lane markings across the foreground avenue
  const laneDashMat = new THREE.MeshBasicMaterial({
    color: PALETTE.yellow,
    transparent: true,
    opacity: 0.55,
  });
  for (let x = -7.6; x <= 7.6; x += 1.25) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.055), laneDashMat);
    dash.rotation.x = -Math.PI * 0.5;
    dash.position.set(x, 0.012, 2.75);
    cityRoot.add(dash);
  }

  // Blade Runner Cyberpunk Street Lamps along the wet avenue
  const lampConfigs: { x: number; z: number; rotY: number; col: number }[] = [
    { x: -7.8, z: 2.3, rotY: 0, col: PALETTE.cyan },
    { x: -3.2, z: 2.3, rotY: 0, col: PALETTE.paper },
    { x: 2.2, z: 2.3, rotY: 0, col: PALETTE.yellow },
    { x: 7.4, z: 2.3, rotY: Math.PI, col: PALETTE.pink },
  ];
  for (const lc of lampConfigs) {
    const lamp = createCyberStreetLamp(lc.col, shared);
    lamp.position.set(lc.x, 0, lc.z);
    lamp.rotation.y = lc.rotY;
    cityRoot.add(lamp);
  }

  // --- 1A. CIRCUIT-BOARD ENERGY DISTRIBUTION NETWORK (Connects Underside Core -> Every Building!) ---
  const circuitBoard = createCityCircuitBoard(shared);
  cityRoot.add(circuitBoard.group);

  // --- 2. MEANINGFUL CYBERPUNK BUILDINGS (SELF-LABELING WITH HOLOGRAPHIC SIGNS & LIVELY CONSTRUCTION) ---
  const modularBuildings: ModularBuildingEntry[] = [];
  const interactiveBuildingMeshes: THREE.Mesh[] = [];
  const allBeacons: THREE.Mesh[] = [];
  const holoSigns: HoloSignHandle[] = [];
  const droneCrews: BuilderDroneCrewHandle[] = [];

  const tagObjectTree = (root: THREE.Object3D, meta: BuildingClickMeta) => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.buildingMeta = meta;
        interactiveBuildingMeshes.push(obj as THREE.Mesh);
      }
    });
  };

  const registerModular = (
    handle: { group: THREE.Group; blocks: StoryBlock[]; beacons: THREE.Mesh[] },
    x: number,
    z: number,
    minYear: number,
    fullYear: number,
    meta?: BuildingClickMeta,
  ) => {
    handle.group.position.set(x, 0, z);
    cityRoot.add(handle.group);
    modularBuildings.push({ blocks: handle.blocks, minYear, fullYear });
    allBeacons.push(...handle.beacons);
    if (meta) tagObjectTree(handle.group, meta);
  };

  const cvMeta: BuildingClickMeta = {
    type: 'cv',
    towerId: 'cv-tower',
    label: 'CV // EXPERIENCE & WORK',
    sublabel: 'CLICK TO OPEN CV & PROJECTS',
    anchor: new THREE.Vector3(-2.6, 3.0, 0.4),
  };

  const projectsMeta: BuildingClickMeta = {
    type: 'cv',
    towerId: 'cv-tower',
    label: 'SIDE PROJECTS & EXTRACURRICULARS',
    sublabel: 'IN PROGRESS — CLICK TO OPEN CV',
    anchor: new THREE.Vector3(-4.15, 2.3, 1.75),
  };

  const hobbiesMeta: BuildingClickMeta = {
    type: 'hobbies',
    section: 'hobbies',
    towerId: 'cv-tower',
    label: 'HOBBIES // CREATIVE STUDIO',
    sublabel: 'IN PROGRESS — CLICK TO EXPLORE HOBBIES',
    anchor: new THREE.Vector3(-6.2, 2.4, 0.85),
  };

  const upcomingBlogMeta: BuildingClickMeta = {
    type: 'blog-list',
    section: 'blog',
    towerId: 'blog-tower',
    label: 'UPCOMING BLOG // NEW DISPATCHES WIP',
    sublabel: 'ACTIVELY BUILDING — CLICK FOR ALL POSTS',
    anchor: new THREE.Vector3(1.55, 3.2, 0.35),
  };

  // --- 2A. HOBBIES BUILDING (Far-Left Upper City Studio + Builder Drones + Pink HOBBIES Hologram!) ---
  const hobbiesTower = createFinishedTower({
    width: 1.65,
    depth: 1.55,
    stories: 3,
    storyHeight: 0.58,
    tiers: 1,
    accentColor: PALETTE.pink,
    district: shared.cv,
    shared,
  });
  registerModular(hobbiesTower, -6.2, 0.85, 2018.0, 2021.0, hobbiesMeta);

  const hobbiesTopY = 0.44 + 3 * 0.58;
  const hobbiesDrones = createBuilderDroneCrew({
    width: 1.65,
    depth: 1.55,
    height: 0.62,
    accentColor: PALETTE.pink,
    droneCount: 2,
    phase: 0.4,
    shared,
  });
  hobbiesDrones.group.position.set(-6.2, hobbiesTopY, 0.85);
  cityRoot.add(hobbiesDrones.group);
  droneCrews.push(hobbiesDrones);

  const hobbiesSign = createHolographicRooftopSign({
    title: 'HOBBIES',
    subtitle: 'CRAFT & SOUND',
    accentHex: '#FF4F9A',
    accentNum: PALETTE.pink,
    width: 1.68,
    height: 0.56,
    phase: 0.0,
    shared,
  });
  hobbiesSign.group.position.set(-6.2, hobbiesTopY + 0.62, 0.85);
  cityRoot.add(hobbiesSign.group);
  holoSigns.push(hobbiesSign);
  tagObjectTree(hobbiesSign.group, hobbiesMeta);

  // --- 2B. SIDE PROJECTS & EXTRACURRICULARS BUILDING (Smaller Tech Lab + Builder Drones + Yellow PROJECTS Hologram!) ---
  const projectsTower = createFinishedTower({
    width: 1.65,
    depth: 1.5,
    stories: 2,
    storyHeight: 0.6,
    tiers: 1,
    accentColor: PALETTE.yellow,
    district: shared.site,
    shared,
  });
  registerModular(projectsTower, -4.15, 1.75, 2019.0, 2022.0, projectsMeta);

  const projectsTopY = 0.44 + 2 * 0.6;
  const projectsDrones = createBuilderDroneCrew({
    width: 1.65,
    depth: 1.5,
    height: 0.64,
    accentColor: PALETTE.yellow,
    droneCount: 2,
    phase: 2.2,
    shared,
  });
  projectsDrones.group.position.set(-4.15, projectsTopY, 1.75);
  cityRoot.add(projectsDrones.group);
  droneCrews.push(projectsDrones);

  const projectsSign = createHolographicRooftopSign({
    title: 'PROJECTS',
    subtitle: 'SIDE BUILDS',
    accentHex: '#FFE347',
    accentNum: PALETTE.yellow,
    width: 1.68,
    height: 0.56,
    phase: 1.5,
    shared,
  });
  projectsSign.group.position.set(-4.15, projectsTopY + 0.64, 1.75);
  cityRoot.add(projectsSign.group);
  holoSigns.push(projectsSign);
  tagObjectTree(projectsSign.group, projectsMeta);

  // --- 2C. CV & LINKEDIN SPIRE (Finished CV Annex topped with Clickable Floating LinkedIn "in" Hologram!) ---
  const cvSpireTower = createFinishedTower({
    width: 1.75,
    depth: 1.65,
    stories: 5,
    storyHeight: 0.6,
    tiers: 2,
    accentColor: PALETTE.cyan,
    billboard: {
      title: 'CV\nWORK',
      subtitle: 'FRED KUIV',
      code: 'EXPERIENCE',
      primary: '#2CE6FF',
      secondary: '#2146E8',
      side: 'front',
    },
    district: shared.cv,
    shared,
  });
  registerModular(cvSpireTower, -4.3, -0.95, 2018.5, 2023.0, cvMeta);

  // Floating Clickable Rooftop LinkedIn ("in") Hologram — opens Fred's LinkedIn directly in a new tab!
  const cvSpireTopY = 0.44 + 5 * 0.6 + 0.6 * 1.45;
  const linkedInHolo = createLinkedInHologram(shared);
  linkedInHolo.group.position.set(-4.38, cvSpireTopY, -1.0);
  cityRoot.add(linkedInHolo.group);
  tagObjectTree(linkedInHolo.group, {
    type: 'external-url',
    towerId: 'cv-tower',
    url: LINKEDIN_URL,
    label: 'LINKEDIN // FRED KUIV',
    sublabel: 'CLICK TO OPEN PROFILE IN NEW TAB ↗',
    anchor: new THREE.Vector3(-4.38, cvSpireTopY + 1.1, -1.0),
  });

  // Background silhouette towers for 3D depth when spinning 360°
  registerModular(
    createFinishedTower({
      width: 1.5,
      depth: 1.5,
      stories: 5,
      storyHeight: 0.6,
      tiers: 2,
      accentColor: PALETTE.cobalt,
      antenna: true,
      district: shared.bg,
      shared,
    }),
    -1.6,
    -2.9,
    2019.5,
    2022.5,
  );

  registerModular(
    createFinishedTower({
      width: 1.6,
      depth: 1.5,
      stories: 5,
      storyHeight: 0.58,
      tiers: 2,
      accentColor: PALETTE.pink,
      antenna: true,
      district: shared.bg,
      shared,
    }),
    3.1,
    -2.7,
    2020,
    2023.5,
  );

  // --- 2D. BLOG BUILDING (Front Smaller Building with Published Posts + Builder Drones + Pink BLOG Hologram!) ---
  const blogHeroTower = createFinishedTower({
    width: 1.75,
    depth: 1.65,
    stories: 3,
    storyHeight: 0.62,
    tiers: 1,
    accentColor: PALETTE.pink,
    district: shared.blog,
    shared,
  });
  registerModular(blogHeroTower, 4.15, 1.35, 2021.0, 2025.0);

  const blogSlugAnchors = new Map<string, THREE.Vector3>();
  const floorSigns = new Map<string, FloorSignHandle>();

  const BLOG_WINDOW_LABELS: { label: string; accent: string }[] = [
    { label: '01 · QUANTUM', accent: '#FF4F9A' },
    { label: '02 · HALF-BUILT', accent: '#FFE347' },
    { label: '03 · WEBGL PBR', accent: '#2CE6FF' },
  ];

  // Assign each of the 3 main stories (blocks[1..3]) 1-to-1 to a published blog post!
  blogHeroTower.blocks.forEach((blk, idx) => {
    const isMainStory = idx >= 1 && idx <= 3;
    const postIdx = Math.min(BLOG_POSTS.length - 1, Math.max(0, idx - 1));
    const post = BLOG_POSTS[postIdx];
    const storyNum = String(postIdx + 1).padStart(2, '0');
    const floorKey = `blog-floor-${idx}`;
    const anchor = new THREE.Vector3(4.15, Math.max(0.8, blk.targetY + 0.35), 1.35);
    if (!blogSlugAnchors.has(post.slug) && isMainStory) {
      blogSlugAnchors.set(post.slug, anchor.clone());
    }

    if (isMainStory) {
      const winMeta = BLOG_WINDOW_LABELS[postIdx % BLOG_WINDOW_LABELS.length];
      const sign = createFloorWindowSign({
        text: winMeta.label,
        width: 1.75,
        depth: 1.65,
        storyHeight: 0.62,
        accentColor: winMeta.accent,
      });
      blk.group.add(sign.group);
      floorSigns.set(floorKey, sign);
    }

    tagObjectTree(blk.group, {
      type: 'blog-post',
      towerId: 'blog-tower',
      floorKey,
      slug: post.slug,
      label: `BLOG ${storyNum} · ${post.title.toUpperCase()}`,
      sublabel: `${post.tag} · ${post.date} — CLICK TO READ`,
      anchor,
    });
  });

  // Lively builder drones + holographic rooftop "BLOG" sign on top of the published Blog building!
  const blogTopY = 0.44 + 3 * 0.62;
  const blogDrones = createBuilderDroneCrew({
    width: 1.75,
    depth: 1.65,
    height: 0.58,
    accentColor: PALETTE.cyan,
    droneCount: 2,
    phase: 3.8,
    shared,
  });
  blogDrones.group.position.set(4.15, blogTopY, 1.35);
  cityRoot.add(blogDrones.group);
  droneCrews.push(blogDrones);

  const blogSign = createHolographicRooftopSign({
    title: 'BLOG',
    subtitle: 'DISPATCHES',
    accentHex: '#FF4F9A',
    accentNum: PALETTE.pink,
    width: 1.65,
    height: 0.56,
    phase: 2.9,
    shared,
  });
  blogSign.group.position.set(4.15, blogTopY + 0.58, 1.35);
  cityRoot.add(blogSign.group);
  holoSigns.push(blogSign);
  tagObjectTree(blogSign.group, {
    type: 'blog-list',
    section: 'blog',
    towerId: 'blog-tower',
    label: 'BLOG // ALL DISPATCHES',
    sublabel: 'CLICK TO BROWSE ESSAYS',
    anchor: new THREE.Vector3(4.15, blogTopY + 1.2, 1.35),
  });

  // Far-right studio pavilion beneath the Quantum Superposition Future Houses
  registerModular(
    createFinishedTower({
      width: 2.0,
      depth: 1.4,
      stories: 2,
      storyHeight: 0.56,
      tiers: 1,
      accentColor: PALETTE.cyan,
      helipad: true,
      district: shared.blog,
      shared,
    }),
    6.6,
    -0.65,
    2022,
    2025,
    {
      type: 'blog-post',
      towerId: 'blog-tower',
      slug: BLOG_POSTS[2].slug,
      label: `BLOG · ${BLOG_POSTS[2].title.toUpperCase()}`,
      sublabel: `${BLOG_POSTS[2].tag} — CLICK TO READ`,
      anchor: new THREE.Vector3(6.6, 1.0, -0.65),
    },
  );

  // --- 3. CENTERPIECE IN-CONSTRUCTION HERO TOWERS (CV HERO + UPCOMING BLOG TOWER) & TWIN CRANES ---
  const constructionTowers: ConstructionTowerHandle[] = [];

  // Left centerpiece under-construction tower = CV & CAREER IN PROGRESS (actively built by Left Crane!)
  const leftConstruct = createUnderConstructionTower({
    width: 1.85,
    depth: 1.85,
    solidStories: 4,
    openFloors: 4,
    floorHeight: 0.58,
    withGlowingCube: false,
    district: shared.cv,
    shared,
  });
  registerModular(leftConstruct, -1.25, 0.45, 2021, 2026, cvMeta);
  constructionTowers.push(leftConstruct);

  // Right centerpiece under-construction tower = UPCOMING BLOG / NEW WORK IN PROGRESS (actively built by Right Crane!)
  const rightConstruct = createUnderConstructionTower({
    width: 1.85,
    depth: 1.85,
    solidStories: 4,
    openFloors: 4,
    floorHeight: 0.58,
    withGlowingCube: true,
    district: shared.blog,
    shared,
  });
  registerModular(rightConstruct, 1.55, 0.35, 2022, 2026, upcomingBlogMeta);
  constructionTowers.push(rightConstruct);

  // Twin PBR Industrial Acid Yellow Lattice Cranes — staggered vertically (7.95 vs 6.75)
  // AND separated horizontally (6.70 units apart > 6.10 combined jib reach) so they NEVER collide!
  const cranes: LatticeCraneHandle[] = [];

  const craneLeft = createLatticeCrane({
    mastHeight: 7.95,
    jibLength: 3.05,
    rotationY: -0.704,
    shared,
  });
  craneLeft.group.position.set(-3.25, 0, -1.25);
  cityRoot.add(craneLeft.group);
  cranes.push(craneLeft);
  allBeacons.push(craneLeft.beacon);

  const craneRight = createLatticeCrane({
    mastHeight: 6.75,
    jibLength: 3.05,
    rotationY: -2.473,
    shared,
  });
  craneRight.group.position.set(3.45, 0, -1.15);
  cityRoot.add(craneRight.group);
  cranes.push(craneRight);
  allBeacons.push(craneRight.beacon);

  // --- 4. HOLOGRAPHIC PINK QUANTUM SUPERPOSITION FUTURE HOUSES ---
  const superpositionHouses: SuperpositionHouseHandle[] = [];

  const houseA = createSuperpositionHouse({
    width: 2.1,
    depth: 1.7,
    wallHeight: 1.3,
    roofHeight: 0.9,
    phase: 0.0,
  });
  houseA.baseY = 3.15;
  houseA.group.position.set(6.0, houseA.baseY, 0.3);
  houseA.group.rotation.y = -0.32;
  cityRoot.add(houseA.group);
  superpositionHouses.push(houseA);

  const houseB = createSuperpositionHouse({
    width: 1.9,
    depth: 1.55,
    wallHeight: 1.15,
    roofHeight: 0.8,
    phase: 2.1,
  });
  houseB.baseY = 2.05;
  houseB.group.position.set(7.95, houseB.baseY, 1.85);
  houseB.group.rotation.y = -0.32;
  cityRoot.add(houseB.group);
  superpositionHouses.push(houseB);

  // --- 5. NANOTECH UNDERWORLD CHASSIS & INTERACTIVE IDEA PODS ---
  const swarm = buildIdeaSwarm(slabW, slabD, shared);
  cityRoot.add(swarm.group);

  // --- 6. SUBTLE ATMOSPHERIC RAIN / HAZE MOTES ---
  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 32;
    motePos[i * 3 + 1] = -6 + Math.random() * 18;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 24;
  }
  const moteGeom = new THREE.BufferGeometry();
  moteGeom.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0x9fb8ff,
    size: 0.055,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const atmosphericMotes = new THREE.Points(moteGeom, moteMat);
  scene.add(atmosphericMotes);

  // World-space anchor points on hero towers for the live dotted yellow drawer leader line
  const TOWER_ANCHORS: Record<TowerFocusId, THREE.Vector3> = {
    'cv-tower': new THREE.Vector3(-2.7, 2.9, 0.9),
    'site-tower': new THREE.Vector3(2.4, 2.5, 1.1),
    'blog-tower': new THREE.Vector3(5.0, 2.6, 0.3),
  };

  function getTowerAnchor(id: TowerFocusId): THREE.Vector3 {
    return TOWER_ANCHORS[id].clone();
  }

  function getBlogFloorCameraPose(slug: string): CameraPose {
    const anchor = blogSlugAnchors.get(slug) ?? new THREE.Vector3(4.2, 2.4, -0.4);
    return {
      position: new THREE.Vector3(anchor.x + 6.2, anchor.y + 1.5, anchor.z + 9.4),
      target: new THREE.Vector3(anchor.x, anchor.y, anchor.z),
    };
  }

  const districtHandles: { id: TowerFocusId | 'bg'; handle: DistrictMaterialHandle }[] = [
    { id: 'cv-tower', handle: shared.cv },
    { id: 'site-tower', handle: shared.site },
    { id: 'blog-tower', handle: shared.blog },
    { id: 'bg', handle: shared.bg },
  ];

  // Pre-allocated colors for zero-GC smooth Dark <-> Blade Runner 2049 Light Mode transitions
  const colFogDark = new THREE.Color(0x0f0e1a);
  const colFogDay = new THREE.Color(0xc86728); // Iconic Blade Runner 2049 orange-brownish dust mist
  const colBgDark = new THREE.Color(PALETTE.void);
  const colBgDay = new THREE.Color(0x9e4b1c);
  const colHemiSkyDark = new THREE.Color(0x5275ff);
  const colHemiSkyDay = new THREE.Color(0xffd28a);
  const colHemiGndDark = new THREE.Color(0x2a1428);
  const colHemiGndDay = new THREE.Color(0x5c2b16);
  const colKeyDark = new THREE.Color(0xfff1d6);
  const colKeyDay = new THREE.Color(0xffdba0);
  const colRimDark = new THREE.Color(PALETTE.cobalt);
  const colRimDay = new THREE.Color(0xff9b4a);
  const colMoteDark = new THREE.Color(0x9fb8ff);
  const colMoteDay = new THREE.Color(0xffcf88);
  const colDeckDark = new THREE.Color(0xcfd4e3);
  const colDeckDay = new THREE.Color(0xe6bfa0);

  // --- UPDATE LOOP ---
  function update(
    elapsed: number,
    dt: number,
    year: number,
    activeFilter: InputCategory | 'ALL',
    selectedCellId: string | null,
    hoveredCellId: string | null,
    cameraQuaternion: THREE.Quaternion,
    drawerOpen: boolean,
    focusedTower: TowerFocusId | null,
    hoveredFloorKey: string | null,
    lightMix: number,
  ) {
    const smooth = 1 - Math.exp(-dt * 7);

    // Smoothly blend sky, fog, lighting rig, dust motes & wet/dusty deck for Dark vs 2049 Light Mode!
    skyMat.uniforms.uLightMix.value = lightMix;
    fog.color.copy(colFogDark).lerp(colFogDay, lightMix);
    fog.density = THREE.MathUtils.lerp(0.0115, 0.0145, lightMix);
    (scene.background as THREE.Color).copy(colBgDark).lerp(colBgDay, lightMix);

    hemiLight.color.copy(colHemiSkyDark).lerp(colHemiSkyDay, lightMix);
    hemiLight.groundColor.copy(colHemiGndDark).lerp(colHemiGndDay, lightMix);
    hemiLight.intensity = THREE.MathUtils.lerp(0.85, 1.55, lightMix);

    keyLight.color.copy(colKeyDark).lerp(colKeyDay, lightMix);
    keyLight.intensity = THREE.MathUtils.lerp(2.35, 3.35, lightMix);

    rimLight.color.copy(colRimDark).lerp(colRimDay, lightMix);
    rimLight.intensity = THREE.MathUtils.lerp(1.75, 1.45, lightMix);

    siteFloodLight.intensity = THREE.MathUtils.lerp(14, 7.5, lightMix);
    cvNeonLight.intensity = THREE.MathUtils.lerp(13, 6.5, lightMix);
    shared.wetDeck.color.copy(colDeckDark).lerp(colDeckDay, lightMix);
    moteMat.color.copy(colMoteDark).lerp(colMoteDay, lightMix);
    moteMat.opacity = THREE.MathUtils.lerp(0.28, 0.42, lightMix);

    // Per-floor hover glow on Blog Tower stories
    for (const [key, sign] of floorSigns.entries()) {
      const target = key === hoveredFloorKey ? 1.0 : 0.0;
      sign.hoverVal += (target - sign.hoverVal) * Math.min(1, dt * 12);
      sign.glowMat.opacity = sign.hoverVal * 0.38;
      sign.frameMat.opacity = sign.hoverVal * 0.95;
    }

    // Per-district PBR dimming & electric Cobalt highlight
    for (const d of districtHandles) {
      const isFocused = focusedTower !== null && d.id === focusedTower;
      const targetDim = drawerOpen ? (isFocused ? 0.0 : 0.88) : 0.0;
      const targetHi = isFocused ? (drawerOpen ? 0.82 : 0.42) : 0.0;
      updateDistrictPBRState(d.handle, targetDim, targetHi, smooth, lightMix);
    }

    // Modular story-by-story Time Scrubber assembly
    for (const b of modularBuildings) {
      const progress = (year - b.minYear) / Math.max(0.5, b.fullYear - b.minYear);
      updateModularAssembly(b.blocks, progress, dt);
    }

    // Lively multi-phase construction choreography: each crane slews out to fetch a
    // glowing steel module, carries it over its dedicated Age-22 tower, lowers it onto
    // the roof deck with a brief welding spark flash, and hoists back up for the next load!
    const animateCraneCycle = (
      crane: LatticeCraneHandle,
      cycleOffset: number,
      cycleDuration: number,
      pickAngle: number,
      dropAngle: number,
      pickTrolley: number,
      dropTrolley: number,
      travelHoist: number,
      pickHoist: number,
      dropHoist: number,
    ) => {
      const t = ((elapsed / cycleDuration) + cycleOffset) % 1.0;
      const ease = (x: number) => x * x * (3 - 2 * x);

      let angle = dropAngle;
      let trolley = dropTrolley;
      let hoist = travelHoist;
      let carrying = true;
      let welding = false;

      if (t < 0.24) {
        // Phase 1: Slew from pickup staging area to target tower while carrying module
        const u = ease(t / 0.24);
        angle = THREE.MathUtils.lerp(pickAngle, dropAngle, u);
        trolley = THREE.MathUtils.lerp(pickTrolley, dropTrolley, u);
        hoist = travelHoist;
        carrying = true;
      } else if (t < 0.42) {
        // Phase 2: Winch module down gently onto the open tower deck
        const u = ease((t - 0.24) / 0.18);
        angle = dropAngle;
        trolley = dropTrolley;
        hoist = THREE.MathUtils.lerp(travelHoist, dropHoist, u);
        carrying = true;
      } else if (t < 0.54) {
        // Phase 3: Lock-in & weld module onto tower (brief cyan spark flicker!)
        angle = dropAngle;
        trolley = dropTrolley;
        hoist = dropHoist;
        carrying = t < 0.51;
        welding = true;
      } else if (t < 0.66) {
        // Phase 4: Hoist empty hook back up clear of scaffolding
        const u = ease((t - 0.54) / 0.12);
        angle = dropAngle;
        trolley = dropTrolley;
        hoist = THREE.MathUtils.lerp(dropHoist, travelHoist, u);
        carrying = false;
      } else if (t < 0.86) {
        // Phase 5: Slew empty boom back out to staging zone to grab next module
        const u = ease((t - 0.66) / 0.2);
        angle = THREE.MathUtils.lerp(dropAngle, pickAngle, u);
        trolley = THREE.MathUtils.lerp(dropTrolley, pickTrolley, u);
        hoist = travelHoist;
        carrying = false;
      } else {
        // Phase 6: Dip down and lift the next glowing module
        const local = (t - 0.86) / 0.14;
        const dip = Math.sin(local * Math.PI);
        angle = pickAngle;
        trolley = pickTrolley;
        hoist = THREE.MathUtils.lerp(travelHoist, pickHoist, dip);
        carrying = local > 0.5;
      }

      crane.jibPivot.rotation.y = angle;
      crane.hookGroup.position.x = trolley;
      crane.setHoistLength(hoist);
      crane.payloadGroup.visible = carrying;

      // Subtle natural pendulum sway on the hoist cable during slewing
      crane.hookGroup.rotation.z = Math.sin(elapsed * 2.1 + cycleOffset * 6) * 0.025;

      // Intermittent welding spark flash during module lock-in
      if (welding) {
        const flicker = Math.sin(elapsed * 42 + cycleOffset * 10) > 0.1;
        crane.weldGlow.visible = flicker;
        crane.weldGlow.scale.setScalar(0.75 + Math.random() * 0.65);
      } else {
        crane.weldGlow.visible = false;
      }
    };

    // Left crane (tall, mast 7.95) actively building leftConstruct (-1.25, 0.45)
    animateCraneCycle(cranes[0], 0.0, 15.0, -1.24, -0.704, 2.15, 2.62, 1.05, 2.45, 2.2);
    // Right crane (lower, mast 6.75) actively building rightConstruct (1.55, 0.35), offset in phase!
    animateCraneCycle(cranes[1], 0.48, 13.5, -1.92, -2.473, 2.05, 2.42, 0.62, 1.85, 1.12);

    if (rightConstruct.hoistedCube) {
      rightConstruct.hoistedCube.rotation.y = elapsed * 0.45;
      rightConstruct.hoistedCube.position.y = 0.52 + Math.sin(elapsed * 1.8) * 0.08;
    }

    // Animate rooftop LinkedIn hologram, floating holographic building signs & autonomous builder drones!
    linkedInHolo.update(elapsed);
    for (const hs of holoSigns) {
      hs.signMesh.position.y = hs.baseY + Math.sin(elapsed * 2.2 + hs.phase) * 0.055;
      hs.signMesh.quaternion.copy(cameraQuaternion);
    }
    for (const crew of droneCrews) {
      crew.update(elapsed);
    }

    // Blinking Blade Runner aviation warning beacons on rooftops & crane peaks
    for (let i = 0; i < allBeacons.length; i++) {
      const blink = Math.sin(elapsed * 3.2 + i * 1.7) > 0.25 ? 1.0 : 0.15;
      const mat = allBeacons[i].material as THREE.MeshBasicMaterial;
      mat.color.setRGB(2.2 * blink, 0.35 * blink, 0.5 * blink);
    }

    // Distant flying spinners gliding smoothly around the skyline
    for (const sp of spinners) {
      sp.angle += sp.speed * dt;
      const x = Math.cos(sp.angle) * sp.radius;
      const z = Math.sin(sp.angle) * sp.radius;
      sp.mesh.position.set(x, sp.y + Math.sin(elapsed * 0.8 + sp.radius) * 0.25, z);
      sp.mesh.rotation.y = -sp.angle + (sp.speed > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    }

    // Gentle rain / haze drift
    const mAttr = moteGeom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < moteCount; i++) {
      let y = mAttr.getY(i) - dt * 1.35;
      if (y < -6.5) y = 12.0;
      mAttr.setY(i, y);
    }
    mAttr.needsUpdate = true;

    // Subtle living pulse on practical cyberpunk lights
    pinkHoloLight.intensity = 11.5 + Math.sin(elapsed * 2.3) * 1.8;
    underworldReactorLight.intensity = 15.5 + Math.sin(elapsed * 1.6) * 2.2;

    // Holographic Quantum Superposition Houses
    const futureBoost = THREE.MathUtils.clamp((year - 2026) / 2, 0, 1);
    for (const h of superpositionHouses) {
      const targetCollapse = h.collapsed ? 1.0 : futureBoost * 0.85;
      h.collapseValue += (targetCollapse - h.collapseValue) * Math.min(1, dt * 5);

      const spread = 1.0 - h.collapseValue;
      h.group.position.y = h.baseY + Math.sin(elapsed * 1.3 + h.phase) * 0.14 * spread;
      h.ghostA.position.x = (-0.18 + Math.sin(elapsed * 1.7 + h.phase) * 0.06) * spread;
      h.ghostB.position.x = (0.2 + Math.cos(elapsed * 1.5 + h.phase) * 0.06) * spread;
      h.ghostA.position.z = 0.08 * spread;
      h.ghostB.position.z = -0.1 * spread;

      for (const m of h.materials) {
        m.uniforms.uTime.value = elapsed;
        m.uniforms.uCollapse.value = h.collapseValue;
      }
    }

    // Nanotech underworld & Idea Pods
    swarm.update(
      elapsed,
      dt,
      year,
      activeFilter,
      selectedCellId,
      hoveredCellId,
      cameraQuaternion,
    );

    // Circuit-board ground network: accelerate energy flow when inspecting an idea cell or tower!
    const energyBoost = selectedCellId || hoveredCellId ? 1.0 : focusedTower ? 0.55 : 0.0;
    circuitBoard.update(elapsed, dt, energyBoost);
  }

  return {
    scene,
    cityRoot,
    superpositionHouses,
    interactiveBuildingMeshes,
    swarm,
    getTowerAnchor,
    getBlogFloorCameraPose,
    update,
  };
}
