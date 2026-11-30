import * as THREE from 'three';
import {
  type PBRTextureSet,
  createFacadeTextureSet,
  createIndustrialSteelTextureSet,
  createWetDeckTextureSet,
} from './pbrTextures';

export const PALETTE = {
  ink: 0x191719,
  void: 0x0a090f,
  paper: 0xfff8e9,
  cobalt: 0x2146e8,
  cobaltDeep: 0x101d5c,
  yellow: 0xffe347,
  pink: 0xff4f9a,
  cyan: 0x2ce6ff,
  amber: 0xff7b29,
  gunmetal: 0x252730,
  concrete: 0x2d2c34,
  inkDim: 0x1c1a22,
} as const;

export interface DistrictMaterialHandle {
  facadeMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  baseEmissiveIntensity: number;
  baseColor: THREE.Color;
  baseTrimColor: THREE.Color;
  dimFactor: number;
  highlightFactor: number;
}

export interface SharedPBRMaterials {
  cv: DistrictMaterialHandle;
  site: DistrictMaterialHandle;
  blog: DistrictMaterialHandle;
  bg: DistrictMaterialHandle;
  wetDeck: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  yellowSteel: THREE.MeshStandardMaterial;
  yellowSteelDark: THREE.MeshStandardMaterial;
  chromeSteel: THREE.MeshStandardMaterial;
  tintedGlass: THREE.MeshPhysicalMaterial;
  concreteBase: THREE.MeshStandardMaterial;
}

function makeDistrictMaterial(
  tex: PBRTextureSet,
  tintHex: number,
  trimHex: number,
  metalness: number,
  roughness: number,
  emissiveIntensity: number,
): DistrictMaterialHandle {
  const baseColor = new THREE.Color(tintHex);
  const baseTrimColor = new THREE.Color(trimHex);

  const facadeMat = new THREE.MeshStandardMaterial({
    color: baseColor.clone(),
    map: tex.map,
    roughnessMap: tex.roughnessMap,
    metalnessMap: tex.metalnessMap,
    bumpMap: tex.bumpMap,
    bumpScale: 0.055,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissiveMap,
    emissiveIntensity,
    metalness,
    roughness,
    envMapIntensity: 1.45,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: baseTrimColor.clone(),
    roughness: 0.42,
    metalness: 0.72,
    envMapIntensity: 1.35,
  });

  return {
    facadeMat,
    trimMat,
    baseEmissiveIntensity: emissiveIntensity,
    baseColor,
    baseTrimColor,
    dimFactor: 0,
    highlightFactor: 0,
  };
}

/**
 * Smoothly updates a PBR district material's dimming (when reading drawer opens),
 * electric cobalt highlight (when hovered or focused), and light/dark theme tint.
 */
export function updateDistrictPBRState(
  handle: DistrictMaterialHandle,
  targetDim: number,
  targetHighlight: number,
  smooth: number,
  lightMix = 0,
): void {
  handle.dimFactor += (targetDim - handle.dimFactor) * smooth;
  handle.highlightFactor += (targetHighlight - handle.highlightFactor) * smooth;

  const dimScale = THREE.MathUtils.lerp(1.0, 0.28, handle.dimFactor);
  const hiColor = new THREE.Color(PALETTE.cobalt);
  // In Blade Runner 2049 Orange Dust Light Mode, architectural concrete & cladding
  // pick up warm sunlit paper/sandstone tones while retaining crisp shadow depth
  const dayFacadeTint = new THREE.Color(0xfff1dc);
  const dayTrimTint = new THREE.Color(0x4a3832);

  handle.facadeMat.color
    .copy(handle.baseColor)
    .lerp(dayFacadeTint, lightMix * 0.65)
    .multiplyScalar(dimScale)
    .lerp(hiColor, handle.highlightFactor * 0.28);

  handle.trimMat.color
    .copy(handle.baseTrimColor)
    .lerp(dayTrimTint, lightMix * 0.6)
    .multiplyScalar(dimScale)
    .lerp(hiColor, handle.highlightFactor * 0.35);

  // In daylight dust-haze, soften window emissives so sunlit architectural forms dominate
  const dayEmissiveScale = THREE.MathUtils.lerp(1.0, 0.42, lightMix);
  handle.facadeMat.emissiveIntensity =
    handle.baseEmissiveIntensity *
    dayEmissiveScale *
    THREE.MathUtils.lerp(1.0, 0.16, handle.dimFactor) *
    (1.0 + handle.highlightFactor * 0.65);
}

/**
 * Creates the full shared library of physically-based cyberpunk materials.
 */
