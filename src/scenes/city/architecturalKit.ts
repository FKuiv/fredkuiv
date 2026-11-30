import * as THREE from 'three';
import {
  PALETTE,
  createGlowLineMaterial,
  createGlowMaterial,
  createInkEdgeMaterial,
  createSuperpositionShaderMaterial,
} from './materials';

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
}

/**
 * Adds a box mesh with crisp #191719 architectural ink outlines.
 */
function addInkedBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  edgeMaterial: THREE.LineBasicMaterial,
  edgeThreshold = 15,
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.set(x, y, z);
  const edges = new THREE.EdgesGeometry(geom, edgeThreshold);
  const line = new THREE.LineSegments(edges, edgeMaterial);
  mesh.add(line);
  parent.add(mesh);
  return mesh;
}

/**
 * Animates a tower's discrete story blocks based on normalized progress (0..1).
 * Each block is strictly locked to an integer build threshold so wherever the
 * user leaves the Time Scrubber, every visible story settles 100% flush in place
 * with zero blocks left floating in mid-air.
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
        // Just appeared: start slightly above and smoothly drop flush into place
        b.currentY = b.targetY + 0.95;
        b.currentScale = 0.72;
        b.wasBuilt = true;
      }
      b.group.visible = true;
      b.currentY += (b.targetY - b.currentY) * smooth;
      b.currentScale += (1.0 - b.currentScale) * smooth;

      // Snap cleanly once settled so nothing ever drifts
      if (Math.abs(b.targetY - b.currentY) < 0.004) b.currentY = b.targetY;
      if (Math.abs(1.0 - b.currentScale) < 0.004) b.currentScale = 1.0;

      b.group.position.y = b.currentY;
      b.group.scale.setScalar(b.currentScale);
    } else {
      b.wasBuilt = false;
      b.group.visible = false;
      b.currentY = b.targetY + 0.95;
      b.currentScale = 0.72;
    }
  }
}

export interface FinishedTowerOptions {
  width: number;
  depth: number;
  stories: number;
  storyHeight?: number;
  tiers?: number;
  windowStyle?: 'ribbons' | 'grid';
  antenna?: boolean;
  material: THREE.Material;
  inkMaterial: THREE.LineBasicMaterial;
}

/**
 * Builds a multi-tier architectural tower out of discrete stacked story modules
 * so scrubbing time assembles/disassembles the tower floor by floor.
 */
