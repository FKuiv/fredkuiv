import * as THREE from 'three';

/**
 * Deterministic PRNG for consistent, high-detail procedural PBR textures
 * across every load with zero external asset latency.
 */
function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
  metalnessMap?: THREE.CanvasTexture;
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-resolution cyberpunk architectural facade PBR texture set:
 * - Albedo: Dark brutalist concrete / titanium cladding with panel seams, grime & mullions
 * - Roughness: Smooth reflective glass panes (0.08) vs rough concrete/metal spandrels (0.78)
 * - Bump: Deeply recessed window bays, panel joints & concrete ribs
 * - Emissive: Realistic interior lit rooms (Warm Paper, Sodium Amber, Cobalt, Pink accents)
 */
export function createFacadeTextureSet(
  variant: 'brutalist' | 'curtainwall' | 'industrial',
  seed = 101,
): PBRTextureSet {
  const size = 512;
  const rand = createRng(seed);

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const emissiveCanvas = document.createElement('canvas');
  const metalCanvas = document.createElement('canvas');

  for (const c of [albedoCanvas, roughCanvas, bumpCanvas, emissiveCanvas, metalCanvas]) {
    c.width = size;
    c.height = size;
  }

  const aCtx = albedoCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const eCtx = emissiveCanvas.getContext('2d')!;
  const mCtx = metalCanvas.getContext('2d')!;

  // Base structural material fill
  if (variant === 'brutalist') {
    aCtx.fillStyle = '#24232c';
    rCtx.fillStyle = '#d0d0d0'; // Rough concrete ~0.82
    mCtx.fillStyle = '#222222'; // Low metalness
  } else if (variant === 'curtainwall') {
    aCtx.fillStyle = '#181c2b';
    rCtx.fillStyle = '#555555'; // Sleek anodized titanium/glass
    mCtx.fillStyle = '#b8b8b8'; // High metalness
  } else {
    aCtx.fillStyle = '#201f26';
    rCtx.fillStyle = '#a8a8a8';
    mCtx.fillStyle = '#787878';
  }
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#c8c8c8'; // Raised exterior wall plane
  bCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Subtle concrete/metal surface micro-grain & vertical rain-weathering streaks
  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const h = 4 + rand() * 24;
    const v = rand() > 0.5 ? 255 : 0;
    aCtx.fillStyle = `rgba(${v},${v},${v},${0.025 + rand() * 0.035})`;
    aCtx.fillRect(x, y, w, h);

    const rv = Math.floor(140 + rand() * 90);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.08)`;
    rCtx.fillRect(x, y, w, h);
  }

  // Horizontal concrete/steel spandrel bands & panel seams
  // 2 realistic architectural floor bays per story block so close-up rooftop views look crisp & scaled!
  const rows = variant === 'curtainwall' ? 3 : 2;
  const cols = variant === 'curtainwall' ? 8 : 6;
  const rowH = size / rows;
  const colW = size / cols;

  // Palette-faithful interior room light colors
  const roomColors = [
    '#FFF8E9', // Warm Paper
    '#FFE8B5', // Warm Sodium
    '#FFD875', // Acid Warm Yellow
    '#4A78FF', // Hyper Cobalt Glow
    '#66D9FF', // Cyberpunk Cyan
    '#FF5BA3', // Neon Pink Accent
  ];

  for (let r = 0; r < rows; r++) {
    const ry = r * rowH;

    // Floor slab spandrel ledge
    const spandrelH = variant === 'curtainwall' ? rowH * 0.24 : rowH * 0.32;
    aCtx.fillStyle = variant === 'curtainwall' ? '#121626' : '#2d2b36';
    aCtx.fillRect(0, ry, size, spandrelH);

    // Bright recessed top edge catchlight on spandrel
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(0, ry, size, 4);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, ry + spandrelH - 3, size, 3);

    // Dark weather drip line under spandrel
    const dripGrad = aCtx.createLinearGradient(0, ry + spandrelH, 0, ry + spandrelH + 10);
    dripGrad.addColorStop(0, 'rgba(8, 8, 12, 0.55)');
    dripGrad.addColorStop(1, 'rgba(8, 8, 12, 0)');
    aCtx.fillStyle = dripGrad;
    aCtx.fillRect(0, ry + spandrelH, size, 10);

    // Window bay area
    const winY = ry + spandrelH + 3;
    const winH = rowH - spandrelH - 6;

    // Occasional floor-wide lit office strip
    const floorLitBias = rand() < 0.35 ? 0.58 : 0.22;

    for (let c = 0; c < cols; c++) {
      const cx = c * colW;
      const padX = variant === 'curtainwall' ? 3 : 6;
      const wx = cx + padX;
      const ww = colW - padX * 2;

      // Recessed dark tinted glass pane
      aCtx.fillStyle = variant === 'curtainwall' ? '#0e172e' : '#10121b';
      aCtx.fillRect(wx, winY, ww, winH);

      // Glass is very smooth (low roughness) & reflective
      rCtx.fillStyle = '#181818';
      rCtx.fillRect(wx, winY, ww, winH);
      mCtx.fillStyle = '#d8d8d8';
      mCtx.fillRect(wx, winY, ww, winH);

      // Deep recess in bump map
      bCtx.fillStyle = '#282828';
      bCtx.fillRect(wx, winY, ww, winH);

      // Subtle interior depth / blinds
      const isLit = rand() < floorLitBias;
      if (isLit) {
        const colorPick = rand();
        let col = roomColors[0];
        if (colorPick < 0.42) col = roomColors[0]; // Warm Paper
        else if (colorPick < 0.68) col = roomColors[1]; // Sodium Warm
        else if (colorPick < 0.80) col = roomColors[2]; // Yellow
        else if (colorPick < 0.91) col = roomColors[3]; // Cobalt
        else if (colorPick < 0.96) col = roomColors[4]; // Cyan
        else col = roomColors[5]; // Neon Pink

        const brightness = 0.45 + rand() * 0.55;
        eCtx.save();
        eCtx.globalAlpha = brightness;

        // Interior room vertical gradient (ceiling light brighter at top)
        const roomGrad = eCtx.createLinearGradient(0, winY, 0, winY + winH);
        roomGrad.addColorStop(0, col);
        roomGrad.addColorStop(0.65, col);
        roomGrad.addColorStop(1, '#1a1620');
        eCtx.fillStyle = roomGrad;
        eCtx.fillRect(wx + 2, winY + 2, ww - 4, winH - 4);

        // Realistic interior blinds or silhouette furniture clutter
        if (rand() < 0.45) {
          eCtx.fillStyle = 'rgba(10, 10, 16, 0.55)';
          const blindH = winH * (0.2 + rand() * 0.35);
          eCtx.fillRect(wx + 2, winY + 2, ww - 4, blindH);
        }
        if (rand() < 0.35) {
          eCtx.fillStyle = 'rgba(12, 11, 18, 0.65)';
          eCtx.fillRect(wx + ww * 0.25, winY + winH * 0.55, ww * 0.5, winH * 0.45);
        }
        eCtx.restore();

        // Also tint albedo slightly for unbloomed readability
        aCtx.save();
        aCtx.globalAlpha = 0.35;
        aCtx.fillStyle = col;
        aCtx.fillRect(wx + 2, winY + 2, ww - 4, winH - 4);
        aCtx.restore();
      }

      // Fine vertical window mullion
      aCtx.fillStyle = '#0c0c12';
      aCtx.fillRect(wx + ww * 0.5 - 1, winY, 2, winH);
      bCtx.fillStyle = '#8a8a8a';
      bCtx.fillRect(wx + ww * 0.5 - 1, winY, 2, winH);
    }
  }

  // Subtle vertical structural ribs on industrial/brutalist
  if (variant !== 'curtainwall') {
    for (let c = 0; c <= cols; c += 2) {
      const x = c * colW;
      aCtx.fillStyle = 'rgba(12, 12, 18, 0.45)';
      aCtx.fillRect(x - 2, 0, 4, size);
      bCtx.fillStyle = '#efefef';
      bCtx.fillRect(x - 3, 0, 6, size);
    }
  }

  return {
    map: finalizeTex(albedoCanvas, true),
    roughnessMap: finalizeTex(roughCanvas, false),
    bumpMap: finalizeTex(bumpCanvas, false),
    emissiveMap: finalizeTex(emissiveCanvas, true),
    metalnessMap: finalizeTex(metalCanvas, false),
  };
}

/**
 * Generates a Blade Runner wet-asphalt & rain-slicked concrete plaza PBR texture set.
 * Puddles have ultra-low roughness (0.05) so neon lights & buildings reflect crisply!
 */
export function createWetDeckTextureSet(): PBRTextureSet {
  const size = 512;
  const rand = createRng(404);

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  for (const c of [albedoCanvas, roughCanvas, bumpCanvas]) {
    c.width = size;
    c.height = size;
  }

  const aCtx = albedoCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Dark wet charcoal concrete base
  aCtx.fillStyle = '#18181f';
  aCtx.fillRect(0, 0, size, size);

  // Damp surface base roughness (~0.58)
  rCtx.fillStyle = '#949494';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Concrete aggregate speckle
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2.2;
    const g = Math.floor(18 + rand() * 28);
    aCtx.fillStyle = `rgb(${g},${g},${g + 4})`;
    aCtx.fillRect(x, y, sz, sz);

    const bg = Math.floor(105 + rand() * 48);
    bCtx.fillStyle = `rgb(${bg},${bg},${bg})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  // Architectural plaza slab expansion joints + subtle etched cyberpunk PCB micro-traces
  const tiles = 4;
  const step = size / tiles;
  aCtx.strokeStyle = 'rgba(6, 6, 10, 0.78)';
  aCtx.lineWidth = 3;
  bCtx.strokeStyle = '#202020';
  bCtx.lineWidth = 4;
  rCtx.strokeStyle = '#d8d8d8';
  rCtx.lineWidth = 3;

  for (let i = 0; i <= tiles; i++) {
    const p = i * step;
    for (const ctx of [aCtx, bCtx, rCtx]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }

  // Etched circuit-board micro-traces & solder via rings inlaid into each concrete slab
  for (let i = 0; i < 22; i++) {
    const sx = Math.floor(rand() * 16) * (size / 16);
    const sy = Math.floor(rand() * 16) * (size / 16);
    const len1 = (2 + Math.floor(rand() * 4)) * (size / 16);
    const diag = (1 + Math.floor(rand() * 2)) * (size / 16) * (rand() > 0.5 ? 1 : -1);
    const len2 = (1 + Math.floor(rand() * 3)) * (size / 16);

    const drawTrace = (ctx: CanvasRenderingContext2D, stroke: string, width: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len1, sy);
      ctx.lineTo(sx + len1 + Math.abs(diag), sy + diag);
      ctx.lineTo(sx + len1 + Math.abs(diag) + len2, sy + diag);
      ctx.stroke();

      // Circular PCB via pads at endpoints
      ctx.fillStyle = stroke;
      ctx.beginPath();
      ctx.arc(sx, sy, width * 1.4, 0, Math.PI * 2);
      ctx.arc(sx + len1 + Math.abs(diag) + len2, sy + diag, width * 1.4, 0, Math.PI * 2);
      ctx.fill();
    };

    // Metallic copper-slate etched channel in albedo, smooth reflective metal in roughness, recessed in bump
    drawTrace(aCtx, 'rgba(62, 82, 128, 0.38)', 2.5);
    drawTrace(rCtx, '#2a2a2a', 3);
    drawTrace(bCtx, '#424242', 3);
  }

  // Organic multi-layered rain-slicked streaks & irregular wet asphalt reflections
  // (replaces circular spots with realistic anisotropic wet road sheen)
  for (let i = 0; i < 48; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 28 + rand() * 95;
    const ry = 10 + rand() * 34;
    const rot = (rand() - 0.5) * 0.45;

    rCtx.save();
    rCtx.translate(px, py);
    rCtx.rotate(rot);
    rCtx.scale(1, ry / rx);
    const grad = rCtx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, 'rgba(14, 14, 14, 0.55)');
    grad.addColorStop(0.6, 'rgba(42, 42, 42, 0.3)');
    grad.addColorStop(1, 'rgba(148, 148, 148, 0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.arc(0, 0, rx, 0, Math.PI * 2);
    rCtx.fill();
    rCtx.restore();

    aCtx.save();
    aCtx.translate(px, py);
    aCtx.rotate(rot);
    aCtx.scale(1, ry / rx);
    const aGrad = aCtx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    aGrad.addColorStop(0, 'rgba(8, 10, 18, 0.18)');
    aGrad.addColorStop(1, 'rgba(8, 10, 18, 0)');
    aCtx.fillStyle = aGrad;
    aCtx.beginPath();
    aCtx.arc(0, 0, rx, 0, Math.PI * 2);
    aCtx.fill();
    aCtx.restore();
  }

  return {
    map: finalizeTex(albedoCanvas, true, 4, 2.5),
    roughnessMap: finalizeTex(roughCanvas, false, 4, 2.5),
    bumpMap: finalizeTex(bumpCanvas, false, 4, 2.5),
  };
}