export function createSharedPBRMaterials(): SharedPBRMaterials {
  const brutalistTex = createFacadeTextureSet('brutalist', 101);
  const curtainTex = createFacadeTextureSet('curtainwall', 202);
  const industrialTex = createFacadeTextureSet('industrial', 303);
  const bgTex = createFacadeTextureSet('brutalist', 404);
  const wetDeckTex = createWetDeckTextureSet();
  const yellowSteelTex = createIndustrialSteelTextureSet('#FFE347', 55);
  const darkSteelTex = createIndustrialSteelTextureSet('#252732', 88);

  const cv = makeDistrictMaterial(brutalistTex, 0xd8dff5, 0x202845, 0.52, 0.72, 1.35);
  const site = makeDistrictMaterial(industrialTex, 0xe8e2d5, 0x2c2b33, 0.6, 0.65, 1.25);
  const blog = makeDistrictMaterial(curtainTex, 0xcbd8ff, 0x1b2442, 0.78, 0.45, 1.45);
  const bg = makeDistrictMaterial(bgTex, 0x8f97b5, 0x1a1c26, 0.48, 0.78, 0.9);

  const wetDeck = new THREE.MeshStandardMaterial({
    color: 0xcfd4e3,
    map: wetDeckTex.map,
    roughnessMap: wetDeckTex.roughnessMap,
    bumpMap: wetDeckTex.bumpMap,
    bumpScale: 0.035,
    metalness: 0.32,
    roughness: 0.95, // Modulated by roughnessMap (puddles drop down to ~0.04!)
    envMapIntensity: 2.1,
  });

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x353846,
    map: darkSteelTex.map,
    roughnessMap: darkSteelTex.roughnessMap,
    bumpMap: darkSteelTex.bumpMap,
    bumpScale: 0.03,
    metalness: 0.82,
    roughness: 0.55,
    envMapIntensity: 1.5,
  });

  const yellowSteel = new THREE.MeshStandardMaterial({
    color: 0xffe347,
    map: yellowSteelTex.map,
    roughnessMap: yellowSteelTex.roughnessMap,
    bumpMap: yellowSteelTex.bumpMap,
    bumpScale: 0.025,
    metalness: 0.68,
    roughness: 0.42,
    emissive: new THREE.Color(PALETTE.yellow),
    emissiveIntensity: 0.08,
    envMapIntensity: 1.5,
  });

  const yellowSteelDark = new THREE.MeshStandardMaterial({
    color: 0xd4b226,
    map: yellowSteelTex.map,
    roughnessMap: yellowSteelTex.roughnessMap,
    metalness: 0.76,
    roughness: 0.48,
    envMapIntensity: 1.3,
  });

  const chromeSteel = new THREE.MeshStandardMaterial({
    color: 0xc8d0e0,
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.8,
  });

  const tintedGlass = new THREE.MeshPhysicalMaterial({
    color: 0x111a36,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 2.2,
  });

  const concreteBase = new THREE.MeshStandardMaterial({
    color: 0x26252e,
    roughness: 0.86,
    metalness: 0.14,
    envMapIntensity: 0.8,
  });

  return {
    cv,
    site,
    blog,
    bg,
    wetDeck,
    darkSteel,
    yellowSteel,
    yellowSteelDark,
    chromeSteel,
    tintedGlass,
    concreteBase,
  };
}

/**
 * Emissive HDR material for selective UnrealBloom (values > 1.0 trigger bloom).
 */
export function createGlowMaterial(color: number, intensity = 1.45): THREE.MeshBasicMaterial {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({
    color: c,
    toneMapped: false,
  });
}

/**
 * Emissive HDR line material for glowing neon wireframes & holo accents.
 */
export function createGlowLineMaterial(
  color: number,
  intensity = 1.4,
  opacity = 1.0,
): THREE.LineBasicMaterial {
  const c = new THREE.Color(color).multiplyScalar(intensity);
  return new THREE.LineBasicMaterial({
    color: c,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
  });
}

/**
 * Subtle volumetric light cone shader for crane floodlights, street lamps & holo projectors.
 */
