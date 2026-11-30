import * as THREE from 'three';
import {
  PALETTE,
  createArchitecturalMaterial,
  createGlowMaterial,
  createInkEdgeMaterial,
} from './materials';
import {
  type ConstructionTowerHandle,
  type FloorSignHandle,
  type LatticeCraneHandle,
  type StoryBlock,
  type SuperpositionHouseHandle,
  createFinishedTower,
  createFloorWindowSign,
  createLatticeCrane,
  createStreetBlockPlate,
  createStreetSign,
  createSuperpositionHouse,
  createUnderConstructionTower,
  updateModularAssembly,
} from './architecturalKit';
import { type IdeaSwarmHandle, buildIdeaSwarm } from './ideaSwarm';
import type { InputCategory } from '../../data/swarmInputs';
import { BLOG_POSTS } from '../../data/portfolio';

export type CameraPreset =
  | 'sideview'
  | 'isometric'
  | 'rooftop'
  | 'swarm'
  | 'drawer'
  | 'drawer-swarm';
export type TowerFocusId = 'cv-tower' | 'site-tower' | 'blog-tower';

export interface BuildingClickMeta {
  type: 'cv' | 'blog-post' | 'district-group';
  section?: 'cv' | 'blog';
  towerId: TowerFocusId;
  floorKey?: string;
  label: string;
  sublabel: string;
  slug?: string;
  anchor: THREE.Vector3;
}

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export const CAMERA_POSES: Record<CameraPreset, CameraPose> = {
  // Balanced hero sideview framing both the upper city AND the lower glowing cell swarm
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
  // Underside focus: frames Voronoi canopy across top 25% & luminous idea cells front-and-center
  swarm: {
    position: new THREE.Vector3(0.6, -3.5, 18.8),
    target: new THREE.Vector3(0.2, -3.1, 0),
  },
  // Drawer-open isometric focus for CV & BLOG: shifts the city cleanly to the left 50%
  drawer: {
    position: new THREE.Vector3(16.5, 11.4, 24.5),
    target: new THREE.Vector3(5.8, 2.2, 0.2),
  },
  // Drawer-open underside focus for LINKS & HOBBIES: pivots under the city & shifts swarm left!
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
  ) => void;
}

