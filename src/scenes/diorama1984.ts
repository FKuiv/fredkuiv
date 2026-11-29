import * as THREE from 'three';

export type DioramaPlateId = 'hero' | 'telescreen' | 'diary';

/**
 * Generates a smooth, per-object depth map (0 = far background, 1 = close foreground)
 * aligned to the exact geometry of each HD concept art plate so the WebGL parallax shader
 * produces authentic 3D depth separation when moving the mouse, dragging, or zooming.
 */
function paintDepthMap(plate: DioramaPlateId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d')!;

  // Smooth blur for organic depth transitions (prevents hard UV tearing!)
  ctx.filter = 'blur(10px)';

  if (plate === 'hero') {
    // Base mid-far walls
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, 512, 288);

    // Distant exterior behind window (very far!)
    ctx.fillStyle = '#181818';
    ctx.fillRect(380, 14, 120, 212);

    // Recessed alcove & filing cabinet (deep mid-back)
    ctx.fillStyle = '#424242';
    ctx.fillRect(202, 38, 72, 198);

    // Corner wall + Eye poster (mid)
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(290, 50, 92, 175);

    // Overhead hanging lamp (mid-near)
    ctx.fillStyle = '#9c9c9c';
    ctx.beginPath();
    ctx.arc(325, 48, 34, 0, Math.PI * 2);
    ctx.fill();

    // Writing desk + open diary + paperweight (near!)
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(198, 206, 190, 82);

    // Chunky riveted Telescreen on left wall (closest foreground!)
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(8, 24, 192, 215);

    // Cast-iron radiator bottom-right (foreground!)
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(452, 224, 60, 64);
  } else if (plate === 'telescreen') {
    // Stark black & cream wall background (far)
    ctx.fillStyle = '#242424';
    ctx.fillRect(0, 0, 512, 288);

    // Chunky riveted cobalt TV frame (close foreground)
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(84, 10, 348, 260);

    // Recessed CRT glass & portrait inside (slightly recessed behind bezel)
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(162, 36, 204, 206);

    // Protruding pink REC button on right
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(403, 84, 24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Diary close-up desk surface (mid)
    ctx.fillStyle = '#5c5c5c';
    ctx.fillRect(0, 0, 512, 288);

    // Open diary (near)
    ctx.fillStyle = '#c8c8c8';
    ctx.fillRect(46, 98, 280, 176);

    // Glass coral paperweight (popping up closest!)
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.arc(305, 68, 44, 0, Math.PI * 2);
    ctx.fill();

    // Vintage tin & fountain pen (near)
    ctx.fillStyle = '#dcdcdc';
    ctx.fillRect(334, 86, 86, 62);
    ctx.fillRect(272, 110, 84, 68);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Custom WebGL 2.5D Depth-Mapped HD Concept Art Shader:
 * - Renders the exact HD concept art plates with zero chunky primitives
 * - Smoothly cross-fades between current & next plate during vantage transitions
 * - Genuine 3D parallax driven by per-object depth maps + smooth camera zoom & pan
 * - Live real-time animations composited cleanly into the artwork:
 *   1. Animated diagonal comic rain streaks inside the 6-pane window (hero plate)
 *   2. Floating yellow dust motes inside the lamp cone (hero plate)
 *   3. Subtle CRT scanlines + blinking pink REC glow + cursor-tracking eye glints
 */
export const Diorama25DShader = {
  uniforms: {
    uTexA: { value: null as THREE.Texture | null },
    uDepthA: { value: null as THREE.Texture | null },
    uTexB: { value: null as THREE.Texture | null },
    uDepthB: { value: null as THREE.Texture | null },
    uMix: { value: 0.0 },
    uPlateA: { value: 0 }, // 0=hero, 1=telescreen, 2=diary
    uPlateB: { value: 0 },
    uParallax: { value: new THREE.Vector2(0, 0) },
    uCamCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uCamZoom: { value: 1.0 },
    uViewportAspect: { value: 16 / 9 },
    uImageAspect: { value: 1376 / 768 },
    uTime: { value: 0.0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uChromatic: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D uTexA;
    uniform sampler2D uDepthA;
    uniform sampler2D uTexB;
    uniform sampler2D uDepthB;
    uniform float uMix;
    uniform int uPlateA;
    uniform int uPlateB;
    uniform vec2 uParallax;
    uniform vec2 uCamCenter;
    uniform float uCamZoom;
    uniform float uViewportAspect;
    uniform float uImageAspect;
    uniform float uTime;
    uniform vec2 uPointer;
    uniform float uChromatic;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    // Cover-fit UV mapping with smooth camera zoom & pan center
    vec2 computeImageUv(vec2 screenUv) {
      vec2 uv = screenUv - 0.5;
      if (uViewportAspect > uImageAspect) {
        uv.y *= uImageAspect / uViewportAspect;
      } else {
        uv.x *= uViewportAspect / uImageAspect;
      }
      uv /= uCamZoom;
      uv += uCamCenter;
      return uv;
    }

    vec3 samplePlate(sampler2D tex, sampler2D depthTex, int plateId, vec2 baseUv) {
      float d = texture2D(depthTex, clamp(baseUv, 0.002, 0.998)).r;
      // Depth-driven 3D parallax displacement (foreground shifts more than background!)
      vec2 disp = uParallax * (d - 0.45) * vec2(0.032, 0.022);
      vec2 uv = clamp(baseUv + disp, 0.002, 0.998);

      // Subtle screenprint RGB misregistration during transitions
      vec2 cOff = vec2(uChromatic * 0.006, 0.0);
      vec3 col = vec3(
        texture2D(tex, clamp(uv + cOff, 0.002, 0.998)).r,
        texture2D(tex, uv).g,
        texture2D(tex, clamp(uv - cOff, 0.002, 0.998)).b
      );

      // === LIVE ANIMATIONS FOR HERO ROOM (plateId == 0) ===
      if (plateId == 0) {
        // 1. Live animated diagonal rain streaks strictly inside the 6-pane window!
        if (uv.x > 0.752 && uv.x < 0.968 && uv.y > 0.245 && uv.y < 0.925) {
          vec2 rUv = uv * vec2(54.0, 14.0);
          rUv.x += rUv.y * 0.22;
          rUv.y += uTime * 7.5;
          vec2 cell = floor(rUv);
          vec2 f = fract(rUv);
          float rnd = hash(cell);
          if (rnd > 0.78) {
            float streak = smoothstep(0.14, 0.02, abs(f.x - 0.5)) * smoothstep(0.0, 0.2, f.y) * smoothstep(1.0, 0.4, f.y);
            col = mix(col, vec3(0.09, 0.08, 0.11), streak * 0.42);
          }
          // Subtle pulsing yellow searchlight glow behind the cobalt pyramid
          float pulse = 0.5 + 0.5 * sin(uTime * 1.4);
          float isYellow = smoothstep(0.6, 0.95, col.r) * smoothstep(0.5, 0.85, col.g) * (1.0 - smoothstep(0.3, 0.6, col.b));
          col += vec3(0.06, 0.05, 0.0) * isYellow * pulse;
        }

        // 2. Live floating yellow dust motes in the overhead lamp cone
        if (uv.x > 0.50 && uv.x < 0.82 && uv.y > 0.08 && uv.y < 0.78) {
          vec2 mUv = uv * vec2(26.0, 18.0);
          mUv.y -= uTime * 0.55;
          mUv.x += sin(uTime * 0.8 + floor(mUv.y)) * 0.18;
          vec2 mCell = floor(mUv);
          vec2 mF = fract(mUv) - 0.5;
          if (hash(mCell) > 0.86) {
            float dotM = smoothstep(0.14, 0.04, length(mF));
            col = mix(col, vec3(1.0, 0.97, 0.88), dotM * 0.65);
          }
        }

        // 3. Subtle CRT scanlines + blinking REC glow inside the Telescreen on the left wall
        if (uv.x > 0.095 && uv.x < 0.365 && uv.y > 0.31 && uv.y < 0.80) {
          float scan = sin(uv.y * 420.0 + uTime * 5.0) * 0.5 + 0.5;
          col *= mix(0.95, 1.02, scan);
        }
        // Blinking pink REC square LED on bottom-right of telescreen bezel
        float recDist = length((uv - vec2(0.354, 0.264)) * vec2(1.78, 1.0));
        float recBlink = step(0.5, fract(uTime * 0.95));
        col += vec3(1.0, 0.25, 0.55) * smoothstep(0.022, 0.004, recDist) * recBlink * 0.65;
      }

      // === LIVE ANIMATIONS FOR TELESCREEN CLOSE-UP (plateId == 1) ===
      if (plateId == 1) {
        if (uv.x > 0.32 && uv.x < 0.70 && uv.y > 0.17 && uv.y < 0.85) {
          float scan = sin(uv.y * 520.0 + uTime * 6.0) * 0.5 + 0.5;
          col *= mix(0.94, 1.03, scan);
          // Subtle live cursor-tracking eye glint highlights!
          vec2 eyeL = vec2(0.448, 0.585) + uPointer * vec2(0.008, 0.005);
          vec2 eyeR = vec2(0.568, 0.580) + uPointer * vec2(0.008, 0.005);
          float gL = smoothstep(0.009, 0.002, length((uv - eyeL) * vec2(1.78, 1.0)));
          float gR = smoothstep(0.009, 0.002, length((uv - eyeR) * vec2(1.78, 1.0)));
          col = mix(col, vec3(1.0, 0.97, 0.92), clamp(gL + gR, 0.0, 1.0) * 0.85);
        }
        // Pulsing glowing pink REC button on right panel
        float knobDist = length((uv - vec2(0.790, 0.708)) * vec2(1.78, 1.0));
        float knobPulse = 0.55 + 0.45 * sin(uTime * 3.4);
        col += vec3(1.0, 0.31, 0.60) * smoothstep(0.06, 0.01, knobDist) * knobPulse * 0.45;
      }

      // === LIVE ANIMATIONS FOR DIARY CLOSE-UP (plateId == 2) ===
      if (plateId == 2) {
        // Subtle warm lamp shimmer across the glass coral paperweight
        float glassDist = length((uv - vec2(0.595, 0.765)) * vec2(1.78, 1.0));
        float shimmer = 0.5 + 0.5 * sin(uTime * 1.8);
        col += vec3(1.0, 0.89, 0.28) * smoothstep(0.11, 0.02, glassDist) * shimmer * 0.12;
      }

      return col;
    }

    void main() {
      vec2 baseUv = computeImageUv(vUv);
      vec3 colA = samplePlate(uTexA, uDepthA, uPlateA, baseUv);
      if (uMix <= 0.001) {
        gl_FragColor = vec4(colA, 1.0);
        return;
      }
      vec3 colB = samplePlate(uTexB, uDepthB, uPlateB, baseUv);
      vec3 finalCol = mix(colA, colB, smoothstep(0.0, 1.0, uMix));
      gl_FragColor = vec4(finalCol, 1.0);
    }
  `,
};

export interface DioramaAssets {
  textures: Record<DioramaPlateId, THREE.Texture>;
  depths: Record<DioramaPlateId, THREE.CanvasTexture>;
  plateIndex: Record<DioramaPlateId, number>;
}

export function loadDioramaAssets(): DioramaAssets {
  const loader = new THREE.TextureLoader();
  const load = (url: string) => {
    const t = loader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  };

  return {
    textures: {
      hero: load('/art/1984-room-hero.jpg'),
      telescreen: load('/art/1984-telescreen.jpg'),
      diary: load('/art/1984-diary.jpg'),
    },
    depths: {
      hero: paintDepthMap('hero'),
      telescreen: paintDepthMap('telescreen'),
      diary: paintDepthMap('diary'),
    },
    plateIndex: {
      hero: 0,
      telescreen: 1,
      diary: 2,
    },
  };
}
