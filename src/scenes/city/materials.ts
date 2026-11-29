import * as THREE from 'three';

export const PALETTE = {
  ink: 0x191719,
  paper: 0xfff8e9,
  cobalt: 0x2146e8,
  cobaltDeep: 0x152c99,
  yellow: 0xffe347,
  pink: 0xff4f9a,
  inkDim: 0x242126,
} as const;

export interface ArchitecturalMaterialOptions {
  /** Override lit face color (defaults to Warm Paper #FFF8E9) */
  litColor?: number;
  /** Override shadow face color (defaults to Hyper Cobalt #2146E8) */
  shadowColor?: number;
  /** Override deep back-face color (defaults to deep cobalt) */
  deepColor?: number;
  /** Light direction in world space */
  lightDir?: THREE.Vector3;
}

/**
 * Custom 2-tone architectural cel shader that snaps surfaces cleanly into
 * Fred's locked palette (#FFF8E9 lit / #2146E8 shadow / deep cobalt back)
 * with zero muddy mid-tones, plus support for dimming/highlighting towers.
 */
export function createArchitecturalMaterial(
  options: ArchitecturalMaterialOptions = {},
): THREE.ShaderMaterial {
  const lit = new THREE.Color(options.litColor ?? PALETTE.paper);
  const shadow = new THREE.Color(options.shadowColor ?? PALETTE.cobalt);
  const deep = new THREE.Color(options.deepColor ?? PALETTE.cobaltDeep);
  // Key light from front-left-above so front (+Z) & roof (+Y) are Warm Cream (#FFF8E9)
  // and turned-away side faces (+X) & rear (-Z) fall into Hyper Cobalt (#2146E8) shadow.
  const lightDir = (options.lightDir ?? new THREE.Vector3(-0.46, 0.56, 0.69)).clone().normalize();

  return new THREE.ShaderMaterial({
    uniforms: {
      uLitColor: { value: lit },
      uShadowColor: { value: shadow },
      uDeepColor: { value: deep },
      uLightDir: { value: lightDir },
      uDimFactor: { value: 0.0 },
      uHighlight: { value: 0.0 },
      uHighlightColor: { value: new THREE.Color(PALETTE.cobalt) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLitColor;
      uniform vec3 uShadowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uLightDir;
      uniform float uDimFactor;
      uniform float uHighlight;
      uniform vec3 uHighlightColor;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 n = normalize(vWorldNormal);
        float ndl = dot(n, normalize(uLightDir));

        // Crisp architectural stepped shading:
        // Front/top lit faces -> Warm Paper (#FFF8E9)
        // Side shadow faces -> Hyper Cobalt (#2146E8)
        // Rear/under faces -> Deep Cobalt (#152C99)
        vec3 baseColor;
        if (ndl > 0.42) {
          baseColor = uLitColor;
        } else if (ndl > -0.42) {
          baseColor = uShadowColor;
        } else {
          baseColor = uDeepColor;
        }

        // Subtle height gradient on cobalt shadow faces for architectural depth
        if (ndl <= 0.42) {
          float hGrad = clamp((vWorldPos.y + 0.5) * 0.035, 0.0, 0.14);
          baseColor = mix(baseColor, uShadowColor * 1.12, hGrad);
        }

        // Support dimmed background state (when a Warm Paper drawer opens)
        vec3 dimmed = mix(vec3(0.14, 0.13, 0.16), vec3(0.24, 0.25, 0.32), step(0.34, ndl));
        vec3 col = mix(baseColor, dimmed, uDimFactor);

        // Optional electric cobalt highlight when tower is focused
        col = mix(col, uHighlightColor * 1.25, uHighlight * 0.55);

        // Keep architectural faces safely below selective bloom threshold (0.88)
        gl_FragColor = vec4(col * 0.84, 1.0);
      }
    `,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

/**
 * Crisp #191719 ink line material for architectural EdgesGeometry overlays.
 */
export function createInkEdgeMaterial(opacity = 1.0): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color: PALETTE.ink,
    transparent: opacity < 1,
    opacity,
  });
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
 * Emissive HDR line material for glowing pink wireframes & yellow crane glow.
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
 * Custom GLSL Quantum Superposition shader for the floating pink future houses.
 * Produces Fresnel edge luminance, fine probability scanlines, subtle vertical
 * wave shimmer, and smooth transition via uCollapse (0 = superposition, 1 = solid).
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
        // Subtle quantum probability jitter that vanishes when collapsed
        float wave = sin(position.y * 4.5 + uTime * 2.6 + uPhase) * 0.045 * (1.0 - uCollapse);
        vec3 displaced = position + vec3(wave, 0.0, wave * 0.6);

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
      uniform vec3 uYellow;

      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.85);
        float scan = 0.72 + 0.28 * sin(vLocalPos.y * 56.0 - uTime * 3.0 + uPhase);
        float pulse = 0.9 + 0.1 * sin(uTime * 2.0 + uPhase);

        vec3 tint = mix(uPink, uYellow, clamp(fresnel * 0.18 + uCollapse * 0.15, 0.0, 0.3));
        float alpha = mix((0.12 + fresnel * 0.48) * scan * pulse, 0.68, uCollapse);

        // Controlled HDR boost strictly on Fresnel rim for crisp pink neon bloom
        vec3 hdrColor = tint * (1.02 + fresnel * 0.55);
        gl_FragColor = vec4(hdrColor, alpha);
      }
    `,
  });
}
