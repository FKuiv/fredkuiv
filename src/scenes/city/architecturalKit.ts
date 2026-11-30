import * as THREE from 'three';
import {
  type DistrictMaterialHandle,
  PALETTE,
  type SharedPBRMaterials,
  createGlowLineMaterial,
  createGlowMaterial,
  createSuperpositionShaderMaterial,
  createVolumetricBeamMaterial,
} from './materials';
import {
  createCyberBillboardTexture,
  createHazardStripeTexture,
} from './pbrTextures';

export interface StoryBlock {
  group: THREE.Group;
  targetY: number;
  currentY: number;
  currentScale: number;
  wasBuilt: boolean;
}

export interface ModularTowerHandle {
  group: THREE.Group;
  blocks: StoryBlock[];
  beacons: THREE.Mesh[];
}

/**
 * Helper: adds a shadow-casting PBR box mesh.
 */
function addSolidBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Animates a tower's discrete story blocks based on normalized progress (0..1).
 * Each block snaps flush into place with zero floating leftovers.
 */
export function updateModularAssembly(
  blocks: StoryBlock[],
  progress: number,
  dt: number,
): void {
  const count = blocks.length;
  if (count === 0) return;
  const clamped = THREE.MathUtils.clamp(progress, 0, 1);
  const builtCount = Math.round(clamped * count);
  const smooth = 1 - Math.exp(-dt * 14);

  for (let i = 0; i < count; i++) {
    const b = blocks[i];
    const shouldBeBuilt = i < builtCount;

    if (shouldBeBuilt) {
      if (!b.wasBuilt) {
        b.currentY = b.targetY + 0.95;
        b.currentScale = 0.78;
        b.wasBuilt = true;
      }
      b.group.visible = true;
      b.currentY += (b.targetY - b.currentY) * smooth;
      b.currentScale += (1.0 - b.currentScale) * smooth;

      if (Math.abs(b.targetY - b.currentY) < 0.004) b.currentY = b.targetY;
      if (Math.abs(1.0 - b.currentScale) < 0.004) b.currentScale = 1.0;

      b.group.position.y = b.currentY;
      b.group.scale.setScalar(b.currentScale);
    } else {
      b.wasBuilt = false;
      b.group.visible = false;
      b.currentY = b.targetY + 0.95;
      b.currentScale = 0.78;
    }
  }
}

export interface FinishedTowerOptions {
  width: number;
  depth: number;
  stories: number;
  storyHeight?: number;
  tiers?: number;
  accentColor?: number;
  antenna?: boolean;
  helipad?: boolean;
  billboard?: {
    title: string;
    subtitle: string;
    code: string;
    primary: string;
    secondary: string;
    side: 'front' | 'left' | 'right';
  };
  district: DistrictMaterialHandle;
  shared: SharedPBRMaterials;
}

/**
 * Builds a high-fidelity Blade Runner / Cyberpunk megastructure tower out of
 * discrete modular story blocks:
 * - Brutalist lobby plinth with warm-lit recessed glazing & corner buttresses
 * - PBR textured stories with external steel exoskeleton pilasters, floor ledges,
 *   vertical mechanical conduits, AC/vent pods, and neon accent strips
 * - Stepped upper setback tiers, rooftop HVAC machinery, comms dishes, helipads,
 *   antenna masts with blinking aviation beacons, and vertical neon billboards!
 */
