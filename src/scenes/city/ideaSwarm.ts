import * as THREE from 'three';
import { PALETTE, createGlowLineMaterial } from './materials';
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

/**
 * Samples evenly spaced 3D points along a line segment into a flat array.
 */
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

/**
 * Samples points along a circular arc in the XY plane.
 */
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
 * Generates a crisp 3D point-cloud sculpture of a recognizable category icon
 * (open book, video play button, article page, podcast mic/waves, music notes,
 * or hobby atom) made of tiny luminous nanobot particles inside each cell!
 */
function buildIconPointPositions(category: InputCategory): Float32Array {
  const pts: number[] = [];

  if (category === 'BOOK') {
    // Open book: angled left & right pages meeting at a central spine
    // Spine
    sampleSegment(pts, 0, -0.34, 0.08, 0, 0.34, 0.08, 9);
    // Left page outline (angled forward in Z)
    sampleSegment(pts, 0, -0.34, 0.08, -0.52, -0.26, -0.1, 8);
    sampleSegment(pts, -0.52, -0.26, -0.1, -0.52, 0.4, -0.1, 9);
    sampleSegment(pts, -0.52, 0.4, -0.1, 0, 0.34, 0.08, 8);
    // Right page outline
    sampleSegment(pts, 0, -0.34, 0.08, 0.52, -0.26, -0.1, 8);
    sampleSegment(pts, 0.52, -0.26, -0.1, 0.52, 0.4, -0.1, 9);
    sampleSegment(pts, 0.52, 0.4, -0.1, 0, 0.34, 0.08, 8);
    // Crisp text lines inside both pages
    for (const row of [-0.08, 0.08, 0.22]) {
      sampleSegment(pts, -0.4, row, -0.06, -0.12, row - 0.03, 0.04, 4);
      sampleSegment(pts, 0.12, row - 0.03, 0.04, 0.4, row, -0.06, 4);
    }
  } else if (category === 'YOUTUBE') {
    // Video frame border + bold centered Play triangle (▶)
    sampleSegment(pts, -0.5, -0.34, 0, 0.5, -0.34, 0, 10);
    sampleSegment(pts, 0.5, -0.34, 0, 0.5, 0.34, 0, 7);
    sampleSegment(pts, 0.5, 0.34, 0, -0.5, 0.34, 0, 10);
    sampleSegment(pts, -0.5, 0.34, 0, -0.5, -0.34, 0, 7);
    // Play triangle (doubled in slight Z depth for 3D crispness)
    for (const z of [-0.04, 0.04]) {
      sampleSegment(pts, -0.14, -0.2, z, -0.14, 0.2, z, 7);
      sampleSegment(pts, -0.14, 0.2, z, 0.24, 0, z, 7);
      sampleSegment(pts, 0.24, 0, z, -0.14, -0.2, z, 7);
    }
    // Inner play fill sparkle
    sampleSegment(pts, -0.05, -0.08, 0, -0.05, 0.08, 0, 3);
    sampleSegment(pts, -0.05, 0.08, 0, 0.1, 0, 0, 3);
  } else if (category === 'ARTICLE') {
    // Editorial document sheet + folded corner + crisp text lines
    sampleSegment(pts, -0.34, -0.46, 0, 0.34, -0.46, 0, 8);
    sampleSegment(pts, 0.34, -0.46, 0, 0.34, 0.26, 0, 9);
    sampleSegment(pts, 0.34, 0.26, 0, 0.14, 0.46, 0, 4);
    sampleSegment(pts, 0.14, 0.46, 0, -0.34, 0.46, 0, 6);
    sampleSegment(pts, -0.34, 0.46, 0, -0.34, -0.46, 0, 11);
    // Fold corner crease
    sampleSegment(pts, 0.14, 0.46, 0, 0.14, 0.26, 0, 3);
    sampleSegment(pts, 0.14, 0.26, 0, 0.34, 0.26, 0, 3);
    // Horizontal lines of text
    sampleSegment(pts, -0.22, 0.14, 0.02, 0.18, 0.14, 0.02, 6);
    sampleSegment(pts, -0.22, -0.02, 0.02, 0.22, -0.02, 0.02, 7);
    sampleSegment(pts, -0.22, -0.18, 0.02, 0.22, -0.18, 0.02, 7);
    sampleSegment(pts, -0.22, -0.34, 0.02, 0.08, -0.34, 0.02, 5);
  } else if (category === 'PODCAST') {
    // Studio broadcast microphone + stand + twin radio wave arcs
    // Capsule head
    sampleArc(pts, 0, 0.22, 0.14, 0, Math.PI, 8);
    sampleArc(pts, 0, -0.02, 0.14, Math.PI, Math.PI * 2, 8);
    sampleSegment(pts, -0.14, -0.02, 0, -0.14, 0.22, 0, 5);
    sampleSegment(pts, 0.14, -0.02, 0, 0.14, 0.22, 0, 5);
    // U-cradle & stand
    sampleArc(pts, 0, -0.04, 0.24, Math.PI, Math.PI * 2, 10);
    sampleSegment(pts, 0, -0.28, 0, 0, -0.46, 0, 4);
    sampleSegment(pts, -0.18, -0.46, 0, 0.18, -0.46, 0, 6);
    // Radio wave arcs on left & right
    sampleArc(pts, 0, 0.1, 0.36, -0.65, 0.65, 7);
    sampleArc(pts, 0, 0.1, 0.5, -0.7, 0.7, 9);
    sampleArc(pts, 0, 0.1, 0.36, Math.PI - 0.65, Math.PI + 0.65, 7);
    sampleArc(pts, 0, 0.1, 0.5, Math.PI - 0.7, Math.PI + 0.7, 9);
  } else if (category === 'MUSIC') {
    // Beamed eighth notes (♫)
    sampleArc(pts, -0.26, -0.28, 0.12, 0, Math.PI * 2, 10);
    sampleArc(pts, 0.24, -0.2, 0.12, 0, Math.PI * 2, 10);
    // Stems
    sampleSegment(pts, -0.14, -0.26, 0, -0.14, 0.34, 0, 9);
    sampleSegment(pts, 0.36, -0.18, 0, 0.36, 0.44, 0, 9);
    // Double top beams
    sampleSegment(pts, -0.14, 0.34, 0, 0.36, 0.44, 0, 9);
    sampleSegment(pts, -0.14, 0.22, 0, 0.36, 0.32, 0, 9);
  } else {
    // HOBBY: 3D Atom / Spark orbitals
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
    // Bright central nucleus cluster
    sampleArc(pts, 0, 0, 0.08, 0, Math.PI * 2, 8);
  }

  return new Float32Array(pts);
}