export function createFinishedTower(opts: FinishedTowerOptions): ModularTowerHandle {
  const group = new THREE.Group();
  const blocks: StoryBlock[] = [];
  const {
    width,
    depth,
    stories,
    storyHeight = 0.62,
    tiers = 2,
    windowStyle = 'ribbons',
    antenna = false,
    material,
    inkMaterial,
  } = opts;

  const darkWindowMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  const cobaltWindowMat = new THREE.MeshBasicMaterial({ color: PALETTE.cobaltDeep });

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

  // Block 0: Ground Plinth
  const plinthH = 0.38;
  const plinthGroup = new THREE.Group();
  addInkedBox(
    plinthGroup,
    width * 1.07,
    plinthH,
    depth * 1.07,
    0,
    plinthH * 0.5,
    0,
    material,
    inkMaterial,
  );
  pushBlock(plinthGroup, cursorY);
  cursorY += plinthH;

  // Stacked modular main stories
  for (let s = 0; s < stories; s++) {
    const floorGroup = new THREE.Group();
    addInkedBox(
      floorGroup,
      width,
      storyHeight,
      depth,
      0,
      storyHeight * 0.5,
      0,
      material,
      inkMaterial,
    );

    const wy = storyHeight * 0.52;
    if (windowStyle === 'ribbons') {
      // Crisp horizontal ribbon windows on all 4 facades so spinning 360° looks detailed
      const fWin = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.78, 0.16, 0.04),
        darkWindowMat,
      );
      fWin.position.set(0, wy, depth * 0.5 + 0.01);
      floorGroup.add(fWin);

      const bWin = fWin.clone();
      bWin.position.z = -depth * 0.5 - 0.01;
      floorGroup.add(bWin);

      const rWin = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.16, depth * 0.78),
        cobaltWindowMat,
      );
      rWin.position.set(width * 0.5 + 0.01, wy, 0);
      floorGroup.add(rWin);

      const lWin = rWin.clone();
      lWin.position.x = -width * 0.5 - 0.01;
      floorGroup.add(lWin);
    } else {
      const cols = Math.max(2, Math.floor(width / 0.52));
      const colSpan = width * 0.72;
      for (let c = 0; c < cols; c++) {
        const u = cols === 1 ? 0 : (c / (cols - 1) - 0.5) * colSpan;
        const paneF = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.24, 0.04),
          darkWindowMat,
        );
        paneF.position.set(u, wy, depth * 0.5 + 0.01);
        floorGroup.add(paneF);

        const paneB = paneF.clone();
        paneB.position.z = -depth * 0.5 - 0.01;
        floorGroup.add(paneB);
      }
      const rCols = Math.max(2, Math.floor(depth / 0.52));
      const rSpan = depth * 0.72;
      for (let c = 0; c < rCols; c++) {
        const u = rCols === 1 ? 0 : (c / (rCols - 1) - 0.5) * rSpan;
        const paneR = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.24, 0.2),
          darkWindowMat,
        );
        paneR.position.set(width * 0.5 + 0.01, wy, u);
        floorGroup.add(paneR);

        const paneL = paneR.clone();
        paneL.position.x = -width * 0.5 - 0.01;
        floorGroup.add(paneL);
      }
    }

    pushBlock(floorGroup, cursorY);
    cursorY += storyHeight;
  }

  // Upper stepped setback tier(s) as discrete modular blocks
  if (tiers >= 2) {
    const upperH = storyHeight * 1.35;
    const upperGroup = new THREE.Group();
    addInkedBox(
      upperGroup,
      width * 0.72,
      upperH,
      depth * 0.72,
      -width * 0.06,
      upperH * 0.5,
      -depth * 0.05,
      material,
      inkMaterial,
    );
    pushBlock(upperGroup, cursorY);
    cursorY += upperH;
  }

  if (tiers >= 3) {
    const crownH = storyHeight * 0.95;
    const crownGroup = new THREE.Group();
    addInkedBox(
      crownGroup,
      width * 0.44,
      crownH,
      depth * 0.44,
      -width * 0.06,
      crownH * 0.5,
      -depth * 0.05,
      material,
      inkMaterial,
    );
    pushBlock(crownGroup, cursorY);
    cursorY += crownH;
  }

  // Rooftop spire as final assembly cap
  if (antenna) {
    const spireH = 1.05;
    const spireGroup = new THREE.Group();
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.04, spireH, 6),
      new THREE.MeshBasicMaterial({ color: PALETTE.paper }),
    );
    spire.position.set(-width * 0.06, spireH * 0.5, -depth * 0.05);
    spireGroup.add(spire);
    pushBlock(spireGroup, cursorY);
  }

  return { group, blocks };
}

export interface ConstructionTowerHandle extends ModularTowerHandle {
  hoistedCube?: THREE.Mesh;
  cubeBaseY: number;
}

/**
 * Builds one of the Age-22 under-construction towers out of discrete story blocks:
 * solid lower floors followed by open structural scaffold stories & yellow rails
 * + optional glowing hoisted energy cube at the crown.
 */