export function createFinishedTower(opts: FinishedTowerOptions): ModularTowerHandle {
  const group = new THREE.Group();
  const blocks: StoryBlock[] = [];
  const beacons: THREE.Mesh[] = [];

  const {
    width,
    depth,
    stories,
    storyHeight = 0.62,
    tiers = 2,
    accentColor = PALETTE.cobalt,
    antenna = false,
    helipad = false,
    billboard,
    district,
    shared,
  } = opts;

  const { facadeMat, trimMat } = district;
  const accentGlowMat = createGlowMaterial(accentColor, 1.55);
  const warmLobbyGlow = createGlowMaterial(PALETTE.paper, 1.35);
  const beaconMat = createGlowMaterial(0xff2e4c, 2.2);

  let cursorY = 0;

  const pushBlock = (blockGroup: THREE.Group, targetY: number) => {
    blockGroup.position.y = targetY;
    group.add(blockGroup);
    blocks.push({
      group: blockGroup,
      targetY,
      currentY: targetY,
      currentScale: 1,
      wasBuilt: true,
    });
  };

  // --- BLOCK 0: BRUTALIST RECESSED LOBBY PLINTH ---
  const plinthH = 0.44;
  const plinthGroup = new THREE.Group();

  // Recessed warm-lit lobby glass core
  addSolidBox(
    plinthGroup,
    width * 0.94,
    plinthH * 0.82,
    depth * 0.94,
    0,
    plinthH * 0.41,
    0,
    shared.tintedGlass,
  );
  // Warm interior lobby light strip
  addSolidBox(
    plinthGroup,
    width * 0.86,
    plinthH * 0.34,
    depth * 0.86,
    0,
    plinthH * 0.34,
    0,
    warmLobbyGlow,
    false,
    false,
  );
  // Heavy concrete overhanging canopy slab
  addSolidBox(
    plinthGroup,
    width * 1.1,
    0.1,
    depth * 1.1,
    0,
    plinthH - 0.05,
    0,
    trimMat,
  );
  // 4 Brutalist angled corner buttress columns
  const bx = width * 0.52;
  const bz = depth * 0.52;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addSolidBox(
        plinthGroup,
        0.18,
        plinthH,
        0.18,
        sx * bx,
        plinthH * 0.5,
        sz * bz,
        shared.darkSteel,
      );
    }
  }
  // Subtle neon accent trim under canopy
  addSolidBox(
    plinthGroup,
    width * 1.06,
    0.022,
    0.03,
    0,
    plinthH - 0.11,
    depth * 0.54,
    accentGlowMat,
    false,
    false,
  );

  pushBlock(plinthGroup, cursorY);
  cursorY += plinthH;

  // --- STACKED MODULAR MAIN STORIES ---
  for (let s = 0; s < stories; s++) {
    const floorGroup = new THREE.Group();

    // Main PBR architectural volume (side walls use facadeMat, roof uses dark concrete!)
    const storyBox = new THREE.Mesh(
      new THREE.BoxGeometry(width, storyHeight, depth),
      [
        facadeMat,
        facadeMat,
        shared.concreteBase, // Roof face is concrete, not glowing windows!
        shared.concreteBase,
        facadeMat,
        facadeMat,
      ],
    );
    storyBox.position.set(0, storyHeight * 0.5, 0);
    storyBox.castShadow = true;
    storyBox.receiveShadow = true;
    floorGroup.add(storyBox);

    // Protruding horizontal floor slab ledge / cornice
    addSolidBox(
      floorGroup,
      width + 0.07,
      0.065,
      depth + 0.07,
      0,
      storyHeight - 0.032,
      0,
      trimMat,
    );

    // 4 External structural exoskeleton corner pilasters (brutalist cyberpunk depth!)
    const px = width * 0.5 + 0.015;
    const pz = depth * 0.5 + 0.015;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addSolidBox(
          floorGroup,
          0.11,
          storyHeight,
          0.11,
          sx * px,
          storyHeight * 0.5,
          sz * pz,
          shared.darkSteel,
        );
      }
    }

    // External mechanical conduit pipe running up the right-rear corner
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, storyHeight, 8),
      shared.chromeSteel,
    );
    pipe.position.set(width * 0.5 + 0.05, storyHeight * 0.5, -depth * 0.25);
    floorGroup.add(pipe);

    // Occasional protruding external HVAC/AC cooling pod on side facades
    if (s % 2 === 1) {
      addSolidBox(
        floorGroup,
        0.16,
        0.18,
        0.26,
        -width * 0.5 - 0.07,
        storyHeight * 0.45,
        depth * 0.18,
        shared.darkSteel,
      );
    }

    // Occasional thin vertical neon edge strip on upper stories
    if (s >= stories - 2) {
      addSolidBox(
        floorGroup,
        0.025,
        storyHeight * 0.88,
        0.025,
        width * 0.5 + 0.068,
        storyHeight * 0.5,
        depth * 0.5 + 0.068,
        accentGlowMat,
        false,
        false,
      );
    }

    pushBlock(floorGroup, cursorY);
    cursorY += storyHeight;
  }

  // Mount vertical Blade Runner holographic billboard on mid-upper story if specified
  if (billboard && blocks.length > 2) {
    const anchorBlock = blocks[Math.min(blocks.length - 1, Math.max(2, Math.floor(stories * 0.55)))];
    const tex = createCyberBillboardTexture({
      title: billboard.title,
      subtitle: billboard.subtitle,
      code: billboard.code,
      primary: billboard.primary,
      secondary: billboard.secondary,
      vertical: true,
    });
    const bw = 0.72;
    const bh = Math.min(2.2, stories * storyHeight * 0.62);
    const screenMat = new THREE.MeshBasicMaterial({
      map: tex,
      toneMapped: false,
    });

    const boardGroup = new THREE.Group();
    // Metallic backing housing
    addSolidBox(boardGroup, bw + 0.08, bh + 0.08, 0.08, 0, 0, -0.05, shared.darkSteel);
    // Glowing LED screen face
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), screenMat);
    screen.position.z = 0.005;
    boardGroup.add(screen);

    // Steel mounting brackets connecting billboard to tower facade
    for (const by of [-bh * 0.34, bh * 0.34]) {
      addSolidBox(boardGroup, 0.06, 0.06, 0.24, -bw * 0.32, by, -0.16, shared.darkSteel);
      addSolidBox(boardGroup, 0.06, 0.06, 0.24, bw * 0.32, by, -0.16, shared.darkSteel);
    }

    if (billboard.side === 'front') {
      boardGroup.position.set(width * 0.16, 0.3, depth * 0.5 + 0.22);
    } else if (billboard.side === 'right') {
      boardGroup.rotation.y = Math.PI * 0.5;
      boardGroup.position.set(width * 0.5 + 0.22, 0.3, 0);
    } else {
      boardGroup.rotation.y = -Math.PI * 0.5;
      boardGroup.position.set(-width * 0.5 - 0.22, 0.3, 0);
    }

    anchorBlock.group.add(boardGroup);
  }

  // If single-tier without helipad, add realistic rooftop parapet + HVAC machinery on the top story!
  if (tiers === 1 && !helipad && blocks.length > 1) {
    const topGrp = blocks[blocks.length - 1].group;
    const ry = storyHeight;
    // Recessed rooftop parapet rim
    addSolidBox(topGrp, width, 0.09, 0.07, 0, ry + 0.045, depth * 0.5 - 0.035, shared.darkSteel);
    addSolidBox(topGrp, width, 0.09, 0.07, 0, ry + 0.045, -depth * 0.5 + 0.035, shared.darkSteel);
    addSolidBox(topGrp, 0.07, 0.09, depth, width * 0.5 - 0.035, ry + 0.045, 0, shared.darkSteel);
    addSolidBox(topGrp, 0.07, 0.09, depth, -width * 0.5 + 0.035, ry + 0.045, 0, shared.darkSteel);
    // Rooftop HVAC chiller & cylindrical exhaust fan
    addSolidBox(topGrp, width * 0.34, 0.18, depth * 0.28, -width * 0.18, ry + 0.09, -depth * 0.14, shared.darkSteel);
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.14, 12),
      shared.chromeSteel,
    );
    fan.position.set(width * 0.22, ry + 0.07, depth * 0.15);
    topGrp.add(fan);
  }

  // --- UPPER STEPPED SETBACK TIERS ---
  if (tiers >= 2) {
    const upperH = storyHeight * 1.45;
    const upperGroup = new THREE.Group();
    const uw = width * 0.74;
    const ud = depth * 0.74;
    const ox = -width * 0.06;
    const oz = -depth * 0.05;

    addSolidBox(upperGroup, uw, upperH, ud, ox, upperH * 0.5, oz, facadeMat);
    // Parapet cornice cap
    addSolidBox(upperGroup, uw + 0.08, 0.08, ud + 0.08, ox, upperH - 0.02, oz, trimMat);
    // Rooftop HVAC chiller boxes on setback terrace
    addSolidBox(upperGroup, 0.32, 0.22, 0.26, width * 0.26, 0.11, depth * 0.22, shared.darkSteel);
    addSolidBox(upperGroup, 0.22, 0.16, 0.22, width * 0.28, 0.08, -depth * 0.22, shared.darkSteel);

    // Subtle neon crown band
    addSolidBox(
      upperGroup,
      uw + 0.1,
      0.028,
      ud + 0.1,
      ox,
      upperH - 0.1,
      oz,
      accentGlowMat,
      false,
      false,
    );

    pushBlock(upperGroup, cursorY);
    cursorY += upperH;
  }

  if (tiers >= 3) {
    const crownH = storyHeight * 1.05;
    const crownGroup = new THREE.Group();
    const cw = width * 0.46;
    const cd = depth * 0.46;
    const ox = -width * 0.06;
    const oz = -depth * 0.05;

    addSolidBox(crownGroup, cw, crownH, cd, ox, crownH * 0.5, oz, facadeMat);
    addSolidBox(crownGroup, cw + 0.06, 0.07, cd + 0.06, ox, crownH - 0.01, oz, shared.darkSteel);

    pushBlock(crownGroup, cursorY);
    cursorY += crownH;
  }

  // --- ROOFTOP CAP: HELIPAD OR COMMS SPIRE + AVIATION BEACON ---
  if (helipad) {
    const padGroup = new THREE.Group();
    const padR = Math.min(width, depth) * 0.34;
    const padDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(padR, padR * 1.05, 0.08, 20),
      shared.darkSteel,
    );
    padDeck.position.y = 0.04;
    padDeck.receiveShadow = true;
    padGroup.add(padDeck);

    // Glowing Acid Yellow helipad landing ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(padR * 0.72, padR * 0.84, 24),
      createGlowMaterial(PALETTE.yellow, 1.4),
    );
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.085;
    padGroup.add(ring);

    pushBlock(padGroup, cursorY);
    cursorY += 0.08;
  }

  if (antenna) {
    const spireH = 1.35;
    const spireGroup = new THREE.Group();
    const ox = -width * 0.06;
    const oz = -depth * 0.05;

    // Tapered steel comms mast
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.052, spireH, 8),
      shared.chromeSteel,
    );
    mast.position.set(ox, spireH * 0.5, oz);
    spireGroup.add(mast);

    // Horizontal microwave transmitter crossbars
    addSolidBox(spireGroup, 0.36, 0.025, 0.025, ox, spireH * 0.58, oz, shared.darkSteel, false, false);
    addSolidBox(spireGroup, 0.025, 0.025, 0.3, ox, spireH * 0.72, oz, shared.darkSteel, false, false);

    // Secondary whip antenna
    const whip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.016, spireH * 0.65, 6),
      shared.chromeSteel,
    );
    whip.position.set(ox + 0.18, spireH * 0.32, oz + 0.14);
    spireGroup.add(whip);

    // Blinking red/amber Blade Runner aviation warning beacon at peak
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), beaconMat.clone());
    beacon.position.set(ox, spireH + 0.04, oz);
    spireGroup.add(beacon);
    beacons.push(beacon);

    pushBlock(spireGroup, cursorY);
  }

  return { group, blocks, beacons };
}