export function buildCityScene(): CitySceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const cityRoot = new THREE.Group();
  scene.add(cityRoot);

  // Per-district architectural cel materials for selective dimming & causality highlighting
  const matCV = createArchitecturalMaterial();
  const matSite = createArchitecturalMaterial();
  const matBlog = createArchitecturalMaterial();
  const matBg = createArchitecturalMaterial();
  const inkMat = createInkEdgeMaterial();

  // --- 1. FLOATING CITY PLATFORM SLAB (Split Cobalt Left / Warm Cream Right) ---
  const slabW = 17.6;
  const slabD = 10.6;
  const slabH = 0.34;

  const leftSlabGeom = new THREE.BoxGeometry(slabW * 0.5, slabH, slabD);
  const leftSlab = new THREE.Mesh(
    leftSlabGeom,
    new THREE.MeshBasicMaterial({ color: PALETTE.cobalt }),
  );
  leftSlab.position.set(-slabW * 0.25, -slabH * 0.5, 0);
  leftSlab.add(new THREE.LineSegments(new THREE.EdgesGeometry(leftSlabGeom), inkMat));
  cityRoot.add(leftSlab);

  const rightSlabGeom = new THREE.BoxGeometry(slabW * 0.5, slabH, slabD);
  const rightSlab = new THREE.Mesh(
    rightSlabGeom,
    new THREE.MeshBasicMaterial({ color: PALETTE.paper }),
  );
  rightSlab.position.set(slabW * 0.25, -slabH * 0.5, 0);
  rightSlab.add(new THREE.LineSegments(new THREE.EdgesGeometry(rightSlabGeom), inkMat));
  cityRoot.add(rightSlab);

  // Crisp etched street grid on top of platform
  const gridPts: number[] = [];
  const gy = 0.015;
  for (let x = -slabW * 0.5 + 1.46; x < slabW * 0.5; x += 1.46) {
    gridPts.push(x, gy, -slabD * 0.5, x, gy, slabD * 0.5);
  }
  for (let z = -slabD * 0.5 + 1.5; z < slabD * 0.5; z += 1.5) {
    gridPts.push(-slabW * 0.5, gy, z, slabW * 0.5, gy, z);
  }
  const gridGeom = new THREE.BufferGeometry();
  gridGeom.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  cityRoot.add(new THREE.LineSegments(gridGeom, createInkEdgeMaterial(0.35)));

  // --- 1B. GROUND STREET BLOCK MARKINGS & STREET SIGN TOTEMS ---
  const cvPlate = createStreetBlockPlate({
    label: 'CV // CAREER AVE',
    sublabel: 'BLOCK 01 · WORK & MILESTONES',
    width: 3.7,
    depth: 1.35,
    bgColor: '#FFF8E9',
    fgColor: '#191719',
    accentColor: '#FFE347',
  });
  cvPlate.position.set(-5.6, 0.025, 4.1);
  cityRoot.add(cvPlate);

  const buildPlate = createStreetBlockPlate({
    label: 'AGE 22 // SITE 02',
    sublabel: 'ACTIVE CONSTRUCTION · QUANTUM',
    width: 3.9,
    depth: 1.35,
    bgColor: '#191719',
    fgColor: '#FFF8E9',
    accentColor: '#FFE347',
  });
  buildPlate.position.set(0.15, 0.025, 4.1);
  cityRoot.add(buildPlate);

  const blogPlate = createStreetBlockPlate({
    label: 'BLOG // DISPATCH SQ',
    sublabel: 'BLOCK 03 · ESSAYS & NOTES',
    width: 3.6,
    depth: 1.35,
    bgColor: '#2146E8',
    fgColor: '#FFF8E9',
    accentColor: '#FF4F9A',
  });
  blogPlate.position.set(5.45, 0.025, 4.1);
  cityRoot.add(blogPlate);

  // Minimalist upright street signs at block corners
  const signCV = createStreetSign({ text: '01 · CAREER AVE', accentColor: PALETTE.yellow });
  signCV.position.set(-7.6, 0, 3.1);
  cityRoot.add(signCV);

  const signSite = createStreetSign({ text: '02 · AGE 22 SITE', accentColor: PALETTE.pink });
  signSite.position.set(-1.95, 0, 3.1);
  cityRoot.add(signSite);

  const signBlog = createStreetSign({ text: '03 · DISPATCH SQ', accentColor: PALETTE.cobalt });
  signBlog.position.set(3.45, 0, 3.1);
  cityRoot.add(signBlog);

  // Subtle glowing Acid Yellow horizon accent line behind city
  const horizonGeom = new THREE.PlaneGeometry(48, 0.045);
  const horizonBar = new THREE.Mesh(horizonGeom, createGlowMaterial(PALETTE.yellow, 1.35));
  horizonBar.position.set(0, -0.02, -8.0);
  cityRoot.add(horizonBar);

  // --- 2. COMPLETED ARCHITECTURAL SKYLINE (MODULAR STORY-BY-STORY) ---
  const modularBuildings: ModularBuildingEntry[] = [];
  const interactiveBuildingMeshes: THREE.Mesh[] = [];

  const tagObjectTree = (root: THREE.Object3D, meta: BuildingClickMeta) => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.userData.buildingMeta = meta;
        interactiveBuildingMeshes.push(obj as THREE.Mesh);
      }
    });
  };

  const registerModular = (
    handle: { group: THREE.Group; blocks: StoryBlock[] },
    x: number,
    z: number,
    minYear: number,
    fullYear: number,
    meta?: BuildingClickMeta,
  ) => {
    handle.group.position.set(x, 0, z);
    cityRoot.add(handle.group);
    modularBuildings.push({ blocks: handle.blocks, minYear, fullYear });
    if (meta) tagObjectTree(handle.group, meta);
  };

  const cvMeta: BuildingClickMeta = {
    type: 'cv',
    towerId: 'cv-tower',
    label: '01 · CAREER AVE — CV & WORK',
    sublabel: 'CLICK TO OPEN CV',
    anchor: new THREE.Vector3(-2.7, 2.9, 0.9),
  };

  const siteMeta: BuildingClickMeta = {
    type: 'cv',
    towerId: 'site-tower',
    label: '02 · AGE 22 SITE — QUANTUM EXCHANGE',
    sublabel: 'CLICK TO OPEN CV',
    anchor: new THREE.Vector3(2.4, 2.5, 1.1),
  };

  // Far-left low modernist block (early foundations)
  registerModular(
    createFinishedTower({
      width: 1.55,
      depth: 1.55,
      stories: 3,
      storyHeight: 0.62,
      tiers: 1,
      windowStyle: 'grid',
      material: matCV,
      inkMaterial: inkMat,
    }),
    -7.0,
    0.4,
    2017.5,
    2019.5,
    cvMeta,
  );

  // Left-wing tall stepped skyscraper with spire
  registerModular(
    createFinishedTower({
      width: 1.65,
      depth: 1.65,
      stories: 6,
      storyHeight: 0.6,
      tiers: 3,
      windowStyle: 'ribbons',
      antenna: true,
      material: matCV,
      inkMaterial: inkMat,
    }),
    -5.4,
    -1.0,
    2018,
    2022,
    cvMeta,
  );

  // Left-mid bold tower (CV Spire Hero)
  registerModular(
    createFinishedTower({
      width: 1.75,
      depth: 1.55,
      stories: 7,
      storyHeight: 0.6,
      tiers: 2,
      windowStyle: 'ribbons',
      antenna: true,
      material: matCV,
      inkMaterial: inkMat,
    }),
    -3.55,
    0.2,
    2019,
    2023.2,
    cvMeta,
  );

  // Left foreground podium
  registerModular(
    createFinishedTower({
      width: 1.75,
      depth: 1.5,
      stories: 2,
      storyHeight: 0.62,
      tiers: 1,
      windowStyle: 'grid',
      material: matCV,
      inkMaterial: inkMat,
    }),
    -5.15,
    1.85,
    2018.2,
    2020.5,
    cvMeta,
  );

  // Background silhouette towers for 3D depth when spinning 360°
  registerModular(
    createFinishedTower({
      width: 1.5,
      depth: 1.5,
      stories: 5,
      storyHeight: 0.6,
      tiers: 2,
      windowStyle: 'ribbons',
      material: matBg,
      inkMaterial: inkMat,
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
      windowStyle: 'grid',
      material: matBg,
      inkMaterial: inkMat,
    }),
    3.1,
    -2.7,
    2020,
    2023.5,
  );

  // Right-wing finished tower (Blog / Dispatch Hero — EACH LEVEL = A BLOG POST!)
  const blogHeroTower = createFinishedTower({
    width: 1.65,
    depth: 1.65,
    stories: 6,
    storyHeight: 0.58,
    tiers: 2,
    windowStyle: 'ribbons',
    material: matBlog,
    inkMaterial: inkMat,
  });
  registerModular(blogHeroTower, 4.2, -0.4, 2020.5, 2024.5);

  // Map individual stories of the Blog Hero Tower to specific blog posts,
  // with crisp printed window lettering + per-floor hover glow!
  const blogSlugAnchors = new Map<string, THREE.Vector3>();
  const floorSigns = new Map<string, FloorSignHandle>();

  const BLOG_WINDOW_LABELS: { label: string; accent: string }[] = [
    { label: '01 · QUANTUM', accent: '#FF4F9A' },
    { label: '02 · HALF-BUILT', accent: '#FFE347' },
    { label: '03 · WEBGL CEL', accent: '#2146E8' },
  ];

  // Assign stories 1..6 (blocks[1..6]) cleanly: 2 stories per post, with window signage on the primary story!
  blogHeroTower.blocks.forEach((blk, idx) => {
    const isMainStory = idx >= 1 && idx <= 6;
    const postIdx = Math.min(
      BLOG_POSTS.length - 1,
      Math.floor((Math.max(0, idx - 1) / 6) * BLOG_POSTS.length),
    );
    const post = BLOG_POSTS[postIdx];
    const storyNum = String(idx + 1).padStart(2, '0');
    const floorKey = `blog-floor-${idx}`;
    const anchor = new THREE.Vector3(4.2, Math.max(0.8, blk.targetY + 0.35), -0.4);
    if (!blogSlugAnchors.has(post.slug) && isMainStory) {
      blogSlugAnchors.set(post.slug, anchor.clone());
    }

    // Attach crisp architectural window lettering & per-floor hover glow onto main story blocks
    if (isMainStory) {
      const winMeta = BLOG_WINDOW_LABELS[postIdx % BLOG_WINDOW_LABELS.length];
      const showWindowText = idx === 1 || idx === 3 || idx === 5;
      const sign = createFloorWindowSign({
        text: showWindowText ? winMeta.label : `BLOG // ${post.tag}`,
        width: 1.65,
        depth: 1.65,
        storyHeight: 0.58,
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
      label: `FLOOR ${storyNum} · ${post.title.toUpperCase()}`,
      sublabel: `${post.tag} · ${post.date} — CLICK TO READ`,
      anchor,
    });
  });

  // Generous invisible 3D district hit-pads over the wider ground area beneath each block
  // so clicking anywhere on the street block / plaza reliably opens the right-side group drawer!
  const addDistrictHitPad = (
    x: number,
    z: number,
    w: number,
    d: number,
    meta: BuildingClickMeta,
  ) => {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.55, d),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    pad.position.set(x, 0.25, z);
    cityRoot.add(pad);
    tagObjectTree(pad, meta);
  };

  const cvDistrictMeta: BuildingClickMeta = {
    type: 'district-group',
    section: 'cv',
    towerId: 'cv-tower',
    label: '01 · CAREER AVE (DISTRICT)',
    sublabel: 'CLICK TO OPEN CV SIDEBAR',
    anchor: new THREE.Vector3(-2.7, 2.9, 0.9),
  };
  const siteDistrictMeta: BuildingClickMeta = {
    type: 'district-group',
    section: 'cv',
    towerId: 'site-tower',
    label: '02 · AGE 22 SITE (DISTRICT)',
    sublabel: 'CLICK TO OPEN CV SIDEBAR',
    anchor: new THREE.Vector3(2.4, 2.5, 1.1),
  };
  const blogDistrictMeta: BuildingClickMeta = {
    type: 'district-group',
    section: 'blog',
    towerId: 'blog-tower',
    label: '03 · DISPATCH SQ (ALL BLOG POSTS)',
    sublabel: 'CLICK TO OPEN BLOG LIST',
    anchor: new THREE.Vector3(5.0, 2.6, 0.3),
  };

  tagObjectTree(cvPlate, cvDistrictMeta);
  tagObjectTree(signCV, cvDistrictMeta);
  addDistrictHitPad(-5.6, 3.6, 4.8, 2.8, cvDistrictMeta);

  tagObjectTree(buildPlate, siteDistrictMeta);
  tagObjectTree(signSite, siteDistrictMeta);
  addDistrictHitPad(0.15, 3.6, 4.8, 2.8, siteDistrictMeta);

  tagObjectTree(blogPlate, blogDistrictMeta);
  tagObjectTree(signBlog, blogDistrictMeta);
  addDistrictHitPad(5.45, 3.6, 5.2, 2.8, blogDistrictMeta);

  // Right-wing mid pavilion (also opens Blog post 2)
  registerModular(
    createFinishedTower({
      width: 1.55,
      depth: 1.5,
      stories: 3,
      storyHeight: 0.6,
      tiers: 1,
      windowStyle: 'grid',
      material: matBlog,
      inkMaterial: inkMat,
    }),
    5.5,
    1.55,
    2021.5,
    2024.2,
    {
      type: 'blog-post',
      towerId: 'blog-tower',
      slug: BLOG_POSTS[1].slug,
      label: `BLOG · ${BLOG_POSTS[1].title.toUpperCase()}`,
      sublabel: `${BLOG_POSTS[1].tag} — CLICK TO READ`,
      anchor: new THREE.Vector3(6.2, 1.5, 1.9),
    },
  );

  // Far-right low studio block (opens Blog post 3)
  registerModular(
    createFinishedTower({
      width: 2.0,
      depth: 1.4,
      stories: 2,
      storyHeight: 0.56,
      tiers: 1,
      windowStyle: 'grid',
      material: matBlog,
      inkMaterial: inkMat,
    }),
    6.9,
    -0.7,
    2022,
    2025,
    {
      type: 'blog-post',
      towerId: 'blog-tower',
      slug: BLOG_POSTS[2].slug,
      label: `BLOG · ${BLOG_POSTS[2].title.toUpperCase()}`,
      sublabel: `${BLOG_POSTS[2].tag} — CLICK TO READ`,
      anchor: new THREE.Vector3(7.4, 1.0, -0.2),
    },
  );

  // --- 3. CENTERPIECE AGE-22 UNDER-CONSTRUCTION TOWERS & TWIN CRANES ---
  const constructionTowers: ConstructionTowerHandle[] = [];

  const leftConstruct = createUnderConstructionTower({
    width: 1.85,
    depth: 1.85,
    solidStories: 4,
    openFloors: 4,
    floorHeight: 0.58,
    withGlowingCube: false,
    material: matSite,
    inkMaterial: inkMat,
  });
  registerModular(leftConstruct, -1.25, 0.45, 2021, 2026, siteMeta);
  constructionTowers.push(leftConstruct);

  const rightConstruct = createUnderConstructionTower({
    width: 1.85,
    depth: 1.85,
    solidStories: 4,
    openFloors: 4,
    floorHeight: 0.58,
    withGlowingCube: true,
    material: matSite,
    inkMaterial: inkMat,
  });
  registerModular(rightConstruct, 1.55, 0.35, 2022, 2026, siteMeta);
  constructionTowers.push(rightConstruct);

  // Twin Acid Lemon Yellow Lattice Cranes
  const cranes: LatticeCraneHandle[] = [];

  const craneLeft = createLatticeCrane({
    mastHeight: 7.2,
    jibLength: 3.3,
    rotationY: -0.25,
  });
  craneLeft.group.position.set(-2.55, 0, -0.95);
  cityRoot.add(craneLeft.group);
  cranes.push(craneLeft);

  const craneRight = createLatticeCrane({
    mastHeight: 7.0,
    jibLength: 3.3,
    rotationY: Math.PI + 0.3,
  });
  craneRight.group.position.set(2.85, 0, -1.05);
  cityRoot.add(craneRight.group);
  cranes.push(craneRight);

  // --- 4. SHIMMERING PINK QUANTUM SUPERPOSITION FUTURE HOUSES ---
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

  // --- 5. CURVED GLOWING VORONOI UNDERSIDE & BIOLOGICAL IDEA-CELL SWARM ---
  const swarm = buildIdeaSwarm(slabW, slabD);
  cityRoot.add(swarm.group);

  // World-space anchor points on hero towers for the live dotted yellow drawer leader line
  const TOWER_ANCHORS: Record<TowerFocusId, THREE.Vector3> = {
    'cv-tower': new THREE.Vector3(-2.7, 2.9, 0.9),
    'site-tower': new THREE.Vector3(2.4, 2.5, 1.1),
    'blog-tower': new THREE.Vector3(5.0, 2.6, 0.3),
  };

  function getTowerAnchor(id: TowerFocusId): THREE.Vector3 {
    return TOWER_ANCHORS[id].clone();
  }

  /**
   * Returns a tight architectural close-up camera pose zoomed directly into
   * the specific building floor corresponding to a blog post slug.
   */
  function getBlogFloorCameraPose(slug: string): CameraPose {
    const anchor = blogSlugAnchors.get(slug) ?? new THREE.Vector3(4.2, 2.4, -0.4);
    return {
      position: new THREE.Vector3(anchor.x + 6.2, anchor.y + 1.5, anchor.z + 9.4),
      target: new THREE.Vector3(anchor.x, anchor.y, anchor.z),
    };
  }

  // --- UPDATE LOOP ---
  const districtMats: { id: TowerFocusId | 'bg'; mat: THREE.ShaderMaterial }[] = [
    { id: 'cv-tower', mat: matCV },
    { id: 'site-tower', mat: matSite },
    { id: 'blog-tower', mat: matBlog },
    { id: 'bg', mat: matBg },
  ];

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
  ) {
    const smooth = 1 - Math.exp(-dt * 7);

    // Smooth per-floor hover light-up on Blog Tower stories!
    for (const [key, sign] of floorSigns.entries()) {
      const target = key === hoveredFloorKey ? 1.0 : 0.0;
      sign.hoverVal += (target - sign.hoverVal) * Math.min(1, dt * 12);
      sign.glowMat.opacity = sign.hoverVal * 0.36;
      sign.frameMat.opacity = sign.hoverVal * 0.95;
    }

    // Smooth per-district dimming & electric Cobalt highlight (Reference 01!)
    for (const d of districtMats) {
      const isFocused = focusedTower !== null && d.id === focusedTower;
      const targetDim = drawerOpen ? (isFocused ? 0.0 : 0.88) : 0.0;
      const targetHi = isFocused ? (drawerOpen ? 0.82 : 0.38) : 0.0;
      d.mat.uniforms.uDimFactor.value +=
        (targetDim - d.mat.uniforms.uDimFactor.value) * smooth;
      d.mat.uniforms.uHighlight.value +=
        (targetHi - d.mat.uniforms.uHighlight.value) * smooth;
    }

    // Story-by-story modular assembly / disassembly driven by Time Scrubber!
    for (const b of modularBuildings) {
      const progress = (year - b.minYear) / Math.max(0.5, b.fullYear - b.minYear);
      updateModularAssembly(b.blocks, progress, dt);
    }

    // Gentle crane jib sway + hoisted cube hover
    cranes[0].jibPivot.rotation.y = -0.25 + Math.sin(elapsed * 0.35) * 0.16;
    cranes[1].jibPivot.rotation.y = Math.PI + 0.3 + Math.cos(elapsed * 0.3) * 0.14;
    cranes[0].hookGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.04;
    cranes[1].hookGroup.rotation.z = Math.cos(elapsed * 0.95) * 0.04;

    if (rightConstruct.hoistedCube) {
      rightConstruct.hoistedCube.rotation.y = elapsed * 0.45;
      rightConstruct.hoistedCube.position.y = 0.45 + Math.sin(elapsed * 1.8) * 0.08;
    }

    // Quantum Superposition Houses: shimmer, bob, and collapse smoothly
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

    // Update living idea cell swarm & rising beams
    swarm.update(
      elapsed,
      dt,
      year,
      activeFilter,
      selectedCellId,
      hoveredCellId,
      cameraQuaternion,
    );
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
