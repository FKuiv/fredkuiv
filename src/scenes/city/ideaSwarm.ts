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
 * Custom GLSL Translucent Biological-Nanotech Cell Membrane Shader.
 * Renders a soft glowing Fresnel shell with subtle organic breathing and
 * controlled HDR rim luminance for selective bloom.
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
        float breath = 1.0 + sin(uTime * 1.6 + uPhase + position.y * 2.5) * 0.025;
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
        float fresnel = pow(1.0 - ndv, 2.0);
        float coreGlow = pow(ndv, 3.0) * 0.35;

        float boost = 1.0 + uHighlight * 0.65;
        float alpha = (0.14 + fresnel * 0.72 + coreGlow) * mix(1.0, 0.16, uDim);

        // HDR rim pushes gently above bloom threshold (1.05) for a clean biological halo
        vec3 hdr = uColor * (0.78 + fresnel * 0.62) * boost;
        gl_FragColor = vec4(hdr, alpha);
      }
    `,
  });
}

/**
 * Builds the iconic curved glowing Voronoi / hexagonal cellular underside
 * hanging beneath the city platform (Cobalt left -> Warm Cream right),
 * using real 3D instanced glowing struts (zero thin 1px aliasing).
 */
function createVoronoiUnderside(slabW: number, slabD: number): THREE.Group {
  const group = new THREE.Group();

  // Generate an organic jittered hex-lattice grid across the slab footprint
  const cols = 13;
  const rows = 7;
  const halfW = slabW * 0.49;
  const halfD = slabD * 0.48;

  // Deterministic pseudo-random for crisp repeatable organic Voronoi cells
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Compute funnel bowl Y displacement: flush at slab rim (-0.35), dipping to -1.95 at center
  const getBowlY = (x: number, z: number) => {
    const nx = x / halfW;
    const nz = z / halfD;
    const r2 = Math.min(1, nx * nx * 0.85 + nz * nz * 0.95);
    const bowl = Math.pow(1 - r2, 1.35);
    return -0.35 - bowl * 1.62;
  };

  // Build jittered Voronoi-like polygon centers & connect each vertex to form a clean cellular web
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

  // Shared quantized vertex map so neighboring organic hexes snap cleanly together
  const vMap = new Map<string, THREE.Vector3>();
  const getVertex = (rawX: number, rawZ: number): THREE.Vector3 => {
    const qx = Math.round(rawX * 3.2) / 3.2;
    const qz = Math.round(rawZ * 3.2) / 3.2;
    const key = `${qx.toFixed(2)},${qz.toFixed(2)}`;
    const existing = vMap.get(key);
    if (existing) return existing;

    const cx = THREE.MathUtils.clamp(qx, -halfW, halfW);
    const cz = THREE.MathUtils.clamp(qz, -halfD, halfD);
    // Keep outer rim snapped cleanly; jitter interior vertices for authentic Voronoi feel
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

  // Render all Voronoi struts as a single InstancedMesh with left-to-right Cobalt -> Cream gradient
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
  coreObj: THREE.Object3D;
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
  ) => void;
}

export function buildIdeaSwarm(slabW: number, slabD: number): IdeaSwarmHandle {
  const group = new THREE.Group();

  // 1. Curved glowing Voronoi cellular underside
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

  // 2. Interactive Biological-Nanotech Idea Cells
  const cells: IdeaCellHandle[] = [];
  const sphereGeom = new THREE.SphereGeometry(1, 28, 22);
  const coreSphereGeom = new THREE.SphereGeometry(0.42, 18, 14);
  const coreCubeGeom = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  const coreHexGeom = new THREE.IcosahedronGeometry(0.46, 0);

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

    // Inner luminous core (nucleus sphere, tumbling wireframe cube, or hex crystal)
    let coreObj: THREE.Object3D;
    if (item.coreType === 'cube') {
      const coreGroup = new THREE.Group();
      const innerMesh = new THREE.Mesh(
        coreCubeGeom,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.48,
        }),
      );
      innerMesh.scale.setScalar(item.radius);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(coreCubeGeom),
        createGlowLineMaterial(colorHex, 1.35, 0.95),
      );
      edges.scale.setScalar(item.radius);
      coreGroup.add(innerMesh, edges);
      coreObj = coreGroup;
    } else if (item.coreType === 'hex') {
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(coreHexGeom),
        createGlowLineMaterial(colorHex, 1.35, 0.92),
      );
      edges.scale.setScalar(item.radius * 1.25);
      coreObj = edges;
    } else {
      const nucleus = new THREE.Mesh(
        coreSphereGeom,
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex).multiplyScalar(1.22),
          toneMapped: false,
        }),
      );
      nucleus.scale.setScalar(item.radius);
      coreObj = nucleus;
    }
    cellGroup.add(coreObj);

    // Vertical luminous energy stream rising from cell crown into the Voronoi underside
    const undersideY = getBowlY(basePos.x, basePos.z);
    const streamH = Math.max(0.6, undersideY - basePos.y);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(1.25),
      transparent: true,
      opacity: item.featured ? 0.36 : 0.14,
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
      coreObj,
      beamLine,
      beamMat,
      basePos,
      phase: i * 1.15,
      highlightVal: 0,
      dimVal: 0,
      undersideY,
    });
  }

  // 3. Ambient Floating Micro-Cells & Geometric Hex Rings for biological depth
  const ambientCells: { mesh: THREE.Object3D; baseY: number; phase: number }[] = [];
  const ambientColors = [PALETTE.cobalt, PALETTE.pink, PALETTE.yellow, PALETTE.paper];
  for (let i = 0; i < 20; i++) {
    const col = ambientColors[i % ambientColors.length];
    const isWire = i % 3 === 0;
    const rad = 0.14 + (i % 4) * 0.06;
    const obj: THREE.Object3D = isWire
      ? new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(rad * 1.4, 0)),
          createGlowLineMaterial(col, 1.15, 0.5),
        )
      : new THREE.Mesh(sphereGeom, createCellMembraneMaterial(col));
    if (!isWire) obj.scale.setScalar(rad);

    const ax = ((i * 3.7) % 15.6) - 7.8;
    const ay = -2.75 - ((i * 1.37) % 2.6);
    const az = ((i * 2.9) % 7.2) - 3.6;
    obj.position.set(ax, ay, az);
    group.add(obj);
    ambientCells.push({ mesh: obj, baseY: ay, phase: i * 0.9 });
  }

  // 4. Rising Luminous Sparkle Particles streaming upward from cells into the Voronoi canopy
  const sparkCount = 320;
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
    const spread = c.data.radius * 0.55;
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
    size: 0.1,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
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

      // Gentle biological floating bob
      const bob = Math.sin(elapsed * 1.15 + c.phase) * 0.11;
      c.group.position.y = c.basePos.y + bob;

      // Slowly tumble inner geometric cores
      c.coreObj.rotation.x = elapsed * 0.45 + c.phase;
      c.coreObj.rotation.y = elapsed * 0.6 + c.phase;

      // Scale up subtly when focused
      const s = 1.0 + c.highlightVal * 0.14;
      c.hitMesh.scale.setScalar(c.data.radius * s);

      // Intensify rising beam when selected/hovered, dim when filtered out
      const baseBeamOpacity = c.data.featured ? 0.34 : 0.14;
      c.beamMat.opacity =
        (baseBeamOpacity + c.highlightVal * 0.58) * (1 - c.dimVal * 0.85);
      c.beamLine.scale.x = 1 + c.highlightVal * 1.4;
      c.beamLine.scale.z = 1 + c.highlightVal * 1.4;
    }

    // Gentle drift for ambient micro-cells
    for (const a of ambientCells) {
      a.mesh.position.y = a.baseY + Math.sin(elapsed * 0.9 + a.phase) * 0.12;
      a.mesh.rotation.y = elapsed * 0.3 + a.phase;
    }

    // Animate rising sparkle particles upward into Voronoi canopy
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