export interface ConstructionTowerHandle extends ModularTowerHandle {
  hoistedCube?: THREE.Group;
  cubeBaseY: number;
}

/**
 * Builds an Age-22 under-construction cyberpunk skyscraper:
 * - Solid finished lower podium + stories
 * - Exposed dark-steel I-beam skeleton, concrete central elevator core,
 *   metal floor decking, Acid Yellow industrial safety perimeter rails,
 *   active tungsten work floodlights, and an optional glowing Quantum Payload Crate!
 */
export function createUnderConstructionTower(opts: {
  width: number;
  depth: number;
  solidStories: number;
  openFloors: number;
  floorHeight?: number;
  withGlowingCube?: boolean;
  district: DistrictMaterialHandle;
  shared: SharedPBRMaterials;
}): ConstructionTowerHandle {
  const {
    width,
    depth,
    solidStories,
    openFloors,
    floorHeight = 0.58,
    withGlowingCube = false,
    district,
    shared,
  } = opts;

  const base = createFinishedTower({
    width,
    depth,
    stories: solidStories,
    storyHeight: floorHeight,
    tiers: 1,
    accentColor: PALETTE.yellow,
    district,
    shared,
  });

  const { group, blocks, beacons } = base;
  let cursorY = 0.44 + solidStories * floorHeight;

  const colThick = 0.1;
  const hw = width * 0.46;
  const hd = depth * 0.46;
  const colCoords: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
    [0, -hd],
    [0, hd],
    [-hw, 0],
    [hw, 0],
  ];

  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.55,
    metalness: 0.35,
  });
  const workLampMat = createGlowMaterial(PALETTE.yellow, 1.85);

  for (let f = 1; f <= openFloors; f++) {
    const floorGroup = new THREE.Group();
    const isTop = f === openFloors;

    // Central raw concrete elevator shaft core
    addSolidBox(
      floorGroup,
      width * 0.38,
      floorHeight,
      depth * 0.38,
      0,
      floorHeight * 0.5,
      0,
      shared.concreteBase,
    );

    // 8 structural dark steel I-beam columns
    for (const [cx, cz] of colCoords) {
      addSolidBox(
        floorGroup,
        colThick,
        floorHeight,
        colThick,
        cx,
        floorHeight * 0.5,
        cz,
        shared.darkSteel,
      );
    }

    // Perimeter steel floor girders
    addSolidBox(floorGroup, width * 0.96, 0.08, 0.09, 0, floorHeight - 0.04, hd, shared.darkSteel);
    addSolidBox(floorGroup, width * 0.96, 0.08, 0.09, 0, floorHeight - 0.04, -hd, shared.darkSteel);
    addSolidBox(floorGroup, 0.09, 0.08, depth * 0.96, hw, floorHeight - 0.04, 0, shared.darkSteel);
    addSolidBox(floorGroup, 0.09, 0.08, depth * 0.96, -hw, floorHeight - 0.04, 0, shared.darkSteel);

    // Concrete/steel floor deck slab
    addSolidBox(
      floorGroup,
      width * 0.94,
      0.07,
      depth * 0.94,
      0,
      floorHeight,
      0,
      isTop && withGlowingCube ? hazardMat : shared.concreteBase,
    );

    // Active construction site tungsten strip work-lights under the ceiling slab!
    if (f >= openFloors - 2) {
      addSolidBox(floorGroup, width * 0.55, 0.025, 0.04, 0, floorHeight - 0.06, hd * 0.4, workLampMat, false, false);
      addSolidBox(floorGroup, width * 0.55, 0.025, 0.04, 0, floorHeight - 0.06, -hd * 0.4, workLampMat, false, false);
    }

    // Acid Yellow 3D volumetric PBR steel scaffolding rails & diagonal X-bracing!
    if (f >= Math.max(1, openFloors - 2)) {
      const rx = width * 0.53;
      const rz = depth * 0.53;
      const y0 = 0.02;
      const y1 = floorHeight * 0.94;
      const scaffoldBeams: BeamSpec[] = [
        // Horizontal guardrails
        { a: new THREE.Vector3(-rx, y1, rz), b: new THREE.Vector3(rx, y1, rz), thickness: 0.026 },
        { a: new THREE.Vector3(rx, y1, rz), b: new THREE.Vector3(rx, y1, -rz), thickness: 0.026 },
        { a: new THREE.Vector3(rx, y1, -rz), b: new THREE.Vector3(-rx, y1, -rz), thickness: 0.026 },
        { a: new THREE.Vector3(-rx, y1, -rz), b: new THREE.Vector3(-rx, y1, rz), thickness: 0.026 },
        // Mid guardrails
        { a: new THREE.Vector3(-rx, y1 * 0.5, rz), b: new THREE.Vector3(rx, y1 * 0.5, rz), thickness: 0.018 },
        { a: new THREE.Vector3(rx, y1 * 0.5, rz), b: new THREE.Vector3(rx, y1 * 0.5, -rz), thickness: 0.018 },
        // Diagonal steel cross-braces on front, right, and left faces
        { a: new THREE.Vector3(-rx, y0, rz), b: new THREE.Vector3(rx, y1, rz), thickness: 0.018 },
        { a: new THREE.Vector3(rx, y0, rz), b: new THREE.Vector3(-rx, y1, rz), thickness: 0.018 },
        { a: new THREE.Vector3(rx, y0, rz), b: new THREE.Vector3(rx, y1, -rz), thickness: 0.018 },
        { a: new THREE.Vector3(rx, y0, -rz), b: new THREE.Vector3(rx, y1, rz), thickness: 0.018 },
        { a: new THREE.Vector3(-rx, y0, -rz), b: new THREE.Vector3(-rx, y1, rz), thickness: 0.018 },
        { a: new THREE.Vector3(-rx, y0, rz), b: new THREE.Vector3(-rx, y1, -rz), thickness: 0.018 },
      ];
      floorGroup.add(buildInstancedTruss(scaffoldBeams, shared.yellowSteel, false));

      // Vertical yellow scaffold corner standards
      for (const sx of [-rx, rx]) {
        for (const sz of [-rz, rz]) {
          addSolidBox(floorGroup, 0.036, floorHeight, 0.036, sx, floorHeight * 0.5, sz, shared.yellowSteel, false, false);
        }
      }
    }

    floorGroup.position.y = cursorY;
    group.add(floorGroup);
    blocks.push({
      group: floorGroup,
      targetY: cursorY,
      currentY: cursorY,
      currentScale: 1,
      wasBuilt: true,
    });
    cursorY += floorHeight;
  }

  let hoistedCube: THREE.Group | undefined;
  const cubeBaseY = cursorY + 0.5;
  if (withGlowingCube) {
    const cubeBlock = new THREE.Group();
    hoistedCube = new THREE.Group();
    hoistedCube.position.set(0, 0.52, 0);

    // Glowing quantum energy core
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.56),
      createGlowMaterial(PALETTE.yellow, 1.5),
    );
    hoistedCube.add(core);

    // Machined dark-titanium containment frame around the hoisted payload
    const frameSize = 0.72;
    const bar = 0.065;
    const hfs = frameSize * 0.5;
    for (const sx of [-hfs, hfs]) {
      for (const sz of [-hfs, hfs]) {
        addSolidBox(hoistedCube, bar, frameSize, bar, sx, 0, sz, shared.darkSteel);
      }
    }
    for (const sy of [-hfs, hfs]) {
      addSolidBox(hoistedCube, frameSize, bar, bar, 0, sy, hfs, shared.darkSteel);
      addSolidBox(hoistedCube, frameSize, bar, bar, 0, sy, -hfs, shared.darkSteel);
      addSolidBox(hoistedCube, bar, bar, frameSize, hfs, sy, 0, shared.darkSteel);
      addSolidBox(hoistedCube, bar, bar, frameSize, -hfs, sy, 0, shared.darkSteel);
    }

    cubeBlock.add(hoistedCube);
    cubeBlock.position.y = cursorY;
    group.add(cubeBlock);
    blocks.push({
      group: cubeBlock,
      targetY: cursorY,
      currentY: cursorY,
      currentScale: 1,
      wasBuilt: true,
    });
  }

  return { group, blocks, beacons, hoistedCube, cubeBaseY };
}