export function createUnderConstructionTower(opts: {
  width: number;
  depth: number;
  solidStories: number;
  openFloors: number;
  floorHeight?: number;
  withGlowingCube?: boolean;
  material: THREE.Material;
  inkMaterial: THREE.LineBasicMaterial;
}): ConstructionTowerHandle {
  const {
    width,
    depth,
    solidStories,
    openFloors,
    floorHeight = 0.58,
    withGlowingCube = false,
    material,
    inkMaterial,
  } = opts;

  const base = createFinishedTower({
    width,
    depth,
    stories: solidStories,
    storyHeight: floorHeight,
    tiers: 1,
    windowStyle: 'ribbons',
    material,
    inkMaterial,
  });

  const { group, blocks } = base;
  let cursorY = 0.38 + solidStories * floorHeight;

  const colThick = 0.11;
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

  const yellowScaffoldLine = createGlowLineMaterial(PALETTE.yellow, 1.32);
  const yellowSlabMat = new THREE.MeshBasicMaterial({ color: PALETTE.yellow });

  // Each open construction floor is its own modular story block!
  for (let f = 1; f <= openFloors; f++) {
    const floorGroup = new THREE.Group();
    const isTopTwo = f >= openFloors - 1;

    // 8 structural columns for this story
    for (const [cx, cz] of colCoords) {
      addInkedBox(
        floorGroup,
        colThick,
        floorHeight,
        colThick,
        cx,
        floorHeight * 0.5,
        cz,
        material,
        inkMaterial,
      );
    }

    // Floor slab cap
    addInkedBox(
      floorGroup,
      width * 0.96,
      0.09,
      depth * 0.96,
      0,
      floorHeight,
      0,
      isTopTwo && withGlowingCube ? yellowSlabMat : material,
      inkMaterial,
    );

    // Acid Yellow scaffolding cross-bracing on upper floors
    if (f >= Math.max(1, openFloors - 2)) {
      const rx = width * 0.52;
      const rz = depth * 0.52;
      const y0 = 0;
      const y1 = floorHeight * 0.92;
      const railPts = [
        -rx, y1, rz, rx, y1, rz,
        rx, y1, rz, rx, y1, -rz,
        rx, y1, -rz, -rx, y1, -rz,
        -rx, y1, -rz, -rx, y1, rz,
        -rx, y0, rz, rx, y1, rz,
        rx, y0, rz, -rx, y1, rz,
        rx, y0, rz, rx, y1, -rz,
      ];
      const railGeom = new THREE.BufferGeometry();
      railGeom.setAttribute('position', new THREE.Float32BufferAttribute(railPts, 3));
      floorGroup.add(new THREE.LineSegments(railGeom, yellowScaffoldLine));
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

  let hoistedCube: THREE.Mesh | undefined;
  const cubeBaseY = cursorY + 0.45;
  if (withGlowingCube) {
    const cubeBlock = new THREE.Group();
    const cubeGeom = new THREE.BoxGeometry(0.68, 0.68, 0.68);
    hoistedCube = new THREE.Mesh(cubeGeom, createGlowMaterial(PALETTE.yellow, 1.22));
    hoistedCube.position.set(0, 0.45, 0);
    hoistedCube.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(cubeGeom),
        createGlowLineMaterial(PALETTE.paper, 1.35),
      ),
    );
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

  return { group, blocks, hoistedCube, cubeBaseY };
}

export interface FloorSignHandle {
  group: THREE.Group;
  glowMat: THREE.MeshBasicMaterial;
  frameMat: THREE.LineBasicMaterial;
  hoverVal: number;
}

/**
 * Mounts crisp architectural window-lettering signs onto the front (+Z) and
 * right (+X) facades of a building floor (like real printed text on office
 * windows), plus a per-floor hover glow collar that lights up when hovered.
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

  // Dark architectural tinted glass backing
  ctx.fillStyle = '#191719';
  ctx.fillRect(0, 0, 512, 112);

  // Subtle colored left tab inside window
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 26, 112);

  // Crisp printed window lettering
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 44px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 44, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  const winH = storyHeight * 0.44;
  const wy = storyHeight * 0.52;

  // Front (+Z) window lettering strip
  const frontSign = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.84, winH),
    signMat,
  );
  frontSign.position.set(0, wy, depth * 0.5 + 0.036);
  group.add(frontSign);

  // Right (+X) window lettering strip (visible in isometric & 360° orbit!)
  const rightSign = new THREE.Mesh(
    new THREE.PlaneGeometry(depth * 0.84, winH),
    signMat,
  );
  rightSign.rotation.y = Math.PI * 0.5;
  rightSign.position.set(width * 0.5 + 0.036, wy, 0);
  group.add(rightSign);

  // Per-floor hover glow overlay (lights up bright Acid Yellow when hovered!)
  const glowMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(PALETTE.yellow).multiplyScalar(1.3),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const glowBox = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, storyHeight + 0.02, depth + 0.08),
    glowMat,
  );
  glowBox.position.set(0, storyHeight * 0.5, 0);
  group.add(glowBox);

  // Crisp glowing yellow wireframe outline around the hovered story
  const frameMat = createGlowLineMaterial(PALETTE.yellow, 1.55, 0);
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(
      new THREE.BoxGeometry(width + 0.1, storyHeight + 0.04, depth + 0.1),
    ),
    frameMat,
  );
  frame.position.set(0, storyHeight * 0.5, 0);
  group.add(frame);

  return { group, glowMat, frameMat, hoverVal: 0 };
}

/**
 * Paints a crisp architectural street-block label directly onto the city ground
 * (high-DPI canvas texture so it stays razor-sharp from any 360° orbit angle).
 */
export function createStreetBlockPlate(opts: {
  label: string;
  sublabel: string;
  width: number;
  depth: number;
  bgColor: string;
  fgColor: string;
  accentColor: string;
}): THREE.Mesh {
  const { label, sublabel, width, depth, bgColor, fgColor, accentColor } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Crisp architectural ground stencil plate
  ctx.fillStyle = bgColor;
  ctx.fillRect(10, 14, 492, 164);

  ctx.strokeStyle = '#191719';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 14, 492, 164);

  // Left accent bar
  ctx.fillStyle = accentColor;
  ctx.fillRect(14, 18, 22, 156);

  // Typography
  ctx.fillStyle = fgColor;
  ctx.font = '700 46px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 54, 74);

  ctx.fillStyle = fgColor;
  ctx.globalAlpha = 0.72;
  ctx.font = '700 26px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(sublabel, 54, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/**
 * Builds a minimalist upright architectural street sign totem on the sidewalk.
 */
export function createStreetSign(opts: {
  text: string;
  accentColor: number;
}): THREE.Group {
  const { text, accentColor } = opts;
  const group = new THREE.Group();
  const inkMat = createInkEdgeMaterial();

  // Slim dark post
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink }),
  );
  post.position.y = 0.475;
  group.add(post);

  // Sign blade canvas texture
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#191719';
  ctx.fillRect(0, 0, 384, 96);
  ctx.strokeStyle = '#FFF8E9';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 378, 90);
  ctx.fillStyle = `#${accentColor.toString(16).padStart(6, '0')}`;
  ctx.fillRect(6, 6, 18, 84);
  ctx.fillStyle = '#FFF8E9';
  ctx.font = '700 38px "Sofia Sans Condensed", "Arial Narrow", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 38, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;

  const bladeGeom = new THREE.BoxGeometry(1.45, 0.34, 0.06);
  const sideMat = new THREE.MeshBasicMaterial({ color: PALETTE.ink });
  const faceMat = new THREE.MeshBasicMaterial({ map: tex });
  const blade = new THREE.Mesh(bladeGeom, [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    faceMat,
  ]);
  blade.position.set(0.55, 0.84, 0);
  blade.add(new THREE.LineSegments(new THREE.EdgesGeometry(bladeGeom), inkMat));
  group.add(blade);

  return group;
}