/**
 * Generates weathered industrial painted steel (Acid Yellow or Dark Gunmetal)
 * with rivets, brushed metallic scratches, and subtle grime.
 */
export function createIndustrialSteelTextureSet(
  baseColor: string,
  seed = 77,
): PBRTextureSet {
  const size = 256;
  const rand = createRng(seed);

  const albedoCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  for (const c of [albedoCanvas, roughCanvas, bumpCanvas]) {
    c.width = size;
    c.height = size;
  }

  const aCtx = albedoCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  aCtx.fillStyle = baseColor;
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#686868'; // Satin painted industrial metal (~0.4)
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Brushed metallic grain & weather scratches
  for (let i = 0; i < 600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 36;
    const dark = rand() > 0.4;
    aCtx.fillStyle = dark ? 'rgba(15, 14, 18, 0.12)' : 'rgba(255, 252, 240, 0.1)';
    aCtx.fillRect(x, y, len, 1.5);
    rCtx.fillStyle = dark ? 'rgba(190, 190, 190, 0.18)' : 'rgba(40, 40, 40, 0.18)';
    rCtx.fillRect(x, y, len, 1.5);
  }

  // Panel bolt seams & rivets
  aCtx.strokeStyle = 'rgba(15, 14, 18, 0.4)';
  aCtx.lineWidth = 2;
  aCtx.strokeRect(4, 4, size - 8, size - 8);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 3;
  bCtx.strokeRect(4, 4, size - 8, size - 8);

  for (let i = 20; i < size - 12; i += 28) {
    for (const edge of [12, size - 12]) {
      bCtx.fillStyle = '#dcdcdc';
      bCtx.beginPath();
      bCtx.arc(i, edge, 2.5, 0, Math.PI * 2);
      bCtx.fill();
      aCtx.fillStyle = 'rgba(20, 18, 22, 0.45)';
      aCtx.beginPath();
      aCtx.arc(i, edge, 2.2, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  return {
    map: finalizeTex(albedoCanvas, true),
    roughnessMap: finalizeTex(roughCanvas, false),
    bumpMap: finalizeTex(bumpCanvas, false),
  };
}

/**
 * Generates an industrial black-and-Acid-Yellow hazard stripe texture
 * for construction barricades, crane counterweights, and hoist blocks.
 */
export function createHazardStripeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFE347';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#17161b';
  const stripeW = 32;
  for (let i = -size; i < size * 2; i += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + stripeW, 0);
    ctx.lineTo(i + stripeW - size, size);
    ctx.lineTo(i - size, size);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle grime weathering
  ctx.fillStyle = 'rgba(18, 16, 20, 0.16)';
  ctx.fillRect(0, 0, size, size);

  return finalizeTex(canvas, true, 2, 1);
}

/**
 * Generates a high-DPI Blade Runner / Cyberpunk vertical neon hologram billboard texture.
 */
export function createCyberBillboardTexture(opts: {
  title: string;
  subtitle: string;
  code: string;
  primary: string;
  secondary: string;
  vertical?: boolean;
}): THREE.CanvasTexture {
  const { title, subtitle, code, primary, secondary, vertical = true } = opts;
  const canvas = document.createElement('canvas');
  canvas.width = vertical ? 256 : 512;
  canvas.height = vertical ? 512 : 192;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Deep translucent-feeling dark glass LED backing
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#0a0d1a');
  bgGrad.addColorStop(0.5, '#11162a');
  bgGrad.addColorStop(1, '#090b14');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle glowing color wash
  const glowGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, Math.max(w, h) * 0.6);
  glowGrad.addColorStop(0, primary + '44');
  glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, w, h);

  // Outer neon border frame
  ctx.strokeStyle = primary;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Corner tech brackets
  ctx.fillStyle = secondary;
  ctx.fillRect(8, 8, 36, 10);
  ctx.fillRect(w - 44, h - 18, 36, 10);

  if (vertical) {
    // Top badge
    ctx.fillStyle = primary;
    ctx.fillRect(22, 26, w - 44, 42);
    ctx.fillStyle = '#0c0b12';
    ctx.font = '700 24px "Sofia Sans Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, w * 0.5, 48);

    // Large bold title
    ctx.fillStyle = '#FFF8E9';
    ctx.font = '700 54px "Medula One", "Sofia Sans Condensed", sans-serif';
    const lines = title.split('\n');
    lines.forEach((line, idx) => {
      ctx.fillText(line, w * 0.5, 150 + idx * 62);
    });

    // Geometric cyberpunk graphic bars
    ctx.fillStyle = secondary;
    for (let i = 0; i < 5; i++) {
      const bw = 40 + ((i * 37) % 120);
      ctx.fillRect((w - bw) * 0.5, 315 + i * 16, bw, 7);
    }

    // Bottom subtitle
    ctx.fillStyle = primary;
    ctx.font = '700 22px "Sofia Sans Condensed", sans-serif';
    ctx.fillText(subtitle, w * 0.5, h - 48);
  } else {
    ctx.fillStyle = primary;
    ctx.fillRect(18, 18, 16, h - 36);
    ctx.fillStyle = '#FFF8E9';
    ctx.font = '700 52px "Sofia Sans Condensed", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 52, h * 0.42);
    ctx.fillStyle = secondary;
    ctx.font = '700 26px "Sofia Sans Condensed", sans-serif';
    ctx.fillText(`${code} // ${subtitle}`, 52, h * 0.74);
  }

  // Fine CRT / LED scanline overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a procedural Blade Runner / Cyberpunk HDRI Environment Map using PMREMGenerator.
 * Gives every glass window, wet asphalt puddle, metallic steel crane, and nanotech orb
 * authentic reflections of neon cobalt, magenta, acid yellow, and warm horizon smog.
 */
export function createCyberpunkEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0a12);

  // Horizon smog band (Blade Runner 2049 warm amber-crimson-violet low horizon)
  const horizonRing = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 18, 5.5, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x6e2b45).multiplyScalar(1.4),
      side: THREE.BackSide,
    }),
  );
  horizonRing.position.y = -0.5;
  envScene.add(horizonRing);

  // Soft overhead cool-blue sky dome glow
  const zenithLight = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x3a5fd9).multiplyScalar(1.3),
      side: THREE.DoubleSide,
    }),
  );
  zenithLight.position.set(-4, 14, 4);
  zenithLight.rotation.x = Math.PI * 0.5;
  envScene.add(zenithLight);

  // Softbox studio/neon reflection panels around the perimeter
  const panels: { pos: [number, number, number]; rotY: number; size: [number, number]; col: number; intensity: number }[] = [
    { pos: [-14, 6, 10], rotY: 0.7, size: [10, 6], col: 0xfff0d4, intensity: 3.2 }, // Warm Paper key reflection
    { pos: [14, 4, 8], rotY: -0.9, size: [9, 7], col: 0x2146e8, intensity: 3.8 }, // Electric Cobalt reflection
    { pos: [12, 7, -10], rotY: -2.2, size: [8, 8], col: 0xff4f9a, intensity: 3.4 }, // Neon Pink reflection
    { pos: [-10, 3, -12], rotY: 2.4, size: [10, 4], col: 0xffe347, intensity: 2.8 }, // Acid Yellow crane reflection
    { pos: [0, -10, 0], rotY: 0, size: [18, 18], col: 0x1c38b8, intensity: 2.2 }, // Underworld reactor bounce
  ];

  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.col).multiplyScalar(p.intensity),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...p.pos);
    if (p.pos[1] < -5) {
      m.rotation.x = -Math.PI * 0.5;
    } else {
      m.rotation.y = p.rotY;
    }
    envScene.add(m);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return renderTarget.texture;
}