export interface FloorSignHandle {
  group: THREE.Group;
  glowMat: THREE.MeshBasicMaterial;
  frameMat: THREE.LineBasicMaterial;
  hoverVal: number;
}

/**
 * Mounts sleek cyberpunk illuminated architectural LED marquee strips onto the
 * front (+Z) and right (+X) glass facades of a Blog Tower story, plus a crisp
 * Acid Yellow holographic hover frame when hovered.
 */
export function createFloorWindowSign(opts: {
  text: string;
  width: number;
  depth: number;
  storyHeight: number;
  accentColor: string;
}): FloorSignHandle {
  const { text, width, depth, storyHeight, accentColor } = opts;
  const group = new THREE.Group();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  // Dark LED glass panel backing
  ctx.fillStyle = '#0c1020';
  ctx.fillRect(0, 0, 512, 112);

  // Subtle glowing horizontal edge bars
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 22, 112);
  ctx.fillRect(0, 0, 512, 4);
  ctx.fillRect(0, 108, 512, 4);

  // Crisp illuminated lettering
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 42px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 40, 58);

  // Fine LED scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < 112; y += 4) ctx.fillRect(0, y, 512, 1.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const signMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const winH = storyHeight * 0.42;
  const wy = storyHeight * 0.5;

  const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.86, winH), signMat);
  frontSign.position.set(0, wy, depth * 0.5 + 0.048);
  group.add(frontSign);

  const rightSign = new THREE.Mesh(new THREE.PlaneGeometry(depth * 0.86, winH), signMat);
  rightSign.rotation.y = Math.PI * 0.5;
  rightSign.position.set(width * 0.5 + 0.048, wy, 0);
  group.add(rightSign);

  // Per-floor hover glow overlay
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.yellow).multiplyScalar(1.35),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const glowBox = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, storyHeight + 0.02, depth + 0.14),
    glowMat,
  );
  glowBox.position.set(0, storyHeight * 0.5, 0);
  group.add(glowBox);

  const frameMat = createGlowLineMaterial(PALETTE.yellow, 1.65, 0);
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(
      new THREE.BoxGeometry(width + 0.16, storyHeight + 0.04, depth + 0.16),
    ),
    frameMat,
  );
  frame.position.set(0, storyHeight * 0.5, 0);
  group.add(frame);

  return { group, glowMat, frameMat, hoverVal: 0 };
}

/**
 * Paints a sleek glowing inlaid cyberpunk street-district plate directly onto the wet plaza deck.
 */
export function createStreetBlockPlate(opts: {
  label: string;
  sublabel: string;
  width: number;
  depth: number;
  accentColor: string;
}): THREE.Mesh {
  const { label, sublabel, width, depth, accentColor } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dark metallic recessed plaza plate with glowing neon border
  ctx.fillStyle = 'rgba(12, 13, 20, 0.88)';
  ctx.fillRect(10, 14, 492, 164);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 16, 488, 160);

  // Left glowing LED bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(18, 22, 18, 148);

  // Crisp illuminated stencil typography
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 44px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 52, 76);

  ctx.fillStyle = accentColor;
  ctx.font = '700 24px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(sublabel, 52, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Builds a cyberpunk holographic street totem / terminal kiosk on the wet sidewalk.
 */
export function createStreetSign(opts: {
  text: string;
  accentColor: number;
  shared: SharedPBRMaterials;
}): THREE.Group {
  const { text, accentColor, shared } = opts;
  const group = new THREE.Group();

  // Heavy industrial steel pedestal base + post
  addSolidBox(group, 0.24, 0.14, 0.24, 0, 0.07, 0, shared.darkSteel);
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.042, 1.05, 8),
    shared.darkSteel,
  );
  post.position.y = 0.56;
  group.add(post);

  const accentHex = `#${accentColor.toString(16).padStart(6, '0')}`;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c0e18';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 378, 90);
  ctx.fillStyle = accentHex;
  ctx.fillRect(6, 6, 16, 84);
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 36px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 36, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const bladeGeom = new THREE.BoxGeometry(1.48, 0.34, 0.07);
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const blade = new THREE.Mesh(bladeGeom, [
    shared.darkSteel,
    shared.darkSteel,
    shared.darkSteel,
    shared.darkSteel,
    faceMat,
    faceMat,
  ]);
  blade.position.set(0.56, 0.92, 0);
  group.add(blade);

  return group;
}

/**
 * Builds a Blade Runner street lamp with metallic mast, glowing sodium/cyan luminaire,
 * and a soft volumetric mist light cone.
 */
