import * as THREE from 'three';
import {
  PALETTE,
  type SharedPBRMaterials,
  createGlowMaterial,
} from './materials';

interface CircuitRouteSpec {
  target: [number, number]; // [x, z] building or crane foundation
  color: number;
  /** Preferred z-channel for the horizontal trunk before turning into the building */
  trunkZ: number;
  /** Parallel dual-lane bus for major hero towers */
  dualLane?: boolean;
}

interface TraceSegment {
  a: THREE.Vector2;
  b: THREE.Vector2;
  len: number;
  angle: number;
}

interface AnimatedRoute {
  segments: TraceSegment[];
  totalLen: number;
  color: THREE.Color;
  speed: number;
}

export interface CityCircuitBoardHandle {
  group: THREE.Group;
  update: (elapsed: number, dt: number, energyBoost: number) => void;
}

/**
 * Generates clean PCB-style 90° + 45°-chamfered waypoints from the central
 * reactor hub rim (radius ~1.12 around (0, 0.25)) out to a target building base.
 */
function buildPCBWaypoints(
  hubX: number,
  hubZ: number,
  targetX: number,
  targetZ: number,
  trunkZ: number,
): THREE.Vector2[] {
  const dx = targetX - hubX;
  const dz = targetZ - hubZ;
  const dirAngle = Math.atan2(dz, dx);
  const startR = 1.08;
  const sx = hubX + Math.cos(dirAngle) * startR;
  const sz = hubZ + Math.sin(dirAngle) * startR;

  const pts: THREE.Vector2[] = [new THREE.Vector2(sx, sz)];

  // 1. 45-degree exit from hub rim onto the horizontal trunkZ channel
  const zDiff1 = trunkZ - sz;
  const signX = dx >= 0 ? 1 : -1;
  if (Math.abs(zDiff1) > 0.12) {
    const diagX = sx + signX * Math.min(Math.abs(zDiff1), Math.abs(targetX - sx) * 0.42);
    pts.push(new THREE.Vector2(diagX, trunkZ));
  }

  // 2. Run horizontally along trunkZ, then 45-degree chamfer into targetX / targetZ
  const last = pts[pts.length - 1];
  const zDiff2 = targetZ - last.y;
  const xRem = targetX - last.x;
  const chamfer = Math.min(0.65, Math.abs(zDiff2) * 0.7, Math.abs(xRem) * 0.45);

  if (Math.abs(xRem) > chamfer + 0.15 && Math.abs(zDiff2) > 0.12) {
    const cornerX = targetX - signX * chamfer;
    const cornerZ = trunkZ + Math.sign(zDiff2) * chamfer;
    pts.push(new THREE.Vector2(cornerX, trunkZ));
    pts.push(new THREE.Vector2(targetX, cornerZ));
  }

  pts.push(new THREE.Vector2(targetX, targetZ));
  return pts;
}

/**
 * Builds the cyberpunk Circuit-Board Ground Network on top of the city deck:
 * - Central glowing Reactor Core Aperture directly aligned with the underworld circle
 * - Recessed 3D metallic trenches + glowing optical PCB bus tracks radiating with
 *   authentic 45°/90° bends to every building and crane foundation
 * - Circular PCB via solder pads at bends and building bases
 * - Animated glowing energy/resource packets flowing outward from the underworld core
 *   into every building!
 */