export function createVolumetricBeamMaterial(
  colorHex: number,
  opacity = 0.16,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;

      void main() {
        // Soft edge falloff so cone edges never look hard/cartoonish
        float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.4);
        // Fade gracefully from emitter top (vUv.y = 1) down to base (vUv.y = 0)
        float verticalFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float alpha = edge * verticalFade * uOpacity;
        gl_FragColor = vec4(uColor * 1.15, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL Blade Runner 2049 Holographic Quantum Superposition shader.
 * Produces volumetric pink/cyan/yellow Fresnel rims, fine holographic scanlines,
 * subtle phase-glitch interference, and smooth wavefunction collapse to solid glass-neon.
 */
export function createSuperpositionShaderMaterial(
  phaseOffset = 0.0,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uPhase: { value: phaseOffset },
      uCollapse: { value: 0 },
      uPink: { value: new THREE.Color(PALETTE.pink) },
      uCyan: { value: new THREE.Color(PALETTE.cyan) },
      uYellow: { value: new THREE.Color(PALETTE.yellow) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uCollapse;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        // Subtle holographic interference jitter that locks rigid on collapse
        float glitch = sin(position.y * 9.0 + uTime * 3.8 + uPhase) * 0.025 * (1.0 - uCollapse);
        float micro = step(0.96, sin(uTime * 11.0 + position.y * 14.0 + uPhase)) * 0.03 * (1.0 - uCollapse);
        vec3 displaced = position + vec3(glitch + micro, 0.0, glitch * 0.5);

        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      uniform float uCollapse;
      uniform vec3 uPink;
      uniform vec3 uCyan;
      uniform vec3 uYellow;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.0);

        // Dual-frequency holographic scanlines + rising energy sweep
        float fineScan = 0.78 + 0.22 * sin(vLocalPos.y * 95.0 - uTime * 5.2 + uPhase);
        float sweepBand = smoothstep(0.92, 1.0, sin(vLocalPos.y * 3.5 - uTime * 1.8 + uPhase));
        float pulse = 0.92 + 0.08 * sin(uTime * 2.4 + uPhase);

        vec3 holoCol = mix(uPink, uCyan, fresnel * 0.22 + sweepBand * 0.35);
        holoCol = mix(holoCol, uYellow, uCollapse * 0.25 + sweepBand * 0.15);

        float baseAlpha = (0.1 + fresnel * 0.56 + sweepBand * 0.28) * fineScan * pulse;
        float alpha = mix(baseAlpha, 0.74, uCollapse);

        vec3 hdrColor = holoCol * (1.05 + fresnel * 0.85 + sweepBand * 0.5);
        gl_FragColor = vec4(hdrColor, alpha);
      }
    `,
  });
}

/**
 * Dual-theme Blade Runner 2049 Atmospheric Sky Dome shader:
 * - Dark Mode (uLightMix = 0): Obsidian zenith -> cobalt haze -> crimson/amber neon smog
 * - Light Mode (uLightMix = 1): Iconic Blade Runner 2049 Las Vegas orange/ochre/brownish
 *   dust-storm sky -> luminous golden-sand sun haze -> warm terracotta-brown underworld mist!
 */
export function createCyberpunkSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uLightMix: { value: 0.0 },
      // Dark Mode (Cyberpunk Night)
      uDarkZenith: { value: new THREE.Color(0x07070e) },
      uDarkMidSky: { value: new THREE.Color(0x111836) },
      uDarkHorizon: { value: new THREE.Color(0x4a1c36) },
      uDarkSmog: { value: new THREE.Color(0x7c342b) },
      uDarkUnder: { value: new THREE.Color(0x070812) },
      // Light Mode (Blade Runner 2049 Orange/Ochre/Brownish Dust Mist)
      uDayZenith: { value: new THREE.Color(0x9e4b1c) },
      uDayMidSky: { value: new THREE.Color(0xd97228) },
      uDayHorizon: { value: new THREE.Color(0xf4b668) },
      uDaySunGlow: { value: new THREE.Color(0xffe1a6) },
      uDayUnder: { value: new THREE.Color(0x3a1c10) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uLightMix;
      uniform vec3 uDarkZenith;
      uniform vec3 uDarkMidSky;
      uniform vec3 uDarkHorizon;
      uniform vec3 uDarkSmog;
      uniform vec3 uDarkUnder;
      uniform vec3 uDayZenith;
      uniform vec3 uDayMidSky;
      uniform vec3 uDayHorizon;
      uniform vec3 uDaySunGlow;
      uniform vec3 uDayUnder;

      varying vec3 vWorldDir;

      void main() {
        float y = vWorldDir.y;

        // --- Dark Mode Sky ---
        float horizonMask = exp(-abs(y - 0.04) * 5.8);
        float amberSide = smoothstep(-0.6, 0.8, -vWorldDir.z) * smoothstep(-0.3, 0.7, vWorldDir.x * 0.4 + 0.5);
        vec3 darkHorizonCol = mix(uDarkHorizon, uDarkSmog, amberSide * 0.48);
        vec3 darkSky = mix(uDarkMidSky, uDarkZenith, smoothstep(0.05, 0.58, y));
        darkSky = mix(darkSky, darkHorizonCol, horizonMask * 0.78);
        vec3 darkUnder = mix(darkHorizonCol * 0.45, uDarkUnder, smoothstep(0.02, -0.35, y));
        vec3 darkFinal = mix(darkUnder, darkSky, smoothstep(-0.08, 0.08, y));

        // --- Blade Runner 2049 Orange/Ochre Dust-Storm Day Sky ---
        vec3 sunDir = normalize(vec3(-0.35, 0.24, -0.88));
        float sunDisc = pow(max(dot(normalize(vWorldDir), sunDir), 0.0), 7.0);
        float dustBand = exp(-abs(y - 0.05) * 4.0);

        vec3 daySky = mix(uDayMidSky, uDayZenith, smoothstep(0.08, 0.65, y));
        daySky = mix(daySky, uDayHorizon, dustBand * 0.82);
        daySky = mix(daySky, uDaySunGlow, sunDisc * 0.58);
        vec3 dayUnder = mix(uDayMidSky * 0.52, uDayUnder, smoothstep(0.0, -0.42, y));
        vec3 dayFinal = mix(dayUnder, daySky, smoothstep(-0.1, 0.1, y));

        vec3 finalCol = mix(darkFinal, dayFinal, uLightMix);
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}