export function createCyberStreetLamp(
  colorHex: number,
  shared: SharedPBRMaterials,
): THREE.Group {
  const group = new THREE.Group();

  // Tapered dark steel pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.045, 1.35, 8),
    shared.darkSteel,
  );
  pole.position.y = 0.675;
  pole.castShadow = true;
  group.add(pole);

  // Angled luminaire arm
  addSolidBox(group, 0.32, 0.035, 0.045, 0.14, 1.33, 0, shared.darkSteel);

  // Glowing lamp emitter
  addSolidBox(group, 0.18, 0.028, 0.07, 0.24, 1.305, 0, createGlowMaterial(colorHex, 2.0), false, false);

  // Soft volumetric light cone cutting through wet night mist
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 1.3, 16, 1, true),
    createVolumetricBeamMaterial(colorHex, 0.14),
  );
  cone.position.set(0.24, 0.65, 0);
  group.add(cone);

  return group;
}

export interface LatticeCraneHandle {
  group: THREE.Group;
  jibPivot: THREE.Group;
  hookGroup: THREE.Group;
  beacon: THREE.Mesh;
  payloadGroup: THREE.Group;
  weldGlow: THREE.Mesh;
  setHoistLength: (length: number) => void;
}

interface BeamSpec {
  a: THREE.Vector3;
  b: THREE.Vector3;
  thickness: number;
}

function buildInstancedTruss(
  beams: BeamSpec[],
  material: THREE.Material,
  castShadow = true,
): THREE.InstancedMesh {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(unitBox, material, beams.length);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();

  for (let i = 0; i < beams.length; i++) {
    const { a, b, thickness } = beams[i];
    dir.subVectors(b, a);
    const len = dir.length();
    if (len < 1e-5) continue;
    mid.addVectors(a, b).multiplyScalar(0.5);
    dummy.position.copy(mid);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(thickness, len, thickness);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/**
 * Builds a hyper-realistic PBR industrial steel Acid Yellow (#FFE347) tower crane:
 * - Concrete ballast base + bolted steel mast with volumetric 3D X-bracing
 * - Metallic slewing turntable gear ring
 * - Glazed operator cab with warm illuminated interior instrument glow
 * - Counterweight ballast blocks with hazard stripes
 * - Working downward floodlights with volumetric light cones
 * - Trolley carriage, braided steel hoist cables, hazard-striped pulley block,
 *   and blinking red aviation beacon at the cathead peak!
 */
export function createLatticeCrane(opts: {
  mastHeight: number;
  jibLength: number;
  counterJibLength?: number;
  rotationY?: number;
  shared: SharedPBRMaterials;
}): LatticeCraneHandle {
  const {
    mastHeight,
    jibLength,
    counterJibLength = jibLength * 0.36,
    rotationY = 0,
    shared,
  } = opts;

  const group = new THREE.Group();
  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.55,
    metalness: 0.3,
  });

  // Heavy anchored concrete + steel base plinth with hazard curb
  addSolidBox(group, 1.02, 0.22, 1.02, 0, 0.11, 0, shared.concreteBase);
  addSolidBox(group, 0.86, 0.14, 0.86, 0, 0.29, 0, hazardMat);

  // --- 1. VOLUMETRIC PBR STEEL LATTICE MAST ---
  const mw = 0.26;
  const bays = Math.max(8, Math.round(mastHeight / 0.54));
  const mastBeams: BeamSpec[] = [];
  const mastBraces: BeamSpec[] = [];

  const chordThick = 0.056;
  const ringThick = 0.034;
  const braceThick = 0.025;

  for (const sx of [-mw, mw]) {
    for (const sz of [-mw, mw]) {
      mastBeams.push({
        a: new THREE.Vector3(sx, 0.34, sz),
        b: new THREE.Vector3(sx, mastHeight, sz),
        thickness: chordThick,
      });
    }
  }

  for (let i = 0; i < bays; i++) {
    const y0 = 0.34 + (i / bays) * (mastHeight - 0.34);
    const y1 = 0.34 + ((i + 1) / bays) * (mastHeight - 0.34);

    mastBeams.push(
      { a: new THREE.Vector3(-mw, y1, mw), b: new THREE.Vector3(mw, y1, mw), thickness: ringThick },
      { a: new THREE.Vector3(mw, y1, mw), b: new THREE.Vector3(mw, y1, -mw), thickness: ringThick },
      { a: new THREE.Vector3(mw, y1, -mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: ringThick },
      { a: new THREE.Vector3(-mw, y1, -mw), b: new THREE.Vector3(-mw, y1, mw), thickness: ringThick },
    );

    mastBraces.push(
      { a: new THREE.Vector3(-mw, y0, mw), b: new THREE.Vector3(mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, mw), b: new THREE.Vector3(-mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, -mw), b: new THREE.Vector3(mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, mw), b: new THREE.Vector3(mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, -mw), b: new THREE.Vector3(mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, -mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, -mw), b: new THREE.Vector3(-mw, y1, mw), thickness: braceThick },
    );
  }

  group.add(buildInstancedTruss(mastBeams, shared.yellowSteel));
  group.add(buildInstancedTruss(mastBraces, shared.yellowSteelDark));

  // Slewing turntable collar ring
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.2, 16),
    shared.darkSteel,
  );
  collar.position.set(0, mastHeight - 0.04, 0);
  group.add(collar);

  // --- 2. ROTATING JIB PIVOT ---
  const jibPivot = new THREE.Group();
  jibPivot.position.set(0, mastHeight + 0.06, 0);
  jibPivot.rotation.y = rotationY;
  group.add(jibPivot);

  // Detailed Operator Cab with warm glowing console inside + reflective glass
  addSolidBox(jibPivot, 0.56, 0.56, 0.48, 0.36, -0.24, 0.36, shared.darkSteel);
  addSolidBox(jibPivot, 0.42, 0.28, 0.04, 0.38, -0.18, 0.6, shared.tintedGlass, false, false);
  addSolidBox(jibPivot, 0.04, 0.28, 0.34, 0.64, -0.18, 0.36, shared.tintedGlass, false, false);
  // Warm amber cab interior glow
  addSolidBox(jibPivot, 0.36, 0.16, 0.28, 0.38, -0.22, 0.42, createGlowMaterial(PALETTE.amber, 1.3), false, false);

  // Volumetric triangular boom truss + cathead A-frame peak
  const jibBeams: BeamSpec[] = [];
  const jibBraces: BeamSpec[] = [];
  const jw = 0.23;
  const jh = 0.44;
  const totalStart = -counterJibLength;
  const totalEnd = jibLength;

  jibBeams.push(
    { a: new THREE.Vector3(totalStart, 0, -jw), b: new THREE.Vector3(totalEnd, 0, -jw), thickness: 0.048 },
    { a: new THREE.Vector3(totalStart, 0, jw), b: new THREE.Vector3(totalEnd, 0, jw), thickness: 0.048 },
    { a: new THREE.Vector3(totalStart, jh, 0), b: new THREE.Vector3(totalEnd, jh, 0), thickness: 0.048 },
  );

  const jibBays = Math.max(10, Math.round((totalEnd - totalStart) / 0.45));
  const stepX = (totalEnd - totalStart) / jibBays;
  for (let i = 0; i < jibBays; i++) {
    const x0 = totalStart + i * stepX;
    const x1 = x0 + stepX;
    jibBeams.push(
      { a: new THREE.Vector3(x1, 0, -jw), b: new THREE.Vector3(x1, 0, jw), thickness: 0.03 },
      { a: new THREE.Vector3(x1, 0, jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.03 },
      { a: new THREE.Vector3(x1, jh, 0), b: new THREE.Vector3(x1, 0, -jw), thickness: 0.03 },
    );
    jibBraces.push(
      { a: new THREE.Vector3(x0, 0, jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.022 },
      { a: new THREE.Vector3(x0, 0, -jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.022 },
      { a: new THREE.Vector3(x0, 0, -jw), b: new THREE.Vector3(x1, 0, jw), thickness: 0.02 },
    );
  }

  const peakH = 1.35;
  jibBeams.push(
    { a: new THREE.Vector3(-mw, 0, mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.048 },
    { a: new THREE.Vector3(mw, 0, mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.048 },
    { a: new THREE.Vector3(mw, 0, -mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.048 },
    { a: new THREE.Vector3(-mw, 0, -mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.048 },
  );

  const pendantCables: BeamSpec[] = [
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(jibLength * 0.82, jh, 0), thickness: 0.02 },
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(jibLength * 0.44, jh, 0), thickness: 0.018 },
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(-counterJibLength * 0.9, jh, 0), thickness: 0.02 },
  ];

  jibPivot.add(buildInstancedTruss(jibBeams, shared.yellowSteel));
  jibPivot.add(buildInstancedTruss(jibBraces, shared.yellowSteelDark));
  jibPivot.add(buildInstancedTruss(pendantCables, shared.chromeSteel, false));

  // Blinking red aviation beacon at cathead peak
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    createGlowMaterial(0xff2e4c, 2.3),
  );
  beacon.position.set(0, peakH + 0.08, 0);
  jibPivot.add(beacon);

  // Heavy industrial concrete & hazard-striped Counterweight Ballast Blocks
  addSolidBox(jibPivot, 0.88, 0.42, 0.62, -counterJibLength * 0.72, -0.08, 0, shared.concreteBase);
  addSolidBox(jibPivot, 0.52, 0.24, 0.48, -counterJibLength * 0.76, 0.24, 0, hazardMat);

  // Working Crane Boom Floodlights with volumetric light cones cutting through haze!
  const floodLampMat = createGlowMaterial(PALETTE.paper, 2.1);
  for (const fx of [jibLength * 0.35, jibLength * 0.72]) {
    addSolidBox(jibPivot, 0.16, 0.06, 0.16, fx, -0.05, 0, floodLampMat, false, false);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 3.6, 16, 1, true),
      createVolumetricBeamMaterial(PALETTE.yellow, 0.09),
    );
    beam.position.set(fx, -1.85, 0);
    jibPivot.add(beam);
  }

  // --- 3. TROLLEY CARRIAGE, DYNAMIC HOIST CABLES, PULLEY BLOCK & CARRIED BUILDING MODULE ---
  const hookGroup = new THREE.Group();
  hookGroup.position.set(jibLength * 0.68, 0, 0);
  jibPivot.add(hookGroup);

  addSolidBox(hookGroup, 0.38, 0.14, 0.48, 0, -0.06, 0, shared.darkSteel);

  // Unit-length twin steel hoist cables (scaled dynamically by setHoistLength)
  const unitCableGeom = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
  const cableA = new THREE.Mesh(unitCableGeom, shared.chromeSteel);
  cableA.position.set(-0.05, -0.6, 0);
  hookGroup.add(cableA);
  const cableB = new THREE.Mesh(unitCableGeom, shared.chromeSteel);
  cableB.position.set(0.05, -0.6, 0);
  hookGroup.add(cableB);

  // Moving pulley sheave block + carried building module
  const pulleyAssembly = new THREE.Group();
  hookGroup.add(pulleyAssembly);

  addSolidBox(pulleyAssembly, 0.26, 0.28, 0.22, 0, -0.14, 0, hazardMat);
  addSolidBox(
    pulleyAssembly,
    0.08,
    0.08,
    0.24,
    0,
    -0.14,
    0,
    createGlowMaterial(PALETTE.yellow, 1.8),
    false,
    false,
  );

  // Carried structural building module (machined steel frame + glowing yellow core + sling cables)
  const payloadGroup = new THREE.Group();
  payloadGroup.position.set(0, -0.56, 0);
  pulleyAssembly.add(payloadGroup);

  addSolidBox(payloadGroup, 0.78, 0.24, 0.52, 0, 0, 0, shared.darkSteel);
  addSolidBox(
    payloadGroup,
    0.66,
    0.12,
    0.42,
    0,
    0,
    0,
    createGlowMaterial(PALETTE.yellow, 1.35),
    false,
    false,
  );
  // 4 diagonal sling cables connecting pulley hook to the carried steel module
  const slingBeams: BeamSpec[] = [
    { a: new THREE.Vector3(0, 0.34, 0), b: new THREE.Vector3(-0.34, 0.12, -0.22), thickness: 0.012 },
    { a: new THREE.Vector3(0, 0.34, 0), b: new THREE.Vector3(0.34, 0.12, -0.22), thickness: 0.012 },
    { a: new THREE.Vector3(0, 0.34, 0), b: new THREE.Vector3(-0.34, 0.12, 0.22), thickness: 0.012 },
    { a: new THREE.Vector3(0, 0.34, 0), b: new THREE.Vector3(0.34, 0.12, 0.22), thickness: 0.012 },
  ];
  payloadGroup.add(buildInstancedTruss(slingBeams, shared.chromeSteel, false));

  // Bright welding / placement flash spark beneath payload during assembly lock-in
  const weldGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 10),
    createGlowMaterial(PALETTE.cyan, 2.6),
  );
  weldGlow.position.set(0, -0.72, 0);
  weldGlow.visible = false;
  pulleyAssembly.add(weldGlow);

  const setHoistLength = (length: number) => {
    const clamped = Math.max(0.45, length);
    cableA.scale.y = clamped;
    cableB.scale.y = clamped;
    cableA.position.y = -0.1 - clamped * 0.5;
    cableB.position.y = -0.1 - clamped * 0.5;
    pulleyAssembly.position.y = -0.1 - clamped;
  };
  setHoistLength(1.35);

  return { group, jibPivot, hookGroup, beacon, payloadGroup, weldGlow, setHoistLength };
}