export function createCityCircuitBoard(
  shared: SharedPBRMaterials,
): CityCircuitBoardHandle {
  const group = new THREE.Group();
  const hubX = 0.0;
  const hubZ = 0.25;
  const deckY = 0.014;

  // --- 1. CENTRAL REACTOR CORE APERTURE HUB (Connects directly to underside circle!) ---
  const hubGroup = new THREE.Group();
  hubGroup.position.set(hubX, deckY, hubZ);
  group.add(hubGroup);

  // Heavy machined dark-titanium outer bezel ring
  const outerBezel = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.24, 40),
    shared.darkSteel,
  );
  outerBezel.rotation.x = -Math.PI * 0.5;
  outerBezel.position.y = 0.012;
  hubGroup.add(outerBezel);

  // Raised armored rim collar
  const rimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(1.14, 0.055, 10, 40),
    shared.darkSteel,
  );
  rimTorus.rotation.x = Math.PI * 0.5;
  rimTorus.position.y = 0.03;
  hubGroup.add(rimTorus);

  // Recessed dark optical glass skylight over the underworld reactor shaft
  const coreGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.92, 36),
    shared.tintedGlass,
  );
  coreGlass.rotation.x = -Math.PI * 0.5;
  coreGlass.position.y = 0.008;
  hubGroup.add(coreGlass);

  // Glowing cyan outer energy conduit ring inside the aperture
  const cyanHubRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.032, 10, 36),
    createGlowMaterial(PALETTE.cyan, 1.75),
  );
  cyanHubRing.rotation.x = Math.PI * 0.5;
  cyanHubRing.position.y = 0.025;
  hubGroup.add(cyanHubRing);

  // Glowing Acid Yellow inner rotating turbine core ring
  const innerHubGroup = new THREE.Group();
  innerHubGroup.position.y = 0.022;
  hubGroup.add(innerHubGroup);

  const yellowHubRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.028, 10, 28),
    createGlowMaterial(PALETTE.yellow, 1.65),
  );
  yellowHubRing.rotation.x = Math.PI * 0.5;
  innerHubGroup.add(yellowHubRing);

  // Glowing central core disc
  const coreDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 24),
    createGlowMaterial(PALETTE.cyan, 1.55),
  );
  coreDisc.rotation.x = -Math.PI * 0.5;
  coreDisc.position.y = 0.004;
  innerHubGroup.add(coreDisc);

  // 8 radial titanium skylight spokes & outer PCB bus pin terminals
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.022, 0.055),
      shared.darkSteel,
    );
    spoke.position.set(Math.cos(ang) * 0.62, 0.016, Math.sin(ang) * 0.62);
    spoke.rotation.y = -ang;
    innerHubGroup.add(spoke);

    const pin = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.024, 0.08),
      shared.chromeSteel,
    );
    pin.position.set(Math.cos(ang) * 1.24, 0.016, Math.sin(ang) * 1.24);
    pin.rotation.y = -ang;
    hubGroup.add(pin);
  }

  // --- 2. CIRCUIT-BOARD TRACKS TO EVERY BUILDING, CRANE & FOREGROUND PLAZA ---
  // Routed with prominent multi-lane trunks across the open foreground avenue (z = 2.2..3.2)
  // AND rear service corridors so the glowing PCB motherboard network is unmistakably visible!
  const routes: CircuitRouteSpec[] = [
    // CV District (Left — Hyper Cobalt / Electric Cyan)
    { target: [-7.0, 0.4], color: PALETTE.cyan, trunkZ: 2.55, dualLane: true },
    { target: [-5.4, -1.0], color: PALETTE.cobalt, trunkZ: 2.15, dualLane: true },
    { target: [-3.55, 0.2], color: PALETTE.cyan, trunkZ: 2.35, dualLane: true },
    { target: [-5.15, 1.85], color: PALETTE.cobalt, trunkZ: 3.15, dualLane: true },
    { target: [-5.6, 4.1], color: PALETTE.cyan, trunkZ: 3.35 },

    // Age-22 Active Construction Site & Cranes (Center — Acid Yellow)
    { target: [-1.25, 0.45], color: PALETTE.yellow, trunkZ: 1.95, dualLane: true },
    { target: [1.55, 0.35], color: PALETTE.yellow, trunkZ: 1.95, dualLane: true },
    { target: [0.15, 4.1], color: PALETTE.yellow, trunkZ: 2.95, dualLane: true },
    { target: [-3.25, -1.25], color: PALETTE.yellow, trunkZ: -1.6 },
    { target: [3.45, -1.15], color: PALETTE.yellow, trunkZ: -1.55 },

    // Blog / Dispatch District (Right — Neon Pink / Cyan)
    { target: [4.2, -0.4], color: PALETTE.pink, trunkZ: 2.25, dualLane: true },
    { target: [5.5, 1.55], color: PALETTE.pink, trunkZ: 2.95, dualLane: true },
    { target: [6.9, -0.7], color: PALETTE.cyan, trunkZ: 2.55, dualLane: true },
    { target: [5.45, 4.1], color: PALETTE.pink, trunkZ: 3.35 },

    // Background Skyline Towers (Cobalt / Pink)
    { target: [-1.6, -2.9], color: PALETTE.cobalt, trunkZ: -2.2 },
    { target: [3.1, -2.7], color: PALETTE.pink, trunkZ: -2.1 },
  ];

  // Collect instanced geometry for trenches, glowing traces, and circular via pads
  interface TraceBoxSpec {
    cx: number;
    cz: number;
    len: number;
    angle: number;
    width: number;
    color: number;
  }
  const trenches: TraceBoxSpec[] = [];
  const glowTraces: TraceBoxSpec[] = [];
  const vias: { x: number; z: number; color: number; big?: boolean }[] = [];
  const animatedRoutes: AnimatedRoute[] = [];

  for (let rIdx = 0; rIdx < routes.length; rIdx++) {
    const r = routes[rIdx];
    const pts = buildPCBWaypoints(hubX, hubZ, r.target[0], r.target[1], r.trunkZ);
    const segs: TraceSegment[] = [];
    let totalLen = 0;

    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const len = Math.hypot(dx, dz);
      if (len < 0.04) continue;
      const angle = Math.atan2(dz, dx);
      segs.push({ a, b, len, angle });
      totalLen += len;

      const cx = (a.x + b.x) * 0.5;
      const cz = (a.y + b.y) * 0.5;

      // Primary recessed metallic trench + glowing bus trace
      trenches.push({ cx, cz, len: len + 0.08, angle, width: r.dualLane ? 0.22 : 0.14, color: 0x11131c });
      glowTraces.push({ cx, cz, len: len + 0.03, angle, width: 0.06, color: r.color });

      // Secondary parallel companion trace for major hero routes (authentic PCB bus look!)
      if (r.dualLane) {
        const nx = -Math.sin(angle) * 0.09;
        const nz = Math.cos(angle) * 0.09;
        glowTraces.push({
          cx: cx + nx,
          cz: cz + nz,
          len: len + 0.02,
          angle,
          width: 0.028,
          color: r.color,
        });
      }

      // Circular PCB via node at every bend & endpoint
      vias.push({ x: b.x, z: b.y, color: r.color, big: i === pts.length - 2 });
    }

    if (segs.length > 0) {
      animatedRoutes.push({
        segments: segs,
        totalLen,
        color: new THREE.Color(r.color).multiplyScalar(1.9),
        speed: 1.55 + (rIdx % 4) * 0.28,
      });
    }
  }

  // Build InstancedMesh for dark metallic trenches
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const trenchInst = new THREE.InstancedMesh(unitBox, shared.darkSteel, trenches.length);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < trenches.length; i++) {
    const t = trenches[i];
    dummy.position.set(t.cx, deckY + 0.005, t.cz);
    dummy.rotation.set(0, -t.angle, 0);
    dummy.scale.set(t.len, 0.01, t.width);
    dummy.updateMatrix();
    trenchInst.setMatrixAt(i, dummy.matrix);
  }
  trenchInst.instanceMatrix.needsUpdate = true;
  group.add(trenchInst);

  // Build InstancedMesh for glowing PCB optical traces
  const traceGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const traceInst = new THREE.InstancedMesh(unitBox, traceGlowMat, glowTraces.length);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < glowTraces.length; i++) {
    const t = glowTraces[i];
    dummy.position.set(t.cx, deckY + 0.011, t.cz);
    dummy.rotation.set(0, -t.angle, 0);
    dummy.scale.set(t.len, 0.008, t.width);
    dummy.updateMatrix();
    traceInst.setMatrixAt(i, dummy.matrix);
    // Crisp luminous motherboard traces across the wet deck
    tmpCol.setHex(t.color).multiplyScalar(1.28);
    traceInst.setColorAt(i, tmpCol);
  }
  traceInst.instanceMatrix.needsUpdate = true;
  if (traceInst.instanceColor) traceInst.instanceColor.needsUpdate = true;
  group.add(traceInst);

  // Build InstancedMesh for circular PCB via solder pads & glowing centers
  const viaOuterGeom = new THREE.CylinderGeometry(1, 1, 0.012, 16);
  const viaOuterInst = new THREE.InstancedMesh(viaOuterGeom, shared.chromeSteel, vias.length);
  const viaInnerInst = new THREE.InstancedMesh(viaOuterGeom, traceGlowMat, vias.length);

  for (let i = 0; i < vias.length; i++) {
    const v = vias[i];
    const rOuter = v.big ? 0.16 : 0.085;
    const rInner = v.big ? 0.095 : 0.048;

    dummy.position.set(v.x, deckY + 0.009, v.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(rOuter, 1, rOuter);
    dummy.updateMatrix();
    viaOuterInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(v.x, deckY + 0.013, v.z);
    dummy.scale.set(rInner, 1, rInner);
    dummy.updateMatrix();
    viaInnerInst.setMatrixAt(i, dummy.matrix);
    tmpCol.setHex(v.color).multiplyScalar(1.35);
    viaInnerInst.setColorAt(i, tmpCol);
  }
  viaOuterInst.instanceMatrix.needsUpdate = true;
  viaInnerInst.instanceMatrix.needsUpdate = true;
  if (viaInnerInst.instanceColor) viaInnerInst.instanceColor.needsUpdate = true;
  group.add(viaOuterInst, viaInnerInst);

  // --- 3. FLOWING ENERGY / RESOURCE PACKETS TRAVELING FROM HUB -> EVERY BUILDING ---
  const packetsPerRoute = 3;
  const totalPackets = animatedRoutes.length * packetsPerRoute;
  const packetGeom = new THREE.BoxGeometry(0.32, 0.024, 0.075);
  const packetMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const packetInst = new THREE.InstancedMesh(packetGeom, packetMat, totalPackets);

  interface PacketState {
    routeIdx: number;
    dist: number;
  }
  const packets: PacketState[] = [];
  for (let r = 0; r < animatedRoutes.length; r++) {
    const route = animatedRoutes[r];
    for (let k = 0; k < packetsPerRoute; k++) {
      const idx = r * packetsPerRoute + k;
      packets.push({
        routeIdx: r,
        dist: (k / packetsPerRoute) * route.totalLen,
      });
      packetInst.setColorAt(idx, route.color);
    }
  }
  if (packetInst.instanceColor) packetInst.instanceColor.needsUpdate = true;
  group.add(packetInst);

  function update(elapsed: number, dt: number, energyBoost: number) {
    // Rotate inner turbine hub gently & pulse energy ring
    innerHubGroup.rotation.y = elapsed * (0.45 + energyBoost * 0.9);
    const pulse = 1.0 + Math.sin(elapsed * 3.0) * 0.04;
    cyanHubRing.scale.set(pulse, pulse, 1);

    const speedMult = 1.0 + energyBoost * 1.15;

    for (let i = 0; i < packets.length; i++) {
      const p = packets[i];
      const route = animatedRoutes[p.routeIdx];
      p.dist = (p.dist + route.speed * speedMult * dt) % route.totalLen;

      // Locate current segment along the 45°/90° PCB path
      let rem = p.dist;
      let seg = route.segments[0];
      for (let s = 0; s < route.segments.length; s++) {
        if (rem <= route.segments[s].len || s === route.segments.length - 1) {
          seg = route.segments[s];
          break;
        }
        rem -= route.segments[s].len;
      }

      const frac = Math.min(1, Math.max(0, rem / Math.max(0.001, seg.len)));
      const px = seg.a.x + (seg.b.x - seg.a.x) * frac;
      const pz = seg.a.y + (seg.b.y - seg.a.y) * frac;

      dummy.position.set(px, deckY + 0.022, pz);
      dummy.rotation.set(0, -seg.angle, 0);
      const scaleBoost = 1.0 + energyBoost * 0.35;
      dummy.scale.set(scaleBoost, 1, scaleBoost);
      dummy.updateMatrix();
      packetInst.setMatrixAt(i, dummy.matrix);
    }
    packetInst.instanceMatrix.needsUpdate = true;
  }

  return { group, update };
}
