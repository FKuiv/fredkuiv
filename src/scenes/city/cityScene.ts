import * as THREE from 'three';
import {
  PALETTE,
  createArchitecturalMaterial,
  createGlowLineMaterial,
  createGlowMaterial,
  createInkEdgeMaterial,
} from './materials';
import {
  type ConstructionTowerHandle,
  type LatticeCraneHandle,
  type StoryBlock,
  type SuperpositionHouseHandle,
  createFinishedTower,
  createLatticeCrane,
  createStreetBlockPlate,
  createStreetSign,
  createSuperpositionHouse,
  createUnderConstructionTower,
  updateModularAssembly,
} from './architecturalKit';

export type CameraPreset = 'sideview' | 'isometric' | 'rooftop';

export interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

export const CAMERA_POSES: Record<CameraPreset, CameraPose> = {
  // Slight architectural angle so both lit Warm Cream fronts & Cobalt shadow sides read crisply
  sideview: {
    position: new THREE.Vector3(7.2, 5.2, 33.8),
    target: new THREE.Vector3(0.4, 1.5, 0),
  },
  isometric: {
    position: new THREE.Vector3(21.5, 16.8, 25.0),
    target: new THREE.Vector3(0.6, 2.0, 0),
  },
  rooftop: {
    position: new THREE.Vector3(11.8, 8.2, 15.2),
    target: new THREE.Vector3(3.2, 3.2, 0.5),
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
  update: (elapsed: number, dt: number, year: number) => void;
  setDimmed: (dim: boolean) => void;
}

export function buildCityScene(): CitySceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.ink);

  const cityRoot = new THREE.Group();
  scene.add(cityRoot);

  // Shared 2-tone architectural cel material (front/top Warm Cream, side Cobalt shadow)
  const archMat = createArchitecturalMaterial();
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

  const registerModular = (
    handle: { group: THREE.Group; blocks: StoryBlock[] },
    x: number,
    z: number,
    minYear: number,
    fullYear: number,
  ) => {
    handle.group.position.set(x, 0, z);
    cityRoot.add(handle.group);
    modularBuildings.push({ blocks: handle.blocks, minYear, fullYear });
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
      material: archMat,
      inkMaterial: inkMat,
    }),
    -7.0,
    0.4,
    2017.5,
    2019.5,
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
      material: archMat,
      inkMaterial: inkMat,
    }),
    -5.4,
    -1.0,
    2018,
    2022,
  );

  // Left-mid bold tower
  registerModular(
    createFinishedTower({
      width: 1.75,
      depth: 1.55,
      stories: 7,
      storyHeight: 0.6,
      tiers: 2,
      windowStyle: 'ribbons',
      antenna: true,
      material: archMat,
      inkMaterial: inkMat,
    }),
    -3.55,
    0.2,
    2019,
    2023.2,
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
      material: archMat,
      inkMaterial: inkMat,
    }),
    -5.15,
    1.85,
    2018.2,
    2020.5,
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
      material: archMat,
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
      material: archMat,
      inkMaterial: inkMat,
    }),
    3.1,
    -2.7,
    2020,
    2023.5,
  );

  // Right-wing finished tower (Blog / Exchange)
  registerModular(
    createFinishedTower({
      width: 1.65,
      depth: 1.65,
      stories: 6,
      storyHeight: 0.58,
      tiers: 2,
      windowStyle: 'ribbons',
      material: archMat,
      inkMaterial: inkMat,
    }),
    4.2,
    -0.4,
    2020.5,
    2024.5,
  );

  // Right-wing mid pavilion
  registerModular(
    createFinishedTower({
      width: 1.55,
      depth: 1.5,
      stories: 3,
      storyHeight: 0.6,
      tiers: 1,
      windowStyle: 'grid',
      material: archMat,
      inkMaterial: inkMat,
    }),
    5.5,
    1.55,
    2021.5,
    2024.2,
  );

  // Far-right low studio block
  registerModular(
    createFinishedTower({
      width: 2.0,
      depth: 1.4,
      stories: 2,
      storyHeight: 0.56,
      tiers: 1,
      windowStyle: 'grid',
      material: archMat,
      inkMaterial: inkMat,
    }),
    6.9,
    -0.7,
    2022,
    2025,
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
    material: archMat,
    inkMaterial: inkMat,
  });
  registerModular(leftConstruct, -1.25, 0.45, 2021, 2026);
  constructionTowers.push(leftConstruct);

  const rightConstruct = createUnderConstructionTower({
    width: 1.85,
    depth: 1.85,
    solidStories: 4,
    openFloors: 4,
    floorHeight: 0.58,
    withGlowingCube: true,
    material: archMat,
    inkMaterial: inkMat,
  });
  registerModular(rightConstruct, 1.55, 0.35, 2022, 2026);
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

  // --- 5. SUBTLE RISING NANOBOT DUST BELOW SLAB (Expanded in Milestone 2) ---
  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);
  const dustSpeeds = new Float32Array(dustCount);
  const colorChoices = [
    new THREE.Color(PALETTE.cobalt),
    new THREE.Color(PALETTE.pink),
    new THREE.Color(PALETTE.yellow),
    new THREE.Color(PALETTE.paper),
  ];

  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 17.0;
    dustPositions[i * 3 + 1] = -0.6 - Math.random() * 5.2;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 9.0;
    dustSpeeds[i] = 0.22 + Math.random() * 0.48;
    const c = colorChoices[i % colorChoices.length];
    dustColors[i * 3] = c.r;
    dustColors[i * 3 + 1] = c.g;
    dustColors[i * 3 + 2] = c.b;
  }

  const dustGeom = new THREE.BufferGeometry();
  dustGeom.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  dustGeom.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
  const dustMat = new THREE.PointsMaterial({
    size: 0.11,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    sizeAttenuation: true,
  });
  cityRoot.add(new THREE.Points(dustGeom, dustMat));

  // Subtle underside cellular wireframe hint (expanded in Milestone 2)
  const underLinePts: number[] = [];
  for (let x = -7.6; x <= 7.6; x += 1.9) {
    underLinePts.push(x, -0.36, 4.8, x * 0.72, -1.25, 2.4);
    underLinePts.push(x * 0.72, -1.25, 2.4, x * 0.45, -1.65, 0);
  }
  const underGeom = new THREE.BufferGeometry();
  underGeom.setAttribute('position', new THREE.Float32BufferAttribute(underLinePts, 3));
  cityRoot.add(new THREE.LineSegments(underGeom, createGlowLineMaterial(PALETTE.cobalt, 1.1, 0.32)));

  // --- UPDATE LOOP ---
  let dimTarget = 0;
  let dimCurrent = 0;

  function update(elapsed: number, dt: number, year: number) {
    dimCurrent += (dimTarget - dimCurrent) * Math.min(1, dt * 6);
    archMat.uniforms.uDimFactor.value = dimCurrent;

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

    // Animate rising nanobot dust particles
    const posAttr = dustGeom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < dustCount; i++) {
      let y = posAttr.getY(i) + dustSpeeds[i] * dt;
      if (y > -0.35) y = -5.6;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  function setDimmed(dim: boolean) {
    dimTarget = dim ? 0.85 : 0.0;
  }

  return {
    scene,
    cityRoot,
    superpositionHouses,
    update,
    setDimmed,
  };
}