export interface SuperpositionHouseHandle {
  group: THREE.Group;
  ghostA: THREE.Mesh;
  ghostB: THREE.Mesh;
  materials: THREE.ShaderMaterial[];
  wireframe: THREE.LineSegments;
  collapsed: boolean;
  collapseValue: number;
  baseY: number;
  phase: number;
}

/**
 * Builds the signature Blade Runner 2049 Holographic Quantum Superposition House:
 * - Volumetric pink/cyan/yellow Fresnel hologram shells with scanlines & glitch shift
 * - Crisp glowing neon architectural wireframe + internal structural truss lines
 * - Subtle downward holographic projection light-cone emitter base
 */
export function createSuperpositionHouse(opts: {
  width?: number;
  depth?: number;
  wallHeight?: number;
  roofHeight?: number;
  phase?: number;
}): SuperpositionHouseHandle {
  const {
    width = 2.0,
    depth = 1.65,
    wallHeight = 1.25,
    roofHeight = 0.85,
    phase = 0,
  } = opts;

  const group = new THREE.Group();

  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, wallHeight);
  shape.lineTo(0, wallHeight + roofHeight);
  shape.lineTo(-hw, wallHeight);
  shape.closePath();

  const houseGeom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  houseGeom.translate(0, 0, -depth * 0.5);

  // Crisp glowing neon magenta primary wireframe
  const outerEdges = new THREE.EdgesGeometry(houseGeom, 12);
  const wireMat = createGlowLineMaterial(PALETTE.pink, 1.85, 0.96);
  const wireframe = new THREE.LineSegments(outerEdges, wireMat);
  group.add(wireframe);

  // Architectural holographic blueprint detail lines (doorway, floor slabs, roof trusses)
  const detailPts: number[] = [];
  const fz = depth * 0.5 + 0.01;
  detailPts.push(
    -0.24, 0, fz, -0.24, 0.68, fz,
    -0.24, 0.68, fz, 0.24, 0.68, fz,
    0.24, 0.68, fz, 0.24, 0, fz,
    -hw, wallHeight * 0.5, fz, hw, wallHeight * 0.5, fz,
    -hw, wallHeight * 0.5, -fz, hw, wallHeight * 0.5, -fz,
    // Internal diagonal holographic truss ribs
    -hw, 0, fz, 0, wallHeight + roofHeight, fz,
    hw, 0, fz, 0, wallHeight + roofHeight, fz,
    0, 0, -fz, 0, wallHeight + roofHeight, -fz,
  );
  const detailGeom = new THREE.BufferGeometry();
  detailGeom.setAttribute('position', new THREE.Float32BufferAttribute(detailPts, 3));
  group.add(new THREE.LineSegments(detailGeom, createGlowLineMaterial(PALETTE.cyan, 1.35, 0.65)));

  const matA = createSuperpositionShaderMaterial(phase);
  const matB = createSuperpositionShaderMaterial(phase + 2.4);

  const ghostA = new THREE.Mesh(houseGeom, matA);
  ghostA.scale.set(0.88, 0.9, 0.88);
  ghostA.position.set(-0.18, 0.04, 0.08);
  group.add(ghostA);

  const ghostB = new THREE.Mesh(houseGeom, matB);
  ghostB.scale.set(0.84, 0.94, 0.84);
  ghostB.position.set(0.2, 0.02, -0.1);
  group.add(ghostB);

  // Secondary holographic phase-echo wireframe
  const echoWire = new THREE.LineSegments(
    outerEdges,
    createGlowLineMaterial(PALETTE.pink, 1.3, 0.36),
  );
  echoWire.position.set(0.14, 0.05, -0.12);
  group.add(echoWire);

  // Volumetric upward hologram projection cone beneath the floating house
  const projCone = new THREE.Mesh(
    new THREE.ConeGeometry(width * 0.58, 1.45, 20, 1, true),
    createVolumetricBeamMaterial(PALETTE.pink, 0.16),
  );
  projCone.rotation.x = Math.PI; // Narrow emitter point below, flaring up into house!
  projCone.position.y = -0.72;
  group.add(projCone);

  return {
    group,
    ghostA,
    ghostB,
    materials: [matA, matB],
    wireframe,
    collapsed: false,
    collapseValue: 0,
    baseY: 0,
    phase,
  };
}