export interface LatticeCraneHandle {
  group: THREE.Group;
  jibPivot: THREE.Group;
  hookGroup: THREE.Group;
}

interface BeamSpec {
  a: THREE.Vector3;
  b: THREE.Vector3;
  thickness: number;
}

/**
 * Converts an array of 3D structural struts into a single high-definition
 * InstancedMesh of volumetric steel beams (zero 1px WebGL line aliasing).
 */
function buildInstancedTruss(
  beams: BeamSpec[],
  material: THREE.Material,
): THREE.InstancedMesh {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(unitBox, material, beams.length);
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
 * Builds a high-definition volumetric Acid Lemon Yellow (#FFE347) 3D steel
 * tower crane using real instanced structural beams, slewing turntable ring,
 * detailed operator cab, counterweight blocks, trolley carriage, and 3D hook.
 */
export function createLatticeCrane(opts: {
  mastHeight: number;
  jibLength: number;
  counterJibLength?: number;
  rotationY?: number;
}): LatticeCraneHandle {
  const {
    mastHeight,
    jibLength,
    counterJibLength = jibLength * 0.36,
    rotationY = 0,
  } = opts;

  const group = new THREE.Group();
  const inkMat = createInkEdgeMaterial();

  // Crisp Acid Yellow volumetric steel material (subtle highlight, zero washout)
  const steelMat = new THREE.MeshBasicMaterial({ color: PALETTE.yellow });
  const darkSteelMat = new THREE.MeshBasicMaterial({ color: 0xc9b02e });
  const cableMat = new THREE.MeshBasicMaterial({ color: PALETTE.paper });

  // Heavy anchored concrete/cobalt base plinth
  addInkedBox(
    group,
    0.86,
    0.26,
    0.86,
    0,
    0.13,
    0,
    new THREE.MeshBasicMaterial({ color: PALETTE.cobalt }),
    inkMat,
  );

  // --- 1. VOLUMETRIC 3D STEEL LATTICE MAST ---
  const mw = 0.25;
  const bays = Math.max(7, Math.round(mastHeight / 0.56));
  const bayH = mastHeight / bays;
  const mastBeams: BeamSpec[] = [];
  const mastBraces: BeamSpec[] = [];

  const chordThick = 0.052;
  const ringThick = 0.032;
  const braceThick = 0.024;

  // 4 thick vertical steel corner chords
  for (const sx of [-mw, mw]) {
    for (const sz of [-mw, mw]) {
      mastBeams.push({
        a: new THREE.Vector3(sx, 0.24, sz),
        b: new THREE.Vector3(sx, mastHeight, sz),
        thickness: chordThick,
      });
    }
  }

  // Horizontal rings + crisp 4-sided diagonal X-bracing per bay
  for (let i = 0; i < bays; i++) {
    const y0 = 0.24 + (i / bays) * (mastHeight - 0.24);
    const y1 = 0.24 + ((i + 1) / bays) * (mastHeight - 0.24);

    // Horizontal steel collars
    mastBeams.push(
      { a: new THREE.Vector3(-mw, y1, mw), b: new THREE.Vector3(mw, y1, mw), thickness: ringThick },
      { a: new THREE.Vector3(mw, y1, mw), b: new THREE.Vector3(mw, y1, -mw), thickness: ringThick },
      { a: new THREE.Vector3(mw, y1, -mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: ringThick },
      { a: new THREE.Vector3(-mw, y1, -mw), b: new THREE.Vector3(-mw, y1, mw), thickness: ringThick },
    );

    // Diagonal cross-braces on all 4 sides
    mastBraces.push(
      { a: new THREE.Vector3(-mw, y0, mw), b: new THREE.Vector3(mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, mw), b: new THREE.Vector3(-mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, -mw), b: new THREE.Vector3(mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, -mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, mw), b: new THREE.Vector3(mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(mw, y0, -mw), b: new THREE.Vector3(mw, y1, mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, mw), b: new THREE.Vector3(-mw, y1, -mw), thickness: braceThick },
      { a: new THREE.Vector3(-mw, y0, -mw), b: new THREE.Vector3(-mw, y1, mw), thickness: braceThick },
    );
  }

  group.add(buildInstancedTruss(mastBeams, steelMat));
  group.add(buildInstancedTruss(mastBraces, darkSteelMat));

  // Slewing turntable collar at mast crown
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.16, 12),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink }),
  );
  collar.position.set(0, mastHeight - 0.04, 0);
  group.add(collar);

  // --- 2. ROTATING JIB PIVOT ---
  const jibPivot = new THREE.Group();
  jibPivot.position.set(0, mastHeight + 0.04, 0);
  jibPivot.rotation.y = rotationY;
  group.add(jibPivot);

  // Detailed Operator Cab (Warm Cream body + Cobalt wrap-around glazing)
  addInkedBox(
    jibPivot,
    0.54,
    0.54,
    0.46,
    0.34,
    -0.24,
    0.34,
    new THREE.MeshBasicMaterial({ color: PALETTE.paper }),
    inkMat,
  );
  const cabFrontWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.26, 0.04),
    new THREE.MeshBasicMaterial({ color: PALETTE.cobalt }),
  );
  cabFrontWin.position.set(0.36, -0.18, 0.58);
  jibPivot.add(cabFrontWin);
  const cabSideWin = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.26, 0.32),
    new THREE.MeshBasicMaterial({ color: PALETTE.cobalt }),
  );
  cabSideWin.position.set(0.62, -0.18, 0.34);
  jibPivot.add(cabSideWin);

  // Volumetric triangular truss boom + cathead peak
  const jibBeams: BeamSpec[] = [];
  const jibBraces: BeamSpec[] = [];
  const jw = 0.22;
  const jh = 0.42;
  const totalStart = -counterJibLength;
  const totalEnd = jibLength;

  // 3 main longitudinal boom chords
  jibBeams.push(
    { a: new THREE.Vector3(totalStart, 0, -jw), b: new THREE.Vector3(totalEnd, 0, -jw), thickness: 0.044 },
    { a: new THREE.Vector3(totalStart, 0, jw), b: new THREE.Vector3(totalEnd, 0, jw), thickness: 0.044 },
    { a: new THREE.Vector3(totalStart, jh, 0), b: new THREE.Vector3(totalEnd, jh, 0), thickness: 0.044 },
  );

  // Truss ribs & side diagonals along boom
  const jibBays = Math.max(9, Math.round((totalEnd - totalStart) / 0.48));
  const stepX = (totalEnd - totalStart) / jibBays;
  for (let i = 0; i < jibBays; i++) {
    const x0 = totalStart + i * stepX;
    const x1 = x0 + stepX;
    jibBeams.push(
      { a: new THREE.Vector3(x1, 0, -jw), b: new THREE.Vector3(x1, 0, jw), thickness: 0.028 },
      { a: new THREE.Vector3(x1, 0, jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.028 },
      { a: new THREE.Vector3(x1, jh, 0), b: new THREE.Vector3(x1, 0, -jw), thickness: 0.028 },
    );
    jibBraces.push(
      { a: new THREE.Vector3(x0, 0, jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.022 },
      { a: new THREE.Vector3(x0, 0, -jw), b: new THREE.Vector3(x1, jh, 0), thickness: 0.022 },
      { a: new THREE.Vector3(x0, 0, -jw), b: new THREE.Vector3(x1, 0, jw), thickness: 0.02 },
    );
  }

  // Cathead A-frame tower peak
  const peakH = 1.28;
  jibBeams.push(
    { a: new THREE.Vector3(-mw, 0, mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.044 },
    { a: new THREE.Vector3(mw, 0, mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.044 },
    { a: new THREE.Vector3(mw, 0, -mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.044 },
    { a: new THREE.Vector3(-mw, 0, -mw), b: new THREE.Vector3(0, peakH, 0), thickness: 0.044 },
  );

  // Pendant tension cables (slender 3D steel rods)
  const pendantCables: BeamSpec[] = [
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(jibLength * 0.78, jh, 0), thickness: 0.018 },
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(jibLength * 0.42, jh, 0), thickness: 0.016 },
    { a: new THREE.Vector3(0, peakH, 0), b: new THREE.Vector3(-counterJibLength * 0.88, jh, 0), thickness: 0.018 },
  ];

  jibPivot.add(buildInstancedTruss(jibBeams, steelMat));
  jibPivot.add(buildInstancedTruss(jibBraces, darkSteelMat));
  jibPivot.add(buildInstancedTruss(pendantCables, cableMat));

  // Stepped Cobalt Counterweight Blocks
  addInkedBox(
    jibPivot,
    0.82,
    0.38,
    0.58,
    -counterJibLength * 0.72,
    -0.08,
    0,
    new THREE.MeshBasicMaterial({ color: PALETTE.cobalt }),
    inkMat,
  );
  addInkedBox(
    jibPivot,
    0.48,
    0.22,
    0.44,
    -counterJibLength * 0.76,
    0.22,
    0,
    new THREE.MeshBasicMaterial({ color: PALETTE.paper }),
    inkMat,
  );

  // --- 3. TROLLEY CARRIAGE & 3D HOIST HOOK ---
  const hookGroup = new THREE.Group();
  hookGroup.position.set(jibLength * 0.68, 0, 0);
  jibPivot.add(hookGroup);

  // Trolley riding under the boom
  addInkedBox(
    hookGroup,
    0.34,
    0.12,
    0.46,
    0,
    -0.06,
    0,
    new THREE.MeshBasicMaterial({ color: PALETTE.ink }),
    inkMat,
  );

  // Twin vertical steel hoist cables
  const cableLen = 1.38;
  const cableA = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, cableLen, 6),
    cableMat,
  );
  cableA.position.set(-0.04, -cableLen * 0.5 - 0.1, 0);
  hookGroup.add(cableA);
  const cableB = cableA.clone();
  cableB.position.x = 0.04;
  hookGroup.add(cableB);

  // Pulley hook block
  addInkedBox(
    hookGroup,
    0.22,
    0.24,
    0.2,
    0,
    -cableLen - 0.16,
    0,
    createGlowMaterial(PALETTE.yellow, 1.25),
    inkMat,
  );

  return { group, jibPivot, hookGroup };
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
 * Builds the signature pitched-roof Quantum Superposition House.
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

  const outerEdges = new THREE.EdgesGeometry(houseGeom, 12);
  const wireMat = createGlowLineMaterial(PALETTE.pink, 1.5, 0.96);
  const wireframe = new THREE.LineSegments(outerEdges, wireMat);
  group.add(wireframe);

  const detailPts: number[] = [];
  const fz = depth * 0.5 + 0.01;
  detailPts.push(
    -0.22, 0, fz, -0.22, 0.65, fz,
    -0.22, 0.65, fz, 0.22, 0.65, fz,
    0.22, 0.65, fz, 0.22, 0, fz,
    -hw, wallHeight * 0.52, fz, hw, wallHeight * 0.52, fz,
    -hw, wallHeight * 0.52, -fz, hw, wallHeight * 0.52, -fz,
  );
  const detailGeom = new THREE.BufferGeometry();
  detailGeom.setAttribute('position', new THREE.Float32BufferAttribute(detailPts, 3));
  group.add(new THREE.LineSegments(detailGeom, createGlowLineMaterial(PALETTE.pink, 1.2, 0.65)));

  const matA = createSuperpositionShaderMaterial(phase);
  const matB = createSuperpositionShaderMaterial(phase + 2.4);

  const ghostA = new THREE.Mesh(houseGeom, matA);
  ghostA.scale.set(0.86, 0.88, 0.86);
  ghostA.position.set(-0.18, 0.04, 0.08);
  group.add(ghostA);

  const ghostB = new THREE.Mesh(houseGeom, matB);
  ghostB.scale.set(0.82, 0.92, 0.82);
  ghostB.position.set(0.2, 0.02, -0.1);
  group.add(ghostB);

  const echoWire = new THREE.LineSegments(
    outerEdges,
    createGlowLineMaterial(PALETTE.pink, 1.2, 0.35),
  );
  echoWire.position.set(0.14, 0.05, -0.12);
  group.add(echoWire);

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