/**
 * Generates a procedural Blade Runner 2049 Las Vegas Orange/Ochre/Brownish Dust-Storm
 * HDRI Environment Map for Light Mode.
 * Bathes glass curtain walls, wet/dusty concrete, steel cranes, and glass underworld orbs
 * in luminous desert amber, burnt sienna, and sunlit sand reflections!
 */
export function createBladeRunnerDayEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xc46326);

  // Luminous golden-amber sunlit dust horizon band
  const horizonRing = new THREE.Mesh(
    new THREE.CylinderGeometry(18, 18, 7.5, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xf2a452).multiplyScalar(1.35),
      side: THREE.BackSide,
    }),
  );
  horizonRing.position.y = 0.2;
  envScene.add(horizonRing);

  // Bright dusty-apricot overhead sun-diffused zenith
  const zenithLight = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffd99c).multiplyScalar(1.45),
      side: THREE.DoubleSide,
    }),
  );
  zenithLight.position.set(-4, 14, 4);
  zenithLight.rotation.x = Math.PI * 0.5;
  envScene.add(zenithLight);

  // Soft sunlit & terracotta environmental bounce panels
  const panels: { pos: [number, number, number]; rotY: number; size: [number, number]; col: number; intensity: number }[] = [
    { pos: [-14, 7, 10], rotY: 0.7, size: [12, 7], col: 0xffe6b8, intensity: 3.4 }, // Desert sun key
    { pos: [14, 5, 8], rotY: -0.9, size: [10, 7], col: 0xe8833a, intensity: 2.6 }, // Burnt orange bounce
    { pos: [12, 6, -10], rotY: -2.2, size: [9, 8], col: 0xff75a8, intensity: 1.6 }, // Subtle magenta hologram bounce
    { pos: [-10, 4, -12], rotY: 2.4, size: [10, 5], col: 0xffe347, intensity: 2.0 }, // Acid yellow highlight
    { pos: [0, -10, 0], rotY: 0, size: [18, 18], col: 0x5c2b16, intensity: 1.6 }, // Warm brown-ochre underworld bounce
  ];

  for (const p of panels) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(p.col).multiplyScalar(p.intensity),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...p.pos);
    if (p.pos[1] < -5) {
      m.rotation.x = -Math.PI * 0.5;
    } else {
      m.rotation.y = p.rotY;
    }
    envScene.add(m);
  }

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return renderTarget.texture;
}