export interface HoloSignHandle {
  group: THREE.Group;
  signMesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

/**
 * Builds a Blade Runner floating holographic rooftop sign (`HOBBIES`, `PROJECTS`, `BLOG`, `CV`)
 * projected upward from a rooftop titanium emitter pad with scanlines & soft light cone.
 */
export function createHolographicRooftopSign(opts: {
  title: string;
  subtitle?: string;
  accentHex: string;
  accentNum: number;
  width?: number;
  height?: number;
  phase?: number;
  shared: SharedPBRMaterials;
}): HoloSignHandle {
  const {
    title,
    subtitle,
    accentHex,
    accentNum,
    width = 1.65,
    height = 0.56,
    phase = 0,
    shared,
  } = opts;

  const group = new THREE.Group();

  // Rooftop titanium holographic projector pad
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.09, 14),
    shared.darkSteel,
  );
  pad.position.y = 0.045;
  group.add(pad);

  const emitterRing = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 18),
    createGlowMaterial(accentNum, 1.8),
  );
  emitterRing.rotation.x = -Math.PI * 0.5;
  emitterRing.position.y = 0.095;
  group.add(emitterRing);

  // Soft upward volumetric holographic projection cone
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(width * 0.42, 0.65, 16, 1, true),
    createVolumetricBeamMaterial(accentNum, 0.2),
  );
  cone.rotation.x = Math.PI;
  cone.position.y = 0.42;
  group.add(cone);

  // High-DPI holographic sign canvas with scanlines & neon border
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 176);
  ctx.fillStyle = 'rgba(10, 14, 28, 0.58)';
  ctx.fillRect(6, 6, 500, 164);

  // Neon frame + corner brackets
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 160);
  ctx.fillStyle = accentHex;
  ctx.fillRect(8, 8, 44, 12);
  ctx.fillRect(460, 156, 44, 12);

  // Crisp glowing typography
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 66px "Medula One", "Sofia Sans Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 74 : 90);

  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '700 26px "Sofia Sans Condensed", sans-serif';
    ctx.fillText(subtitle, 256, 134);
  }

  // Holographic scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (let y = 0; y < 176; y += 5) ctx.fillRect(6, y, 500, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const signMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });

  const baseY = 0.82;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), signMat);
  signMesh.position.y = baseY;
  group.add(signMesh);

  return { group, signMesh, baseY, phase };
}

export interface LinkedInHoloHandle {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  badgeGroup: THREE.Group;
  ring: THREE.Mesh;
  update: (elapsed: number) => void;
}

/**
 * Builds a clickable floating 3D holographic LinkedIn ("in") emblem projected
 * above the CV Tower rooftop — clicking it immediately opens Fred's LinkedIn in a new tab!
 */
