import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { hasActiveAudio, subscribeAudioState } from '../lib/videoCoordinator';

const NOISE_GLSL = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.54;
    v += a * noise3(p);
    p = p * 2.04 + vec3(1.7, -1.2, 0.9);
    a *= 0.5;
    v += a * noise3(p);
    p = p * 2.02 + vec3(-0.9, 1.4, -1.1);
    a *= 0.5;
    v += a * noise3(p);
    return v;
  }
`;

const BODY_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;

  varying vec3 vWorldNormal;
  varying vec3 vBaseWorldNormal;
  varying vec3 vWorldPosition;
  varying float vRelief;

  ${NOISE_GLSL}

  float reliefAt(vec3 dir) {
    return (fbm3(dir * 1.4 + vec3(0.0, uTime * 0.2, uTime * 0.08)) - 0.5) * 2.0;
  }

  void main() {
    vec3 dir = normalize(position);
    float amp = 0.072;
    float h0 = reliefAt(dir);
    vRelief = h0 * 0.5 + 0.5;

    vec3 displaced = position + normal * (h0 * amp);

    // Finite-difference tangent basis for smooth perturbed normals
    vec3 upVec = abs(dir.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(upVec, dir));
    vec3 bitangent = normalize(cross(dir, tangent));

    float eps = 0.024;
    vec3 dT = normalize(dir + tangent * eps);
    vec3 dB = normalize(dir + bitangent * eps);
    float hT = reliefAt(dT);
    float hB = reliefAt(dB);

    vec3 pT = dT * (length(position) + hT * amp);
    vec3 pB = dB * (length(position) + hB * amp);
    vec3 perturbedLocalN = normalize(cross(pT - displaced, pB - displaced));
    if (dot(perturbedLocalN, normal) < 0.0) {
      perturbedLocalN = -perturbedLocalN;
    }

    mat3 worldNormalMat = mat3(modelMatrix);
    vBaseWorldNormal = normalize(worldNormalMat * normal);
    vWorldNormal = normalize(worldNormalMat * perturbedLocalN);

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BODY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uLightDir;
  uniform vec3 uCharcoal;
  uniform vec3 uGraphite;
  uniform vec3 uLime;
  uniform float uScroll;
  uniform float uVelocity;

  varying vec3 vWorldNormal;
  varying vec3 vBaseWorldNormal;
  varying vec3 vWorldPosition;
  varying float vRelief;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 baseN = normalize(vBaseWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPosition);
    vec3 L = normalize(uLightDir);

    // Planetary day/night terminator + subtle equatorial bands
    float nDotL = dot(N, L);
    float diffuse = smoothstep(-0.18, 0.85, nDotL);

    float latBands = 0.5 + 0.5 * sin(baseN.y * 14.0 + vRelief * 3.4);
    vec3 fillDir = normalize(vec3(-0.68, 0.25, 0.42));
    float fill = max(dot(N, fillDir), 0.0) * 0.14;

    vec3 darkCrust = mix(uCharcoal * 0.78, uGraphite * 0.95, latBands * 0.45);
    vec3 litCrust = mix(uGraphite * 1.15, uGraphite * 1.45 + uLime * 0.06, latBands * 0.65);
    vec3 surface = mix(darkCrust, litCrust, diffuse);
    surface += vec3(0.03, 0.036, 0.042) * fill;
    surface *= (0.90 + vRelief * 0.20);

    // Clean studio specular highlight
    vec3 H = normalize(L + V);
    float specPower = mix(36.0, 72.0, vRelief);
    float spec = pow(max(dot(N, H), 0.0), specPower) * smoothstep(-0.05, 0.42, nDotL);
    vec3 specColor = mix(vec3(0.92, 0.94, 0.96), uLime, 0.24);
    surface += specColor * spec * 0.36;

    // Fresnel limb in #CFE65A intensified subtly by scroll progress & scroll velocity
    float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 3.0);
    float litSide = smoothstep(-0.16, 0.72, dot(baseN, L));
    float fresnelIntensity = 0.46 + 0.24 * clamp(uScroll, 0.0, 1.0) + 0.34 * clamp(uVelocity, 0.0, 1.0);
    surface += uLime * fresnel * litSide * fresnelIntensity;

    // Subtle cool graphite rim on shadow limb
    surface += vec3(0.14, 0.17, 0.20) * fresnel * (1.0 - litSide) * 0.18;

    gl_FragColor = vec4(surface, 1.0);
  }
`;

