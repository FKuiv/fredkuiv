import * as THREE from 'three';
import {
  PALETTE,
  type SharedPBRMaterials,
  createGlowMaterial,
  createVolumetricBeamMaterial,
} from './materials';
import {
  type InputCategory,
  SWARM_INPUTS,
  type SwarmInputItem,
} from '../../data/swarmInputs';

const COLOR_MAP: Record<SwarmInputItem['color'], number> = {
  cobalt: PALETTE.cobalt,
  pink: PALETTE.pink,
  yellow: PALETTE.yellow,
  paper: PALETTE.paper,
};

function sampleSegment(
  out: number[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  steps: number,
) {
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    out.push(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t);
  }
}

function sampleArc(
  out: number[],
  cx: number,
  cy: number,
  r: number,
  startAng: number,
  endAng: number,
  steps: number,
  z = 0,
) {
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startAng + (endAng - startAng) * t;
    out.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
  }
}

/**
 * Generates a crisp 3D holographic nanobot point-cloud sculpture of each category icon
 * inside its containment pod.
 */
function buildIconPointPositions(category: InputCategory): Float32Array {
  const pts: number[] = [];

  if (category === 'BOOK') {
    sampleSegment(pts, 0, -0.34, 0.08, 0, 0.34, 0.08, 9);
    sampleSegment(pts, 0, -0.34, 0.08, -0.52, -0.26, -0.1, 8);
    sampleSegment(pts, -0.52, -0.26, -0.1, -0.52, 0.4, -0.1, 9);
    sampleSegment(pts, -0.52, 0.4, -0.1, 0, 0.34, 0.08, 8);
    sampleSegment(pts, 0, -0.34, 0.08, 0.52, -0.26, -0.1, 8);
    sampleSegment(pts, 0.52, -0.26, -0.1, 0.52, 0.4, -0.1, 9);
    sampleSegment(pts, 0.52, 0.4, -0.1, 0, 0.34, 0.08, 8);
    for (const row of [-0.08, 0.08, 0.22]) {
      sampleSegment(pts, -0.4, row, -0.06, -0.12, row - 0.03, 0.04, 4);
      sampleSegment(pts, 0.12, row - 0.03, 0.04, 0.4, row, -0.06, 4);
    }
  } else if (category === 'YOUTUBE') {
    sampleSegment(pts, -0.5, -0.34, 0, 0.5, -0.34, 0, 10);
    sampleSegment(pts, 0.5, -0.34, 0, 0.5, 0.34, 0, 7);
    sampleSegment(pts, 0.5, 0.34, 0, -0.5, 0.34, 0, 10);
    sampleSegment(pts, -0.5, 0.34, 0, -0.5, -0.34, 0, 7);
    for (const z of [-0.04, 0.04]) {
      sampleSegment(pts, -0.14, -0.2, z, -0.14, 0.2, z, 7);
      sampleSegment(pts, -0.14, 0.2, z, 0.24, 0, z, 7);
      sampleSegment(pts, 0.24, 0, z, -0.14, -0.2, z, 7);
    }
    sampleSegment(pts, -0.05, -0.08, 0, -0.05, 0.08, 0, 3);
    sampleSegment(pts, -0.05, 0.08, 0, 0.1, 0, 0, 3);
  } else if (category === 'ARTICLE') {
    sampleSegment(pts, -0.34, -0.46, 0, 0.34, -0.46, 0, 8);
    sampleSegment(pts, 0.34, -0.46, 0, 0.34, 0.26, 0, 9);
    sampleSegment(pts, 0.34, 0.26, 0, 0.14, 0.46, 0, 4);
    sampleSegment(pts, 0.14, 0.46, 0, -0.34, 0.46, 0, 6);
    sampleSegment(pts, -0.34, 0.46, 0, -0.34, -0.46, 0, 11);
    sampleSegment(pts, 0.14, 0.46, 0, 0.14, 0.26, 0, 3);
    sampleSegment(pts, 0.14, 0.26, 0, 0.34, 0.26, 0, 3);
    sampleSegment(pts, -0.22, 0.14, 0.02, 0.18, 0.14, 0.02, 6);
    sampleSegment(pts, -0.22, -0.02, 0.02, 0.22, -0.02, 0.02, 7);
    sampleSegment(pts, -0.22, -0.18, 0.02, 0.22, -0.18, 0.02, 7);
    sampleSegment(pts, -0.22, -0.34, 0.02, 0.08, -0.34, 0.02, 5);
  } else if (category === 'PODCAST') {
    sampleArc(pts, 0, 0.22, 0.14, 0, Math.PI, 8);
    sampleArc(pts, 0, -0.02, 0.14, Math.PI, Math.PI * 2, 8);
    sampleSegment(pts, -0.14, -0.02, 0, -0.14, 0.22, 0, 5);
    sampleSegment(pts, 0.14, -0.02, 0, 0.14, 0.22, 0, 5);
    sampleArc(pts, 0, -0.04, 0.24, Math.PI, Math.PI * 2, 10);
    sampleSegment(pts, 0, -0.28, 0, 0, -0.46, 0, 4);
    sampleSegment(pts, -0.18, -0.46, 0, 0.18, -0.46, 0, 6);
    sampleArc(pts, 0, 0.1, 0.36, -0.65, 0.65, 7);
    sampleArc(pts, 0, 0.1, 0.5, -0.7, 0.7, 9);
    sampleArc(pts, 0, 0.1, 0.36, Math.PI - 0.65, Math.PI + 0.65, 7);
    sampleArc(pts, 0, 0.1, 0.5, Math.PI - 0.7, Math.PI + 0.7, 9);
  } else if (category === 'MUSIC') {
    sampleArc(pts, -0.26, -0.28, 0.12, 0, Math.PI * 2, 10);
    sampleArc(pts, 0.24, -0.2, 0.12, 0, Math.PI * 2, 10);
    sampleSegment(pts, -0.14, -0.26, 0, -0.14, 0.34, 0, 9);
    sampleSegment(pts, 0.36, -0.18, 0, 0.36, 0.44, 0, 9);
    sampleSegment(pts, -0.14, 0.34, 0, 0.36, 0.44, 0, 9);
    sampleSegment(pts, -0.14, 0.22, 0, 0.36, 0.32, 0, 9);
  } else {
    for (let ring = 0; ring < 3; ring++) {
      const tilt = (ring / 3) * Math.PI;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rx = Math.cos(a) * 0.46;
        const ry = Math.sin(a) * 0.19;
        const x = rx * Math.cos(tilt) - ry * Math.sin(tilt);
        const y = rx * Math.sin(tilt) + ry * Math.cos(tilt);
        const z = Math.sin(a) * 0.16 * (ring === 1 ? -1 : 1);
        pts.push(x, y, z);
      }
    }
    sampleArc(pts, 0, 0, 0.08, 0, Math.PI * 2, 8);
  }

  return new Float32Array(pts);
}