export function createLinkedInHologram(shared: SharedPBRMaterials): LinkedInHoloHandle {
  const group = new THREE.Group();

  // Rooftop holographic emitter pedestal
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.44, 0.14, 16),
    shared.darkSteel,
  );
  ped.position.y = 0.07;
  group.add(ped);

  const emitterGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.3, 20),
    createGlowMaterial(PALETTE.cyan, 1.9),
  );
  emitterGlow.rotation.x = -Math.PI * 0.5;
  emitterGlow.position.y = 0.145;
  group.add(emitterGlow);

  // Upward volumetric cyan/cobalt holographic beam
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.95, 18, 1, true),
    createVolumetricBeamMaterial(PALETTE.cyan, 0.24),
  );
  beam.rotation.x = Math.PI;
  beam.position.y = 0.62;
  group.add(beam);

  // Floating rotating holographic LinkedIn "in" badge
  const badgeGroup = new THREE.Group();
  badgeGroup.position.y = 1.12;
  group.add(badgeGroup);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rounded glowing LinkedIn square
  ctx.clearRect(0, 0, 256, 256);
  const r = 34;
  ctx.beginPath();
  ctx.moveTo(14 + r, 14);
  ctx.lineTo(242 - r, 14);
  ctx.quadraticCurveTo(242, 14, 242, 14 + r);
  ctx.lineTo(242, 242 - r);
  ctx.quadraticCurveTo(242, 242, 242 - r, 242);
  ctx.lineTo(14 + r, 242);
  ctx.quadraticCurveTo(14, 242, 14, 242 - r);
  ctx.lineTo(14, 14 + r);
  ctx.quadraticCurveTo(14, 14, 14 + r, 14);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, 'rgba(33, 70, 232, 0.92)');
  grad.addColorStop(1, 'rgba(44, 230, 255, 0.85)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#FFF8E9';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Bold iconic "in" typography
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 150px "Sofia Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('in', 128, 134);

  // Subtle holographic scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 14; y < 242; y += 6) ctx.fillRect(14, y, 228, 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const faceMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    toneMapped: false,
  });
  const sideMat = createGlowMaterial(PALETTE.cyan, 1.5);

  const badgeGeom = new THREE.BoxGeometry(0.86, 0.86, 0.12);
  const hitMesh = new THREE.Mesh(badgeGeom, [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    faceMat,
  ]);
  badgeGroup.add(hitMesh);

  // Orbiting glowing cyan halo ring around the LinkedIn hologram
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.022, 8, 32),
    createGlowMaterial(PALETTE.cyan, 1.7),
  );
  ring.rotation.x = Math.PI * 0.42;
  badgeGroup.add(ring);

  function update(elapsed: number) {
    badgeGroup.position.y = 1.12 + Math.sin(elapsed * 2.0) * 0.08;
    badgeGroup.rotation.y = elapsed * 0.55;
    ring.rotation.z = -elapsed * 0.9;
  }

  return { group, hitMesh, badgeGroup, ring, update };
}

export interface BuilderDroneCrewHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

/**
 * Adds lively non-crane cyberpunk construction action to the upper in-progress
 * level of a building:
 * - Shimmering holographic wireframe "next floor" blueprint being fabricated
 * - 2 autonomous flying builder micro-drones orbiting the upper steel girders
 *   and firing intermittent cyan/yellow laser-welding beams + spark flashes!
 */
export function createBuilderDroneCrew(opts: {
  width: number;
  depth: number;
  height?: number;
  accentColor: number;
  droneCount?: number;
  phase?: number;
  shared: SharedPBRMaterials;
}): BuilderDroneCrewHandle {
  const {
    width,
    depth,
    height = 0.62,
    accentColor,
    droneCount = 2,
    phase = 0,
    shared,
  } = opts;

  const group = new THREE.Group();

  // 4 exposed upper-floor corner steel I-beam stubs
  const hw = width * 0.46;
  const hd = depth * 0.46;
  for (const sx of [-hw, hw]) {
    for (const sz of [-hd, hd]) {
      addSolidBox(group, 0.085, height, 0.085, sx, height * 0.5, sz, shared.darkSteel);
    }
  }

  // Shimmering holographic wireframe "next floor under fabrication" blueprint
  const holoWireMat = createGlowLineMaterial(accentColor, 1.55, 0.72);
  const holoWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width * 0.96, height, depth * 0.96)),
    holoWireMat,
  );
  holoWire.position.y = height * 0.5;
  group.add(holoWire);

  // Subtle translucent holographic scan shell flashing as the floor materializes
  const holoFillMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(accentColor).multiplyScalar(1.2),
    transparent: true,
    opacity: 0.12,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const holoFill = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, height * 0.94, depth * 0.94),
    holoFillMat,
  );
  holoFill.position.y = height * 0.5;
  group.add(holoFill);

  // Autonomous flying builder micro-drones with laser-welding beams & sparks
  interface DroneUnit {
    mesh: THREE.Group;
    laser: THREE.Mesh;
    spark: THREE.Mesh;
    orbitR: number;
    speed: number;
    offset: number;
    heightBias: number;
  }
  const drones: DroneUnit[] = [];
  const laserMat = createGlowMaterial(PALETTE.cyan, 2.3);
  const sparkMat = createGlowMaterial(PALETTE.yellow, 2.6);

  for (let i = 0; i < droneCount; i++) {
    const drone = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      shared.darkSteel,
    );
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 8, 8),
      createGlowMaterial(accentColor, 2.0),
    );
    eye.position.z = 0.08;
    const rotorRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.014, 6, 16),
      createGlowMaterial(PALETTE.yellow, 1.4),
    );
    rotorRing.rotation.x = Math.PI * 0.5;
    rotorRing.position.y = 0.06;
    drone.add(hull, eye, rotorRing);
    group.add(drone);

    // Thin welding laser beam (oriented dynamically toward girder corner)
    const laser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 1, 6),
      laserMat,
    );
    group.add(laser);

    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), sparkMat);
    group.add(spark);

    drones.push({
      mesh: drone,
      laser,
      spark,
      orbitR: Math.max(width, depth) * 0.78 + i * 0.18,
      speed: (0.75 + i * 0.32) * (i % 2 === 0 ? 1 : -1),
      offset: phase + i * Math.PI,
      heightBias: height * (0.65 + i * 0.35),
    });
  }

  const up = new THREE.Vector3(0, 1, 0);
  const targetPt = new THREE.Vector3();
  const dirVec = new THREE.Vector3();
  const midPt = new THREE.Vector3();

  function update(elapsed: number) {
    // Holographic blueprint pulse & occasional fabrication flash
    const flash = 0.65 + 0.35 * Math.sin(elapsed * 4.2 + phase);
    holoWireMat.opacity = 0.45 + 0.45 * flash;
    holoFillMat.opacity = 0.06 + 0.1 * Math.pow(flash, 3);

    for (let i = 0; i < drones.length; i++) {
      const d = drones[i];
      const ang = elapsed * d.speed + d.offset;
      const dx = Math.cos(ang) * d.orbitR;
      const dz = Math.sin(ang) * d.orbitR;
      const dy = d.heightBias + Math.sin(elapsed * 2.8 + d.offset) * 0.14;
      d.mesh.position.set(dx, dy, dz);

      // Aim at nearest upper steel girder corner
      targetPt.set(
        dx >= 0 ? hw : -hw,
        height * (0.45 + 0.35 * Math.sin(elapsed * 1.4 + i)),
        dz >= 0 ? hd : -hd,
      );
      d.mesh.lookAt(
        group.position.x + targetPt.x,
        group.position.y + targetPt.y,
        group.position.z + targetPt.z,
      );

      // Fire intermittent welding laser bursts
      const welding = Math.sin(elapsed * 3.1 + d.offset * 1.7) > 0.15;
      d.laser.visible = welding;
      d.spark.visible = welding && Math.sin(elapsed * 48 + i * 7) > -0.2;

      if (welding) {
        dirVec.subVectors(targetPt, d.mesh.position);
        const len = dirVec.length();
        midPt.addVectors(d.mesh.position, targetPt).multiplyScalar(0.5);
        d.laser.position.copy(midPt);
        d.laser.quaternion.setFromUnitVectors(up, dirVec.normalize());
        d.laser.scale.set(1, len, 1);

        d.spark.position.copy(targetPt);
        d.spark.scale.setScalar(0.75 + Math.random() * 0.65);
      }
    }
  }

  return { group, update };
}