interface ParticleIconHandle {
  points: THREE.Points;
  basePositions: Float32Array;
  material: THREE.PointsMaterial;
}

/**
 * Creates a self-assembling micro-particle icon inside a cell sphere.
 * Particles gently shimmer in 3D and tighten to razor clarity when highlighted.
 */
function createParticleIconCore(
  category: InputCategory,
  radius: number,
): ParticleIconHandle {
  const raw = buildIconPointPositions(category);
  const scaled = new Float32Array(raw.length);
  const live = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    scaled[i] = raw[i] * radius;
    live[i] = scaled[i];
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(live, 3));

  // Crisp Warm Paper HDR points so the icon reads with unmistakable high contrast inside any cell color!
  const material = new THREE.PointsMaterial({
    color: new THREE.Color(PALETTE.paper).multiplyScalar(1.18),
    size: Math.max(0.065, radius * 0.105),
    transparent: true,
    opacity: 0.96,
    sizeAttenuation: true,
    toneMapped: false,
  });

  const points = new THREE.Points(geom, material);
  return { points, basePositions: scaled, material };
}

/**
 * Custom GLSL Translucent Biological-Nanotech Cell Membrane Shader.
 */
function createCellMembraneMaterial(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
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

      void main() {
        float breath = 1.0 + sin(uTime * 1.6 + uPhase + position.y * 2.5) * 0.022;
        vec3 displaced = position * breath;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uHighlight;
      uniform float uDim;

      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
        float fresnel = pow(1.0 - ndv, 2.2);
        // Keep interior extra clear so the particle-formed icon inside pops sharply!
        float coreTint = pow(ndv, 2.0) * 0.12;

        float boost = 1.0 + uHighlight * 0.6;
        float alpha = (0.1 + fresnel * 0.72 + coreTint) * mix(1.0, 0.15, uDim);

        vec3 hdr = uColor * (0.76 + fresnel * 0.62) * boost;
        gl_FragColor = vec4(hdr, alpha);
      }
    `,
  });
}

/**
 * Builds the curved glowing Voronoi / hexagonal cellular underside beneath the city slab.
 */
function createVoronoiUnderside(slabW: number, slabD: number): THREE.Group {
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
    return -0.35 - Math.pow(1 - r2, 1.35) * 1.62;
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
  const strutMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const instanced = new THREE.InstancedMesh(unitBox, strutMat, struts.length);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const colLeft = new THREE.Color(PALETTE.cobalt).multiplyScalar(1.22);
  const colRight = new THREE.Color(PALETTE.paper).multiplyScalar(1.06);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < struts.length; i++) {
    const { a, b, midX } = struts[i];
    dir.subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) continue;
    mid.addVectors(a, b).multiplyScalar(0.5);
    dummy.position.copy(mid);
    dummy.quaternion.setFromUnitVectors(up, dir.normalize());
    dummy.scale.set(0.036, len, 0.036);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);

    const t = THREE.MathUtils.clamp((midX / halfW + 1) * 0.5, 0, 1);
    const smoothT = THREE.MathUtils.smoothstep(t, 0.34, 0.66);
    tmpCol.copy(colLeft).lerp(colRight, smoothT);
    instanced.setColorAt(i, tmpCol);
  }
  instanced.instanceMatrix.needsUpdate = true;
  if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  group.add(instanced);

  return group;
}

export interface IdeaCellHandle {
  data: SwarmInputItem;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  membraneMat: THREE.ShaderMaterial;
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

export function buildIdeaSwarm(slabW: number, slabD: number): IdeaSwarmHandle {
  const group = new THREE.Group();

  const voronoi = createVoronoiUnderside(slabW, slabD);
  group.add(voronoi);

  const halfW = slabW * 0.49;
  const halfD = slabD * 0.48;
  const getBowlY = (x: number, z: number) => {
    const nx = x / halfW;
    const nz = z / halfD;
    const r2 = Math.min(1, nx * nx * 0.85 + nz * nz * 0.95);
    return -0.35 - Math.pow(1 - r2, 1.35) * 1.62;
  };

  const cells: IdeaCellHandle[] = [];
  const sphereGeom = new THREE.SphereGeometry(1, 28, 22);

  for (let i = 0; i < SWARM_INPUTS.length; i++) {
    const item = SWARM_INPUTS[i];
    const colorHex = COLOR_MAP[item.color];
    const cellGroup = new THREE.Group();
    const basePos = new THREE.Vector3(...item.pos);
    cellGroup.position.copy(basePos);

    // Outer translucent Fresnel membrane
    const membraneMat = createCellMembraneMaterial(colorHex);
    const hitMesh = new THREE.Mesh(sphereGeom, membraneMat);
    hitMesh.scale.setScalar(item.radius);
    hitMesh.userData.cellId = item.id;
    cellGroup.add(hitMesh);

    // Self-assembled micro-particle icon inside the sphere!
    const iconCore = createParticleIconCore(item.category, item.radius);
    cellGroup.add(iconCore.points);

    // Vertical luminous energy stream rising into Voronoi canopy
    const undersideY = getBowlY(basePos.x, basePos.z);
    const streamH = Math.max(0.6, undersideY - basePos.y);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.25),
      transparent: true,
      opacity: item.featured ? 0.34 : 0.14,
      toneMapped: false,
    });
    const beamLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.036, streamH, 8, 1, true),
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

  // Ambient floating micro-cells for biological depth
  const ambientCells: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  const ambientColors = [PALETTE.cobalt, PALETTE.pink, PALETTE.yellow, PALETTE.paper];
  for (let i = 0; i < 18; i++) {
    const col = ambientColors[i % ambientColors.length];
    const isWire = i % 3 === 0;
    const rad = 0.13 + (i % 4) * 0.05;
    const obj: THREE.Object3D = isWire
      ? new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(rad * 1.4, 0)),
          createGlowLineMaterial(col, 1.15, 0.45),
        )
      : new THREE.Mesh(sphereGeom, createCellMembraneMaterial(col));
    if (!isWire) obj.scale.setScalar(rad);

    const ax = ((i * 3.7) % 15.6) - 7.8;
    const ay = -2.85 - ((i * 1.37) % 2.4);
    const az = ((i * 2.9) % 7.2) - 3.6;
    obj.position.set(ax, ay, az);
    group.add(obj);
    ambientCells.push({ mesh: obj, baseY: ay, phase: i * 0.9 });
  }

  // Rising sparkle particles streaming upward into Voronoi canopy
  const sparkCount = 300;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkCol = new Float32Array(sparkCount * 3);
  const sparkCellIdx = new Uint8Array(sparkCount);
  const sparkSpeed = new Float32Array(sparkCount);
  const sparkOffsets = new Float32Array(sparkCount * 2);

  for (let i = 0; i < sparkCount; i++) {
    const ci = i % cells.length;
    const c = cells[ci];
    sparkCellIdx[i] = ci;
    sparkSpeed[i] = 0.55 + (i % 7) * 0.16;
    const spread = c.data.radius * 0.52;
    sparkOffsets[i * 2] = (Math.random() - 0.5) * spread;
    sparkOffsets[i * 2 + 1] = (Math.random() - 0.5) * spread;

    const t = Math.random();
    sparkPos[i * 3] = c.basePos.x + sparkOffsets[i * 2];
    sparkPos[i * 3 + 1] = THREE.MathUtils.lerp(c.basePos.y, c.undersideY, t);
    sparkPos[i * 3 + 2] = c.basePos.z + sparkOffsets[i * 2 + 1];

    const col = new THREE.Color(COLOR_MAP[c.data.color]);
    sparkCol[i * 3] = col.r;
    sparkCol[i * 3 + 1] = col.g;
    sparkCol[i * 3 + 2] = col.b;
  }

  const sparkGeom = new THREE.BufferGeometry();
  sparkGeom.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeom.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({
    size: 0.095,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });
  group.add(new THREE.Points(sparkGeom, sparkMat));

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

      const bob = Math.sin(elapsed * 1.15 + c.phase) * 0.11;
      c.group.position.y = c.basePos.y + bob;

      // Billboard the particle-formed icon cleanly toward the camera (with gentle organic sway)
      // so books, play buttons, mics, and music notes are ALWAYS readable from any 360° orbit angle!
      c.iconCore.points.quaternion.copy(cameraQuaternion);
      c.iconCore.points.rotateY(Math.sin(elapsed * 0.9 + c.phase) * 0.18);

      // Subtle living micro-particle shimmer around the exact icon shape (tightens when focused!)
      const posAttr = c.iconCore.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const base = c.iconCore.basePositions;
      const jitterAmp = (1 - c.highlightVal * 0.72) * 0.016 * c.data.radius;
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

      c.iconCore.material.opacity = (0.96 - c.dimVal * 0.8) * (0.92 + c.highlightVal * 0.08);
      const s = 1.0 + c.highlightVal * 0.14;
      c.hitMesh.scale.setScalar(c.data.radius * s);
      c.iconCore.points.scale.setScalar(s);

      const baseBeamOpacity = c.data.featured ? 0.34 : 0.14;
      c.beamMat.opacity =
        (baseBeamOpacity + c.highlightVal * 0.58) * (1 - c.dimVal * 0.85);
      c.beamLine.scale.x = 1 + c.highlightVal * 1.4;
      c.beamLine.scale.z = 1 + c.highlightVal * 1.4;
    }

    for (const a of ambientCells) {
      a.mesh.position.y = a.baseY + Math.sin(elapsed * 0.9 + a.phase) * 0.12;
      a.mesh.rotation.y = elapsed * 0.3 + a.phase;
    }

    const posAttr = sparkGeom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const c = cells[sparkCellIdx[i]];
      const boost = 1 + c.highlightVal * 1.6;
      let y = posAttr.getY(i) + sparkSpeed[i] * boost * dt;
      if (y > c.undersideY) {
        y = c.basePos.y + Math.sin(elapsed + i) * 0.12;
      }
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  return { group, cells, update };
}