interface ParticleIconHandle {
  points: THREE.Points;
  basePositions: Float32Array;
  material: THREE.PointsMaterial;
}

function createParticleIconCore(
  category: InputCategory,
  radius: number,
): ParticleIconHandle {
  const raw = buildIconPointPositions(category);
  const scaled = new Float32Array(raw.length);
  const live = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    scaled[i] = raw[i] * radius * 0.92;
    live[i] = scaled[i];
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(live, 3));

  const material = new THREE.PointsMaterial({
    color: new THREE.Color(PALETTE.paper).multiplyScalar(1.35),
    size: Math.max(0.055, radius * 0.095),
    transparent: true,
    opacity: 0.98,
    sizeAttenuation: true,
    toneMapped: false,
  });

  const points = new THREE.Points(geom, material);
  return { points, basePositions: scaled, material };
}

/**
 * High-fidelity Optical Glass / Nanotech Containment Orb Shader:
 * - Physical-feeling specular highlight + sharp Fresnel rim
 * - Subtle thin-film cybernetic iridescence & micro-hex surface lattice
 * - Crystal clear center so the holographic icon core pops sharply!
 */
function createNanotechGlassMaterial(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uCyan: { value: new THREE.Color(PALETTE.cyan) },
      uTime: { value: 0 },
      uPhase: { value: Math.random() * 6.28 },
      uHighlight: { value: 0 },
      uDim: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        float breath = 1.0 + sin(uTime * 1.4 + uPhase + position.y * 2.2) * 0.015;
        vec3 displaced = position * breath;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uCyan;
      uniform float uTime;
      uniform float uHighlight;
      uniform float uDim;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewDir);
        float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.6);

        // Crisp specular reflection catchlight simulating overhead cyberpunk city lights
        vec3 lightDir = normalize(vec3(-0.45, 0.72, 0.55));
        vec3 halfVec = normalize(lightDir + v);
        float spec = pow(max(dot(n, halfVec), 0.0), 48.0) * 0.95;

        // Subtle micro-tech equatorial scan bands on the glass shell
        float latLines = smoothstep(0.95, 1.0, abs(sin(vLocalPos.y * 26.0 - uTime * 1.1)));
        float coreDepth = pow(ndv, 2.4) * 0.08;

        vec3 glassCol = mix(uColor, uCyan, fresnel * 0.25) * (0.72 + fresnel * 0.95);
        glassCol += vec3(1.0, 0.97, 0.92) * spec;
        glassCol += uColor * latLines * 0.14;

        float boost = 1.0 + uHighlight * 0.7;
        float alpha = (0.07 + fresnel * 0.76 + spec * 0.65 + latLines * 0.07 + coreDepth) * mix(1.0, 0.14, uDim);

        gl_FragColor = vec4(glassCol * boost, alpha);
      }
    `,
  });
}

/**
 * Builds the cyberpunk megastructure underworld chassis beneath the city slab:
 * - Heavy dark-titanium structural under-girders & industrial hanging conduits
 * - Curved dual-layer Voronoi hexagonal nanotech reactor lattice
 *   (dark metallic outer frame + glowing HDR Cobalt-to-Warm-Paper plasma core)
 * - Central glowing reactor turbine ring & volumetric downward light shafts!
 */
function createUnderworldChassis(
  slabW: number,
  slabD: number,
  shared: SharedPBRMaterials,
): THREE.Group {
  const group = new THREE.Group();
  const cols = 13;
  const rows = 7;
  const halfW = slabW * 0.49;
  const halfD = slabD * 0.48;

  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const getBowlY = (x: number, z: number) => {
    const nx = x / halfW;
    const nz = z / halfD;
    const r2 = Math.min(1, nx * nx * 0.85 + nz * nz * 0.95);
    return -0.42 - Math.pow(1 - r2, 1.35) * 1.65;
  };

  interface Strut {
    a: THREE.Vector3;
    b: THREE.Vector3;
    midX: number;
  }
  const struts: Strut[] = [];
  const edgeSet = new Set<string>();

  const addStrut = (a: THREE.Vector3, b: THREE.Vector3) => {
    const keyA = `${a.x.toFixed(2)},${a.z.toFixed(2)}`;
    const keyB = `${b.x.toFixed(2)},${b.z.toFixed(2)}`;
    const key = keyA < keyB ? `${keyA}|${keyB}` : `${keyB}|${keyA}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    struts.push({ a, b, midX: (a.x + b.x) * 0.5 });
  };

  const cellW = (halfW * 2) / cols;
  const cellD = (halfD * 2) / rows;
  const hexRadiusX = cellW * 0.58;
  const hexRadiusZ = cellD * 0.62;

  const vMap = new Map<string, THREE.Vector3>();
  const getVertex = (rawX: number, rawZ: number): THREE.Vector3 => {
    const qx = Math.round(rawX * 3.2) / 3.2;
    const qz = Math.round(rawZ * 3.2) / 3.2;
    const key = `${qx.toFixed(2)},${qz.toFixed(2)}`;
    const existing = vMap.get(key);
    if (existing) return existing;

    const cx = THREE.MathUtils.clamp(qx, -halfW, halfW);
    const cz = THREE.MathUtils.clamp(qz, -halfD, halfD);
    const isRim = Math.abs(cx) > halfW * 0.92 || Math.abs(cz) > halfD * 0.9;
    const jx = isRim ? 0 : (rand() - 0.5) * cellW * 0.34;
    const jz = isRim ? 0 : (rand() - 0.5) * cellD * 0.34;
    const fx = THREE.MathUtils.clamp(cx + jx, -halfW, halfW);
    const fz = THREE.MathUtils.clamp(cz + jz, -halfD, halfD);
    const pt = new THREE.Vector3(fx, getBowlY(fx, fz), fz);
    vMap.set(key, pt);
    return pt;
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const offsetX = r % 2 === 0 ? 0 : cellW * 0.5;
      const centerX = -halfW + (c + 0.5) * cellW + offsetX;
      const centerZ = -halfD + (r + 0.5) * cellD;
      if (Math.abs(centerX) > halfW * 0.98) continue;

      const corners: THREE.Vector3[] = [];
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const vx = centerX + Math.cos(ang) * hexRadiusX;
        const vz = centerZ + Math.sin(ang) * hexRadiusZ;
        corners.push(getVertex(vx, vz));
      }
      for (let k = 0; k < 6; k++) {
        addStrut(corners[k], corners[(k + 1) % 6]);
      }
    }
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  // Layer 1: Dark titanium PBR structural exoskeleton lattice
  const metalInstanced = new THREE.InstancedMesh(unitBox, shared.darkSteel, struts.length);
  // Layer 2: Inner glowing plasma/fiber-optic Voronoi conduits (Cobalt left -> Warm Paper/Yellow right)
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glowInstanced = new THREE.InstancedMesh(unitBox, glowMat, struts.length);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const colLeft = new THREE.Color(PALETTE.cobalt).multiplyScalar(1.45);
  const colRight = new THREE.Color(PALETTE.paper).multiplyScalar(1.18);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < struts.length; i++) {
    const { a, b, midX } = struts[i];
    dir.subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) continue;
    mid.addVectors(a, b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());

    // Heavy structural metallic beam slightly above
    dummy.position.set(mid.x, mid.y + 0.055, mid.z);
    dummy.quaternion.copy(q);
    dummy.scale.set(0.085, len, 0.085);
    dummy.updateMatrix();
    metalInstanced.setMatrixAt(i, dummy.matrix);

    // Crisp glowing plasma vein on underside
    dummy.position.copy(mid);
    dummy.scale.set(0.032, len, 0.032);
    dummy.updateMatrix();
    glowInstanced.setMatrixAt(i, dummy.matrix);

    const t = THREE.MathUtils.clamp((midX / halfW + 1) * 0.5, 0, 1);
    const smoothT = THREE.MathUtils.smoothstep(t, 0.32, 0.68);
    tmpCol.copy(colLeft).lerp(colRight, smoothT);
    glowInstanced.setColorAt(i, tmpCol);
  }
  metalInstanced.instanceMatrix.needsUpdate = true;
  glowInstanced.instanceMatrix.needsUpdate = true;
  if (glowInstanced.instanceColor) glowInstanced.instanceColor.needsUpdate = true;

  group.add(metalInstanced);
  group.add(glowInstanced);

  // Heavy industrial underside cross-girders & hanging mechanical pipes
  for (const gx of [-6.0, -2.0, 2.0, 6.0]) {
    const girder = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.36, slabD * 0.88),
      shared.darkSteel,
    );
    girder.position.set(gx, -0.58, 0);
    group.add(girder);
  }

  // Central Underworld Nanotech Reactor Core Ring + Vertical Conduit Column plugging into City Deck!
  const reactorRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.11, 14, 40),
    shared.darkSteel,
  );
  reactorRing.rotation.x = Math.PI * 0.5;
  reactorRing.position.set(0, -1.95, 0);
  group.add(reactorRing);

  const reactorGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.045, 10, 40),
    createGlowMaterial(PALETTE.cyan, 1.65),
  );
  reactorGlow.rotation.x = Math.PI * 0.5;
  reactorGlow.position.set(0, -1.98, 0);
  group.add(reactorGlow);

  // Secondary inner Acid Yellow turbine ring
  const reactorInnerGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.032, 10, 32),
    createGlowMaterial(PALETTE.yellow, 1.55),
  );
  reactorInnerGlow.rotation.x = Math.PI * 0.5;
  reactorInnerGlow.position.set(0, -1.92, 0);
  group.add(reactorInnerGlow);

  // Vertical armored conduit shaft physically connecting the underside reactor circle up into the city slab!
  const coreColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.88, 1.58, 24, 1, true),
    createGlowMaterial(PALETTE.cyan, 1.15),
  );
  coreColumn.position.set(0, -1.2, 0);
  group.add(coreColumn);

  // Dark titanium structural ribs cradling the vertical energy shaft
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.58, 0.16),
      shared.darkSteel,
    );
    rib.position.set(Math.cos(ang) * 0.84, -1.2, Math.sin(ang) * 0.84);
    rib.rotation.y = -ang;
    group.add(rib);
  }

  // Soft volumetric light shaft radiating downward from the central reactor core
  const reactorShaft = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 4.5, 24, 1, true),
    createVolumetricBeamMaterial(PALETTE.cobalt, 0.09),
  );
  reactorShaft.position.set(0, -4.2, 0);
  group.add(reactorShaft);

  return group;
}