const HALO_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const HALO_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uLightDir;
  uniform vec3 uLime;
  uniform float uVelocity;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPosition);
    vec3 L = normalize(uLightDir);

    float rim = clamp(dot(-V, N) / 0.46, 0.0, 1.0);
    float edgeAlpha = pow(rim, 2.3);
    float dayAlpha = smoothstep(-0.22, 0.84, dot(N, L));

    float boost = 0.15 + 0.03 * clamp(uVelocity, 0.0, 1.0);
    float alpha = clamp(edgeAlpha * dayAlpha * boost, 0.0, 0.18);
    gl_FragColor = vec4(uLime, alpha);
  }
`;

interface NetworkInformationLike {
  saveData?: boolean;
}

function canUseGlobalWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.innerWidth < 768) return false;
  if (window.matchMedia('(pointer: coarse)').matches) return false;
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 4;
  if (cores <= 2) return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (conn?.saveData) return false;
  return true;
}

interface ScrollMetrics {
  progress: number;
  velocity: number;
  pointerX: number;
  pointerY: number;
}

interface ChapterKeyframe {
  readonly s: number;
  readonly group: readonly [number, number, number];
  readonly camera: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  readonly lightAzimuth: number;
  readonly lightElevation: number;
  readonly ringTilt: number;
}

/**
 * 4-chapter scroll choreography (s: 0.0 -> 1.0):
 * - 0.00 -> 0.22: Hero (monolith right/behind Showreel, smooth dolly + lime sweep)
 * - 0.22 -> 0.56: Agencies & Showroom (crosses smoothly left, rings open around center PhoneMockup)
 * - 0.56 -> 0.80: Club del Cóctel (closer low studio angle right behind 4-stage flow)
 * - 0.80 -> 1.00: Pricing, Method & Contact (descends to center-horizon dark eclipse)
 */
const CHAPTER_KEYFRAMES: readonly ChapterKeyframe[] = [
  {
    s: 0.0,
    group: [1.4, 0.12, 0.0],
    camera: [0.3, 0.14, 12.8],
    lookAt: [0.22, 0.02, 0.0],
    lightAzimuth: 0.72,
    lightElevation: 0.34,
    ringTilt: 0.0,
  },
  {
    s: 0.22,
    group: [1.15, 0.04, 0.0],
    camera: [0.05, -0.04, 11.75],
    lookAt: [0.12, -0.02, 0.0],
    lightAzimuth: 1.24,
    lightElevation: 0.22,
    ringTilt: 0.32,
  },
  {
    s: 0.44,
    group: [-1.8, -0.2, 0.0],
    camera: [-0.3, -0.1, 14.5],
    lookAt: [-0.36, -0.12, 0.0],
    lightAzimuth: -0.82,
    lightElevation: 0.28,
    ringTilt: 0.84,
  },
  {
    s: 0.68,
    group: [1.3, -0.4, 0.0],
    camera: [0.2, -0.58, 11.4],
    lookAt: [0.28, -0.28, 0.0],
    lightAzimuth: 1.48,
    lightElevation: -0.16,
    ringTilt: 0.56,
  },
  {
    s: 0.9,
    group: [0.0, -1.08, 0.0],
    camera: [0.0, -0.35, 13.8],
    lookAt: [0.0, -0.68, 0.0],
    lightAzimuth: 0.06,
    lightElevation: 0.84,
    ringTilt: 1.05,
  },
  {
    s: 1.0,
    group: [0.0, -1.16, 0.0],
    camera: [0.0, -0.38, 13.9],
    lookAt: [0.0, -0.74, 0.0],
    lightAzimuth: 0.0,
    lightElevation: 0.94,
    ringTilt: 1.15,
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function sampleChoreography(s: number) {
  const clamped = Math.max(0, Math.min(1, s));
  let idx = 0;
  while (idx < CHAPTER_KEYFRAMES.length - 2 && clamped > CHAPTER_KEYFRAMES[idx + 1].s) {
    idx++;
  }
  const a = CHAPTER_KEYFRAMES[idx];
  const b = CHAPTER_KEYFRAMES[idx + 1];
  const span = Math.max(0.0001, b.s - a.s);
  const t = smoothstep01((clamped - a.s) / span);

  return {
    groupX: lerp(a.group[0], b.group[0], t),
    groupY: lerp(a.group[1], b.group[1], t),
    groupZ: lerp(a.group[2], b.group[2], t),
    camX: lerp(a.camera[0], b.camera[0], t),
    camY: lerp(a.camera[1], b.camera[1], t),
    camZ: lerp(a.camera[2], b.camera[2], t),
    lookX: lerp(a.lookAt[0], b.lookAt[0], t),
    lookY: lerp(a.lookAt[1], b.lookAt[1], t),
    lookZ: lerp(a.lookAt[2], b.lookAt[2], t),
    lightAzimuth: lerp(a.lightAzimuth, b.lightAzimuth, t),
    lightElevation: lerp(a.lightElevation, b.lightElevation, t),
    ringTilt: lerp(a.ringTilt, b.ringTilt, t),
  };
}

function createSoftParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createStudioDustGeometry(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const lime = new THREE.Color('#CFE65A');
  const offWhite = new THREE.Color('#F3F5F6');

  // Deterministic pseudo-random distribution for clean, repeatable studio framing
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    positions[i3] = (rand() - 0.5) * 14.0;
    positions[i3 + 1] = (rand() - 0.5) * 12.0;
    positions[i3 + 2] = (rand() - 0.5) * 7.5 - 1.2;

    const c = rand() < 0.36 ? lime : offWhite;
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

interface StageRigProps {
  metricsRef: MutableRefObject<ScrollMetrics>;
}

function ContinuousSculptureRig({ metricsRef }: StageRigProps) {
  const groupRef = useRef<THREE.Group>(null);
  const monolithRef = useRef<THREE.Mesh>(null);
  const ringInnerRef = useRef<THREE.Mesh>(null);
  const ringOuterRef = useRef<THREE.Mesh>(null);
  const dustRef = useRef<THREE.Points>(null);

  const smoothScrollRef = useRef(0);
  const smoothVelocityRef = useRef(0);
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const elapsedRef = useRef(0);
  const spinAccumulatorRef = useRef(0);
  const lightDirRef = useRef(new THREE.Vector3(0.7, 0.35, 0.62).normalize());

  const bodyGeometry = useMemo(() => new THREE.SphereGeometry(2.0, 48, 48), []);
  const haloGeometry = useMemo(() => new THREE.SphereGeometry(2.0, 36, 36), []);
  const ringInnerGeometry = useMemo(() => new THREE.TorusGeometry(3.1, 0.008, 12, 96), []);
  const ringOuterGeometry = useMemo(() => new THREE.TorusGeometry(4.2, 0.008, 12, 96), []);
  const dustGeometry = useMemo(() => createStudioDustGeometry(240), []);
  const dustTexture = useMemo(() => createSoftParticleTexture(), []);

  const bodyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uVelocity: { value: 0 },
          uLightDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
          uCharcoal: { value: new THREE.Color('#0F1215') },
          uGraphite: { value: new THREE.Color('#24282D') },
          uLime: { value: new THREE.Color('#CFE65A') },
        },
        vertexShader: BODY_VERTEX_SHADER,
        fragmentShader: BODY_FRAGMENT_SHADER,
      }),
    [],
  );

  const haloMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uLightDir: { value: new THREE.Vector3(0.7, 0.35, 0.62).normalize() },
          uLime: { value: new THREE.Color('#CFE65A') },
          uVelocity: { value: 0 },
        },
        vertexShader: HALO_VERTEX_SHADER,
        fragmentShader: HALO_FRAGMENT_SHADER,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const ringInnerMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#CFE65A',
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    [],
  );

  const ringOuterMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#F3F5F6',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    [],
  );

  const dustMaterial = useMemo(
    () =>
      new THREE.PointsMaterial({
        size: 0.11,
        map: dustTexture ?? undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    [dustTexture],
  );

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      haloGeometry.dispose();
      ringInnerGeometry.dispose();
      ringOuterGeometry.dispose();
      dustGeometry.dispose();
      dustTexture?.dispose();
      bodyMaterial.dispose();
      haloMaterial.dispose();
      ringInnerMaterial.dispose();
      ringOuterMaterial.dispose();
      dustMaterial.dispose();
    };
  }, [
    bodyGeometry,
    haloGeometry,
    ringInnerGeometry,
    ringOuterGeometry,
    dustGeometry,
    dustTexture,
    bodyMaterial,
    haloMaterial,
    ringInnerMaterial,
    ringOuterMaterial,
    dustMaterial,
  ]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    const metrics = metricsRef.current;

    // Frame-rate independent exponential damping (lambda=5.5 scroll/camera, lambda=6.0 pointer)
    const scrollDamp = 1 - Math.exp(-5.5 * dt);
    const pointerDamp = 1 - Math.exp(-6.0 * dt);
    const velDecay = Math.exp(-6.5 * dt);

    // Smooth decay of instantaneous scroll impulse for physical inertia
    metrics.velocity *= velDecay;

    smoothScrollRef.current += (metrics.progress - smoothScrollRef.current) * scrollDamp;
    smoothVelocityRef.current += (metrics.velocity - smoothVelocityRef.current) * scrollDamp;
    pointerSmoothRef.current.x += (metrics.pointerX - pointerSmoothRef.current.x) * pointerDamp;
    pointerSmoothRef.current.y += (metrics.pointerY - pointerSmoothRef.current.y) * pointerDamp;

    const s = smoothScrollRef.current;
    const vel = smoothVelocityRef.current;
    const absVel = Math.min(1, Math.abs(vel));
    const px = pointerSmoothRef.current.x;
    const py = pointerSmoothRef.current.y;

    const frame = sampleChoreography(s);

    // Subtle viewport scaling for horizontal offsets on compact tablets/laptops
    const widthScale = state.size.width >= 1200 ? 1.0 : 0.78;

    // Camera choreography + subtle pointer parallax + clear scroll dolly & orbit
    state.camera.position.set(
      frame.camX + px * 0.32 + Math.sin(s * Math.PI * 1.5) * 1.35,
      frame.camY - py * 0.22 - s * 0.75,
      frame.camZ - s * 2.6,
    );
    state.camera.lookAt(frame.lookX * widthScale, frame.lookY, frame.lookZ);

    // Directional studio key light sweep across chapters + pointer response
    const azimuth = frame.lightAzimuth + s * 2.4 + Math.sin(t * 0.22) * 0.14 + px * 0.38;
    const elevation = frame.lightElevation + Math.cos(t * 0.18) * 0.07 - py * 0.24;
    lightDirRef.current
      .set(
        Math.cos(elevation) * Math.sin(azimuth),
        Math.sin(elevation),
        Math.cos(elevation) * Math.cos(azimuth),
      )
      .normalize();

    bodyMaterial.uniforms.uTime.value = t;
    bodyMaterial.uniforms.uScroll.value = s;
    bodyMaterial.uniforms.uVelocity.value = absVel;
    bodyMaterial.uniforms.uLightDir.value.copy(lightDirRef.current);

    haloMaterial.uniforms.uLightDir.value.copy(lightDirRef.current);
    haloMaterial.uniforms.uVelocity.value = absVel;

    // Accumulate organic orbital momentum from scroll velocity
    spinAccumulatorRef.current += dt * (0.09 + absVel * 1.4) * (vel >= 0 ? 1 : -0.65);

    if (groupRef.current) {
      groupRef.current.position.set(
        frame.groupX * widthScale + px * 0.18,
        frame.groupY - py * 0.1 + Math.sin(t * 0.35) * 0.06,
        frame.groupZ,
      );
    }

    if (monolithRef.current) {
      monolithRef.current.rotation.y = t * 0.065 + s * 3.1 + spinAccumulatorRef.current * 0.4;
      monolithRef.current.rotation.x = 0.12 - s * 0.85 + vel * 0.18;
    }

    if (ringInnerRef.current) {
      ringInnerRef.current.rotation.x = 1.12 + frame.ringTilt * 0.42 + vel * 0.18;
      ringInnerRef.current.rotation.y = 0.28 + t * 0.08 + spinAccumulatorRef.current * 0.55;
      ringInnerRef.current.rotation.z = -0.24 + s * 0.65;
    }

    if (ringOuterRef.current) {
      ringOuterRef.current.rotation.x = 0.68 - frame.ringTilt * 0.38 - vel * 0.14;
      ringOuterRef.current.rotation.y = -0.35 - t * 0.055 - spinAccumulatorRef.current * 0.38;
      ringOuterRef.current.rotation.z = 0.52 - s * 0.72;
    }

    if (dustRef.current) {
      // Strong vertical scroll parallax + subtle pointer depth drift
      dustRef.current.position.y = (s - 0.5) * 8.5;
      dustRef.current.position.x = -px * 0.35;
      dustRef.current.rotation.y = t * 0.015 + s * 0.45;
    }
  });

  return (
    <>
      <group ref={groupRef} position={[1.4, 0.12, 0]}>
        <mesh ref={monolithRef} geometry={bodyGeometry} material={bodyMaterial} />
        <mesh geometry={haloGeometry} material={haloMaterial} scale={1.11} />
        <mesh ref={ringInnerRef} geometry={ringInnerGeometry} material={ringInnerMaterial} />
        <mesh ref={ringOuterRef} geometry={ringOuterGeometry} material={ringOuterMaterial} />
      </group>

      <points ref={dustRef} geometry={dustGeometry} material={dustMaterial} />
    </>
  );
}

export function ScrollStage3D() {
  const [webglEnabled, setWebglEnabled] = useState<boolean>(() => canUseGlobalWebGL());
  const [tabVisible, setTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );
  const [audioActive, setAudioActive] = useState<boolean>(() => hasActiveAudio());
  const [contextLost, setContextLost] = useState(false);

  const metricsRef = useRef<ScrollMetrics>({
    progress: 0,
    velocity: 0,
    pointerX: 0,
    pointerY: 0,
  });
  const progressBarRef = useRef<HTMLDivElement>(null);
  const contextCleanupRef = useRef<(() => void) | null>(null);

  // Passive scroll & pointer listeners mutating refs directly (zero React re-renders)
  useEffect(() => {
    let lastY = window.scrollY;
    let lastTime = performance.now();

    const updateScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, y / maxScroll));

      const dtMs = Math.max(8, now - lastTime);
      const dy = y - lastY;
      const rawVelocity = (dy / dtMs) * 0.45;
      const clampedVelocity = Math.max(-1.2, Math.min(1.2, rawVelocity));

      metricsRef.current.progress = progress;
      if (Math.abs(dy) > 0.5) {
        metricsRef.current.velocity = clampedVelocity;
      }

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }

      lastY = y;
      lastTime = now;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      metricsRef.current.pointerX = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      metricsRef.current.pointerY = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };

    const onPointerLeave = () => {
      metricsRef.current.pointerX = 0;
      metricsRef.current.pointerY = 0;
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  // Re-evaluate WebGL eligibility on resize / media query changes
  useEffect(() => {
    const syncCapability = () => setWebglEnabled(canUseGlobalWebGL());
    const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqCoarse = window.matchMedia('(pointer: coarse)');

    window.addEventListener('resize', syncCapability, { passive: true });
    mqReduced.addEventListener?.('change', syncCapability);
    mqCoarse.addEventListener?.('change', syncCapability);

    return () => {
      window.removeEventListener('resize', syncCapability);
      mqReduced.removeEventListener?.('change', syncCapability);
      mqCoarse.removeEventListener?.('change', syncCapability);
    };
  }, []);

  // Pause frameloop ONLY when tab is hidden or a video is playing WITH sound
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    const unsubAudio = subscribeAudioState((active) => setAudioActive(active));

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      unsubAudio();
    };
  }, []);

  useEffect(() => {
    return () => {
      contextCleanupRef.current?.();
      contextCleanupRef.current = null;
    };
  }, []);

  const shouldRender = webglEnabled && tabVisible && !audioActive && !contextLost;

  return (
    <>
      {/* Minimalist 2px global scroll progress bar at top of viewport (direct ref transform, zero re-renders) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left scale-x-0 bg-[#CFE65A]"
        />
      </div>

      {/* Fixed fullscreen 3D canvas / CSS atmospheric fallback behind entire application */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0F1215]"
      >
        {/* Subtle dual radial CSS halos: sole visual layer on mobile/fallback, gentle base under WebGL */}
        <div
          className={`absolute inset-0 transition-opacity duration-500 bg-[radial-gradient(ellipse_54%_48%_at_76%_24%,rgba(207,230,90,0.07)_0%,transparent_66%),radial-gradient(ellipse_62%_56%_at_20%_78%,rgba(36,40,45,0.42)_0%,transparent_72%)] ${
            webglEnabled && !contextLost ? 'opacity-35' : 'opacity-100'
          }`}
        />

        {webglEnabled && (
          <div
            className={`absolute inset-0 transition-opacity duration-500 ${
              contextLost ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <Canvas
              dpr={[1, 1.5]}
              frameloop={shouldRender ? 'always' : 'never'}
              camera={{ fov: 24, near: 0.1, far: 60, position: [0.3, 0.14, 12.8] }}
              gl={{
                antialias: true,
                powerPreference: 'low-power',
                alpha: true,
              }}
              onCreated={({ gl }) => {
                gl.setClearColor(0x000000, 0);
                gl.outputColorSpace = THREE.SRGBColorSpace;
                const domEl = gl.domElement;

                const onLost = (event: Event) => {
                  event.preventDefault();
                  setContextLost(true);
                };
                const onRestored = () => {
                  setContextLost(false);
                };

                contextCleanupRef.current?.();
                domEl.addEventListener('webglcontextlost', onLost, false);
                domEl.addEventListener('webglcontextrestored', onRestored, false);
                contextCleanupRef.current = () => {
                  domEl.removeEventListener('webglcontextlost', onLost, false);
                  domEl.removeEventListener('webglcontextrestored', onRestored, false);
                };
              }}
            >
              <ContinuousSculptureRig metricsRef={metricsRef} />
            </Canvas>
          </div>
        )}
      </div>
    </>
  );
}