export interface IdeaCellHandle {
  data: SwarmInputItem;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  membraneMat: THREE.ShaderMaterial;
  gimbalOuter: THREE.Mesh;
  gimbalInner: THREE.Mesh;
  iconCore: ParticleIconHandle;
  beamLine: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  basePos: THREE.Vector3;
  phase: number;
  highlightVal: number;
  dimVal: number;
  undersideY: number;
}

export interface IdeaSwarmHandle {
  group: THREE.Group;
  cells: IdeaCellHandle[];
  update: (
    elapsed: number,
    dt: number,
    year: number,
    activeFilter: InputCategory | 'ALL',
    selectedId: string | null,
    hoveredId: string | null,
    cameraQuaternion: THREE.Quaternion,
  ) => void;
}

export function buildIdeaSwarm(
  slabW: number,
  slabD: number,
  shared: SharedPBRMaterials,
): IdeaSwarmHandle {
  const group = new THREE.Group();

  const underworld = createUnderworldChassis(slabW, slabD, shared);
  group.add(underworld);

  const halfW = slabW * 0.49;
  const halfD = slabD * 0.48;
  const getBowlY = (x: number, z: number) => {
    const nx = x / halfW;
    const nz = z / halfD;
    const r2 = Math.min(1, nx * nx * 0.85 + nz * nz * 0.95);
    return -0.42 - Math.pow(1 - r2, 1.35) * 1.65;
  };

  const cells: IdeaCellHandle[] = [];
  const sphereGeom = new THREE.SphereGeometry(1, 32, 24);

  for (let i = 0; i < SWARM_INPUTS.length; i++) {
    const item = SWARM_INPUTS[i];
    const colorHex = COLOR_MAP[item.color];
    const cellGroup = new THREE.Group();
    const basePos = new THREE.Vector3(...item.pos);
    cellGroup.position.copy(basePos);

    // 1. Optical glass nanotech containment sphere
    const membraneMat = createNanotechGlassMaterial(colorHex);
    const hitMesh = new THREE.Mesh(sphereGeom, membraneMat);
    hitMesh.scale.setScalar(item.radius);
    hitMesh.userData.cellId = item.id;
    cellGroup.add(hitMesh);

    // 2. Precision-machined counter-rotating dark-titanium gimbal rings
    const gimbalOuter = new THREE.Mesh(
      new THREE.TorusGeometry(item.radius * 1.12, 0.022, 8, 32),
      shared.darkSteel,
    );
    gimbalOuter.rotation.x = Math.PI * 0.38;
    cellGroup.add(gimbalOuter);

    const gimbalInner = new THREE.Mesh(
      new THREE.TorusGeometry(item.radius * 1.05, 0.014, 8, 28),
      createGlowMaterial(colorHex, 1.45),
    );
    gimbalInner.rotation.y = Math.PI * 0.25;
    cellGroup.add(gimbalInner);

    // Machined dark-titanium polar emitter caps (top & bottom of containment orb)
    const capGeom = new THREE.CylinderGeometry(item.radius * 0.22, item.radius * 0.3, 0.07, 12);
    const topCap = new THREE.Mesh(capGeom, shared.darkSteel);
    topCap.position.y = item.radius * 0.98;
    cellGroup.add(topCap);
    const botCap = new THREE.Mesh(capGeom, shared.darkSteel);
    botCap.rotation.x = Math.PI;
    botCap.position.y = -item.radius * 0.98;
    cellGroup.add(botCap);

    // 3. Self-assembled holographic nanobot icon inside the glass orb
    const iconCore = createParticleIconCore(item.category, item.radius);
    cellGroup.add(iconCore.points);

    // 4. Vertical luminous data-tether beam rising into the underworld chassis
    const undersideY = getBowlY(basePos.x, basePos.z);
    const streamH = Math.max(0.6, undersideY - basePos.y);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.35),
      transparent: true,
      opacity: item.featured ? 0.32 : 0.14,
      toneMapped: false,
    });
    const beamLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.032, streamH, 8, 1, true),
      beamMat,
    );
    beamLine.position.set(0, streamH * 0.5, 0);
    cellGroup.add(beamLine);

    group.add(cellGroup);
    cells.push({
      data: item,
      group: cellGroup,
      hitMesh,
      membraneMat,
      gimbalOuter,
      gimbalInner,
      iconCore,
      beamLine,
      beamMat,
      basePos,
      phase: i * 1.15,
      highlightVal: 0,
      dimVal: 0,
      undersideY,
    });
  }

  // --- 3D INSTANCED RISING NANOBOT SWARM (Physical micro-cubes building the city!) ---
  const nanoCount = 360;
  const nanoGeom = new THREE.BoxGeometry(0.065, 0.065, 0.065);
  const nanoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.8,
    emissive: new THREE.Color(0x2845b8),
    emissiveIntensity: 0.65,
  });
  const nanoInstanced = new THREE.InstancedMesh(nanoGeom, nanoMat, nanoCount);

  interface NanoData {
    cellIdx: number;
    offsetX: number;
    offsetZ: number;
    y: number;
    speed: number;
    scale: number;
    rotSpeed: number;
  }
  const nanos: NanoData[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < nanoCount; i++) {
    const ci = i % cells.length;
    const c = cells[ci];
    const spread = c.data.radius * 0.62;
    const ox = (Math.random() - 0.5) * spread;
    const oz = (Math.random() - 0.5) * spread;
    const y = THREE.MathUtils.lerp(c.basePos.y, c.undersideY, Math.random());

    nanos.push({
      cellIdx: ci,
      offsetX: ox,
      offsetZ: oz,
      y,
      speed: 0.45 + (i % 9) * 0.14,
      scale: 0.55 + (i % 5) * 0.22,
      rotSpeed: 0.8 + (i % 7) * 0.35,
    });

    tmpColor.setHex(COLOR_MAP[c.data.color]);
    nanoInstanced.setColorAt(i, tmpColor);
  }
  if (nanoInstanced.instanceColor) nanoInstanced.instanceColor.needsUpdate = true;
  group.add(nanoInstanced);

  // Ambient dark-titanium nanobot drones orbiting through the underworld mist
  const ambientDrones: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  const ambientColors = [PALETTE.cobalt, PALETTE.pink, PALETTE.yellow, PALETTE.cyan];
  for (let i = 0; i < 20; i++) {
    const col = ambientColors[i % ambientColors.length];
    const drone = new THREE.Group();
    const rad = 0.09 + (i % 4) * 0.035;
    const hull = new THREE.Mesh(
      new THREE.OctahedronGeometry(rad, 0),
      shared.darkSteel,
    );
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(rad * 0.55, 0),
      createGlowMaterial(col, 1.5),
    );
    drone.add(hull, core);

    const ax = ((i * 3.7) % 16.0) - 8.0;
    const ay = -2.85 - ((i * 1.37) % 2.6);
    const az = ((i * 2.9) % 7.6) - 3.8;
    drone.position.set(ax, ay, az);
    group.add(drone);
    ambientDrones.push({ mesh: drone, baseY: ay, phase: i * 0.9 });
  }

  const nanoDummy = new THREE.Object3D();

  // --- UPDATE LOOP ---
  function update(
    elapsed: number,
    dt: number,
    year: number,
    activeFilter: InputCategory | 'ALL',
    selectedId: string | null,
    hoveredId: string | null,
    cameraQuaternion: THREE.Quaternion,
  ) {
    const smooth = 1 - Math.exp(-dt * 8);

    for (const c of cells) {
      const matchesFilter = activeFilter === 'ALL' || c.data.category === activeFilter;
      const isDiscovered = c.data.year <= year + 0.15;
      const isSelected = c.data.id === selectedId;
      const isHovered = c.data.id === hoveredId;

      const targetHighlight = isSelected ? 1.0 : isHovered ? 0.65 : 0.0;
      const targetDim = matchesFilter && isDiscovered ? 0.0 : 1.0;

      c.highlightVal += (targetHighlight - c.highlightVal) * smooth;
      c.dimVal += (targetDim - c.dimVal) * smooth;

      c.membraneMat.uniforms.uTime.value = elapsed;
      c.membraneMat.uniforms.uHighlight.value = c.highlightVal;
      c.membraneMat.uniforms.uDim.value = c.dimVal;

      const bob = Math.sin(elapsed * 1.15 + c.phase) * 0.1;
      c.group.position.y = c.basePos.y + bob;

      // Counter-rotating precision metallic gimbal rings
      const spinBoost = 1 + c.highlightVal * 2.2;
      c.gimbalOuter.rotation.z = elapsed * 0.35 * spinBoost + c.phase;
      c.gimbalOuter.rotation.x = Math.PI * 0.38 + Math.sin(elapsed * 0.6 + c.phase) * 0.18;
      c.gimbalInner.rotation.y = -elapsed * 0.55 * spinBoost + c.phase;
      c.gimbalInner.rotation.x = elapsed * 0.25 + c.phase;

      // Billboard holographic particle icon toward camera
      c.iconCore.points.quaternion.copy(cameraQuaternion);
      c.iconCore.points.rotateY(Math.sin(elapsed * 0.9 + c.phase) * 0.16);

      const posAttr = c.iconCore.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const base = c.iconCore.basePositions;
      const jitterAmp = (1 - c.highlightVal * 0.72) * 0.015 * c.data.radius;
      for (let p = 0; p < posAttr.count; p++) {
        const bx = base[p * 3];
        const by = base[p * 3 + 1];
        const bz = base[p * 3 + 2];
        posAttr.setXYZ(
          p,
          bx + Math.sin(elapsed * 2.4 + p * 0.7 + c.phase) * jitterAmp,
          by + Math.cos(elapsed * 2.1 + p * 0.9 + c.phase) * jitterAmp,
          bz + Math.sin(elapsed * 1.8 + p * 0.5) * jitterAmp,
        );
      }
      posAttr.needsUpdate = true;

      c.iconCore.material.opacity = (0.98 - c.dimVal * 0.82) * (0.92 + c.highlightVal * 0.08);
      const s = 1.0 + c.highlightVal * 0.14;
      c.hitMesh.scale.setScalar(c.data.radius * s);
      c.iconCore.points.scale.setScalar(s);
      c.gimbalOuter.scale.setScalar(s);
      c.gimbalInner.scale.setScalar(s);

      const baseBeamOpacity = c.data.featured ? 0.32 : 0.14;
      c.beamMat.opacity =
        (baseBeamOpacity + c.highlightVal * 0.58) * (1 - c.dimVal * 0.85);
      c.beamLine.scale.x = 1 + c.highlightVal * 1.4;
      c.beamLine.scale.z = 1 + c.highlightVal * 1.4;
    }

    for (const a of ambientDrones) {
      a.mesh.position.y = a.baseY + Math.sin(elapsed * 0.9 + a.phase) * 0.12;
      a.mesh.rotation.y = elapsed * 0.45 + a.phase;
      a.mesh.rotation.x = Math.sin(elapsed * 0.7 + a.phase) * 0.35;
    }

    // Animate 3D instanced rising nanobot cubes streaming into the underworld
    for (let i = 0; i < nanoCount; i++) {
      const n = nanos[i];
      const c = cells[n.cellIdx];
      const boost = 1 + c.highlightVal * 1.8;
      n.y += n.speed * boost * dt;
      if (n.y > c.undersideY) {
        n.y = c.basePos.y + Math.sin(elapsed + i) * 0.12;
      }
      const swirl = (n.y - c.basePos.y) * 0.35;
      const sx = c.basePos.x + n.offsetX * Math.cos(swirl) - n.offsetZ * Math.sin(swirl);
      const sz = c.basePos.z + n.offsetX * Math.sin(swirl) + n.offsetZ * Math.cos(swirl);

      nanoDummy.position.set(sx, n.y, sz);
      nanoDummy.rotation.set(elapsed * n.rotSpeed, elapsed * n.rotSpeed * 0.7, 0);
      const visScale = n.scale * (1 - c.dimVal * 0.85) * (1 + c.highlightVal * 0.45);
      nanoDummy.scale.setScalar(Math.max(0.001, visScale));
      nanoDummy.updateMatrix();
      nanoInstanced.setMatrixAt(i, nanoDummy.matrix);
    }
    nanoInstanced.instanceMatrix.needsUpdate = true;
  }

  return { group, cells, update };
}
