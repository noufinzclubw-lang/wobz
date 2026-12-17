/**
 * The Wobz night drive, drawn live with three.js.
 *
 *   s1  a car parked under a streetlight on a quiet Kochi street
 *   s2  keys in your hand
 *   s3  booking: signal rings rise from the car, the route lights up on the road
 *   s4  the Wobz driver walks up, the car unlocks, headlights on
 *   s5  the drive: city street, the bridge over the backwaters
 *   s6  home: parked by the gate, warm windows, keys back
 *   s7  crane up: the road runs on towards the hills, a plane crosses the sky
 *   s8  dawn on launch day
 *
 * Everything on screen is a pure function of scroll progress p (0..1): no clock,
 * no randomness at render time. That is what lets /render export the same
 * pictures as frames.
 *
 * Low-poly and stylised on purpose: small download, cheap to draw.
 * Change colours in lib/brand.ts and timing in lib/scenes.ts.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BRAND } from './brand';
import { smooth, clamp01 } from './scenes';

export type WobzScene = {
  /** Draw the scene at scroll progress p (0..1). */
  render: (p: number) => void;
  /** CSS pixel size and device pixel ratio of the canvas. */
  resize: (width: number, height: number, dpr: number) => void;
  dispose: () => void;
  renderer: THREE.WebGLRenderer;
};

type Options = { preserveDrawingBuffer?: boolean; antialias?: boolean };

/* ------------------------------------------------------------------ helpers */

/** Deterministic random numbers, so the town looks the same on every visit. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const col = (hex: string) => new THREE.Color(hex);

/** Soft round glow, used for lamp halos, light pools and the moon. */
function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Building facade: a grid of windows, some lit warm, a few lit cool. */
function windowTexture(rand: () => number) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0c111d';
  g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 8; x++) {
      const r = rand();
      g.fillStyle = r < 0.3 ? '#ffc46b' : r < 0.36 ? '#bcd3ff' : '#151c2c';
      g.fillRect(4 + x * 15.5, 6 + y * 15.6, 9, 9);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Uniform Catmull-Rom between keyframes, for a camera path without stops. */
function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/* ---------------------------------------------------------------- the scene */

export function createWobzScene(canvas: HTMLCanvasElement, opts: Options = {}): WobzScene {
  // Throws if WebGL is unavailable; ThreeCanvas catches that and falls back.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: opts.antialias ?? true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!opts.preserveDrawingBuffer,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 3000);
  scene.add(camera); // so the keys can ride along in camera space

  const rand = rng(20261225);
  const glow = glowTexture();
  const disposables: { dispose: () => void }[] = [glow];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  /* ---------- road layout: one curve from the city, over the bridge, home, to the hills */
  const road = new THREE.CatmullRomCurve3(
    [
      [0, 220], [0, 120], [0, 40], [0, 0], [-3, -60], [2, -110], [0, -160], [0, -230],
      [3, -280], [1, -345], [-9, -420], [4, -520], [18, -640], [2, -780], [-26, -930],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    'centripetal',
  );
  const roadLength = road.getLength();

  // Bridge over the backwaters: the road lifts a little between these z values.
  const BRIDGE = { from: -150, to: -240, lift: 1.4 };
  const roadY = (z: number) => BRIDGE.lift * smooth(-BRIDGE.from, -BRIDGE.from + 22, -z) * (1 - smooth(-BRIDGE.to - 22, -BRIDGE.to, -z));
  const onBridge = (z: number, margin = 0) => z < BRIDGE.from + margin && z > BRIDGE.to - margin;

  /** Curve parameter for a given z (z falls steadily along the road). */
  const uAtZ = (z: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      if (road.getPointAt(mid).z > z) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  /** Position + frame on the road at u; `lat` is metres to the right (negative = left). */
  const tmpT = new THREE.Vector3();
  const frameAt = (u: number) => {
    const pt = road.getPointAt(clamp01(u));
    road.getTangentAt(clamp01(u), tmpT);
    const fwd = new THREE.Vector3(tmpT.x, 0, tmpT.z).normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    pt.y = roadY(pt.z);
    return { pt, fwd, right };
  };
  const at = (u: number, lat: number, up = 0, ahead = 0) => {
    const f = frameAt(u);
    return f.pt.clone().addScaledVector(f.right, lat).addScaledVector(f.fwd, ahead).add(new THREE.Vector3(0, up, 0));
  };

  const U_START = uAtZ(0);
  const U_HOME = uAtZ(-345);
  // India drives on the left: the car keeps left, parks on the left kerb.
  const LANE = -1.9;
  const KERB_PARK = -4.0;
  const HOME_PARK = -4.0;

  /* ---------- sky, stars, moon */
  const skyUniforms = {
    top: { value: col('#05070f') },
    horizon: { value: col('#18203a') },
    sunColor: { value: col('#ff8a4c') },
    sunDir: { value: new THREE.Vector3(0.15, 0.02, -1).normalize() },
    sunAmt: { value: 0 },
  };
  const sky = new THREE.Mesh(
    track(new THREE.SphereGeometry(1500, 32, 16)),
    track(
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `
          uniform vec3 top; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 sunDir; uniform float sunAmt;
          varying vec3 vDir;
          void main(){
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 c = mix(horizon, top, pow(h, 0.5));
            float s = max(dot(d, sunDir), 0.0);
            c += sunColor * (pow(s, 24.0) * 1.2 + pow(s, 4.0) * 0.35) * sunAmt;
            if (d.y < 0.0) c = horizon * 0.7;
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    ),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  const starPos: number[] = [];
  for (let i = 0; i < 1400; i++) {
    const th = rand() * Math.PI * 2;
    const y = 0.06 + rand() * 0.94;
    const r = Math.sqrt(1 - y * y);
    starPos.push(Math.cos(th) * r * 1400, y * 1400, Math.sin(th) * r * 1400);
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const starMat = track(new THREE.PointsMaterial({ color: '#dfe7ff', size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const moonMat = track(new THREE.SpriteMaterial({ map: glow, color: '#e9efff', transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  const moon = new THREE.Sprite(moonMat);
  moon.scale.setScalar(130);
  const MOON_DIR = new THREE.Vector3(-0.55, 0.42, 0.75).normalize();
  scene.add(moon);

  scene.fog = new THREE.Fog('#18203a', 30, 280);

  /* ---------- light */
  const hemi = new THREE.HemisphereLight('#5a70ad', '#141a26', 1.4);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#9db4ff', 0.7);
  moonLight.position.set(-60, 90, 80);
  scene.add(moonLight);

  /* ---------- ground, water, road, kerbs, markings */
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(4000, 4000)), track(new THREE.MeshStandardMaterial({ color: '#10161f', roughness: 1 })));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const waterMat = track(new THREE.MeshStandardMaterial({ color: '#0b2740', roughness: 0.22, metalness: 0.85, emissive: '#06182a', emissiveIntensity: 0.6 }));
  const water = new THREE.Mesh(track(new THREE.PlaneGeometry(4000, BRIDGE.from - BRIDGE.to - 30)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.04, (BRIDGE.from + BRIDGE.to) / 2);
  scene.add(water);

  /** A flat strip following the road between two lateral offsets. */
  function ribbon(u0: number, u1: number, latA: number, latB: number, yOff: number, segs: number) {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const u = lerp(u0, u1, i / segs);
      const { pt, right } = frameAt(u);
      for (const [lat, v] of [[latA, 0], [latB, 1]] as const) {
        pos.push(pt.x + right.x * lat, pt.y + yOff, pt.z + right.z * lat);
        uv.push(v, (u * roadLength) / 8);
      }
      if (i < segs) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return track(g);
  }

  const asphalt = track(new THREE.MeshStandardMaterial({ color: '#262d3b', roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide }));
  scene.add(new THREE.Mesh(ribbon(0, 1, -5.2, 5.2, 0.02, 900), asphalt));

  const kerbMat = track(new THREE.MeshStandardMaterial({ color: '#2a3142', roughness: 0.9, side: THREE.DoubleSide }));
  const uBridgeA = uAtZ(BRIDGE.from + 6);
  const uBridgeB = uAtZ(BRIDGE.to - 6);
  for (const [a, b] of [
    [0, uBridgeA],
    [uBridgeB, 1],
  ]) {
    scene.add(new THREE.Mesh(ribbon(a, b, -7.4, -5.2, 0.16, 400), kerbMat));
    scene.add(new THREE.Mesh(ribbon(a, b, 5.2, 7.4, 0.16, 400), kerbMat));
  }

  // Bridge deck sides (so the lifted road reads as a deck, not a hump)
  const deckMat = track(new THREE.MeshStandardMaterial({ color: '#202736', roughness: 0.8, side: THREE.DoubleSide }));
  const deckSide = (lat: number) => {
    const pos: number[] = [];
    const idx: number[] = [];
    const segs = 60;
    for (let i = 0; i <= segs; i++) {
      const { pt, right } = frameAt(lerp(uAtZ(BRIDGE.from + 24), uAtZ(BRIDGE.to - 24), i / segs));
      const x = pt.x + right.x * lat;
      const z = pt.z + right.z * lat;
      pos.push(x, pt.y + 0.02, z, x, 0, z);
      if (i < segs) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, deckMat));
  };
  deckSide(-5.2);
  deckSide(5.2);

  // Centre-line dashes
  const dashMat = track(new THREE.MeshStandardMaterial({ color: '#d9dde6', emissive: '#d9dde6', emissiveIntensity: 0.25, roughness: 0.6 }));
  const dashCount = Math.floor(roadLength / 7);
  const dashes = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.16, 0.02, 2.6)), dashMat, dashCount);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s3 = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const headingOf = (fwd: THREE.Vector3) => Math.atan2(-fwd.x, -fwd.z);
  for (let i = 0; i < dashCount; i++) {
    const u = (i * 7) / roadLength;
    const { pt, fwd } = frameAt(u);
    q.setFromAxisAngle(yAxis, headingOf(fwd));
    m4.compose(new THREE.Vector3(pt.x, pt.y + 0.04, pt.z), q, s3.set(1, 1, 1));
    dashes.setMatrixAt(i, m4);
  }
  scene.add(dashes);

  /* ---------- streetlights: poles + glowing heads + warm pools on the road */
  type Lamp = { head: THREE.Vector3; pool: THREE.Vector3; heading: number; side: number; bridge: boolean };
  const lamps: Lamp[] = [];
  for (let d = 6; d < roadLength - 10; ) {
    const u = d / roadLength;
    const z = road.getPointAt(u).z;
    const bridge = onBridge(z, -10);
    const side = Math.round(d / (bridge ? 12 : 26)) % 2 === 0 ? -1 : 1;
    const { pt, fwd, right } = frameAt(u);
    const sides = bridge ? [-1, 1] : [side];
    for (const s of sides) {
      const height = bridge ? 4.4 : 7.6;
      const headLat = bridge ? 5.4 * s : 4.9 * s;
      lamps.push({
        head: pt.clone().addScaledVector(right, headLat).setY(pt.y + height),
        pool: pt.clone().addScaledVector(right, (bridge ? 3.4 : 3.6) * s).setY(pt.y + 0.05),
        heading: headingOf(fwd),
        side: s,
        bridge,
      });
    }
    d += bridge ? 12 : 26;
  }
  // The streetlight the car is parked under in scene 1 (left kerb, just ahead of the car)
  const heroLampPos = at(U_START, -6.4, 0, 1.6);

  const poleMat = track(new THREE.MeshStandardMaterial({ color: '#3a4257', roughness: 0.6, metalness: 0.5 }));
  const poles = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.09, 0.13, 1, 6)), poleMat, lamps.length + 1);
  const arms = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.08, 0.08, 1)), poleMat, lamps.length + 1);
  const lampHeadMat = track(new THREE.MeshStandardMaterial({ color: '#2a2f3a', emissive: BRAND.warm, emissiveIntensity: 2.2 }));
  const heads = new THREE.InstancedMesh(track(new THREE.BoxGeometry(0.5, 0.12, 0.28)), lampHeadMat, lamps.length + 1);
  const allLamps: Lamp[] = [
    ...lamps,
    { head: heroLampPos.clone().setY(heroLampPos.y + 7.6).add(frameAt(U_START).right.multiplyScalar(1.4)), pool: at(U_START, -4.3, 0.05, 1.6), heading: headingOf(frameAt(U_START).fwd), side: -1, bridge: false },
  ];
  allLamps.forEach((l, i) => {
    const h = l.head.y - (l.bridge ? roadY(l.head.z) : 0);
    const baseLat = l.bridge ? 0 : 1.5 * l.side; // pole stands on the kerb, arm reaches over the road
    const r = new THREE.Vector3(-Math.cos(l.heading), 0, Math.sin(l.heading)).multiplyScalar(-1); // right vector
    const base = l.head.clone().addScaledVector(r, baseLat);
    base.y = l.head.y - h;
    m4.compose(new THREE.Vector3(base.x, base.y + h / 2, base.z), q.identity(), s3.set(1, h, 1));
    poles.setMatrixAt(i, m4);
    const armMid = base.clone().lerp(l.head, 0.5).setY(l.head.y + 0.05);
    q.setFromAxisAngle(yAxis, l.heading + Math.PI / 2);
    m4.compose(armMid, q, s3.set(1, 1, Math.max(0.2, Math.abs(baseLat))));
    arms.setMatrixAt(i, m4);
    q.setFromAxisAngle(yAxis, l.heading);
    m4.compose(l.head, q, s3.set(1, 1, 1));
    heads.setMatrixAt(i, m4);
  });
  scene.add(poles, arms, heads);

  const haloPos: number[] = [];
  const reflPos: number[] = [];
  allLamps.forEach((l) => {
    haloPos.push(l.head.x, l.head.y - 0.1, l.head.z);
    if (l.bridge) reflPos.push(l.head.x * 1.02, -l.head.y * 0.8, l.head.z);
  });
  const pointsGeo = (arr: number[]) => {
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    return g;
  };
  const haloMat = track(new THREE.PointsMaterial({ map: glow, color: '#ffc069', size: 6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(new THREE.Points(pointsGeo(haloPos), haloMat));
  const reflMat = track(new THREE.PointsMaterial({ map: glow, color: '#ff9f40', size: 7, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(new THREE.Points(pointsGeo(reflPos), reflMat));

  // Warm pools of light on the asphalt
  const poolMat = track(new THREE.MeshBasicMaterial({ map: glow, color: '#ffae4d', transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  const pools = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(11, 11)), poolMat, allLamps.length);
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  allLamps.forEach((l, i) => {
    m4.compose(l.pool, flat, s3.set(1, 1, 1));
    pools.setMatrixAt(i, m4);
  });
  scene.add(pools);

  // A real light at the hero lamp, so the parked car is lit
  const heroLight = new THREE.PointLight('#ffb04a', 70, 30, 1.6);
  heroLight.position.copy(allLamps[allLamps.length - 1].head).add(new THREE.Vector3(0, -0.4, 0));
  scene.add(heroLight);

  /* ---------- buildings (city before the bridge, low houses after) */
  const winTex = track(windowTexture(rand));
  const bMat = track(new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.9 }));
  const bGeo = track(new THREE.BoxGeometry(1, 1, 1));
  bGeo.translate(0, 0.5, 0);
  const bMatrices: THREE.Matrix4[] = [];
  const bColors: THREE.Color[] = [];
  const zHome = road.getPointAt(U_HOME).z;
  for (const side of [-1, 1]) {
    for (let z = 210; z > -600; ) {
      const city = z > BRIDGE.from;
      const step = city ? 9 + rand() * 8 : 16 + rand() * 20;
      z -= step;
      if (onBridge(z, 30)) continue;
      if (side === -1 && Math.abs(z - zHome) < 34) continue; // room for the house
      if (rand() < (city ? 0.08 : 0.35)) continue;
      const { pt, right, fwd } = frameAt(uAtZ(z));
      const lat = side * ((city ? 13 : 16) + rand() * (city ? 18 : 30));
      const w = city ? 7 + rand() * 9 : 6 + rand() * 5;
      const d = city ? 7 + rand() * 9 : 6 + rand() * 5;
      const h = city ? 8 + rand() * rand() * 34 : 3.5 + rand() * 5;
      const p = pt.clone().addScaledVector(right, lat);
      p.y = 0;
      q.setFromAxisAngle(yAxis, headingOf(fwd));
      bMatrices.push(new THREE.Matrix4().compose(p, q.clone(), new THREE.Vector3(w, h, d)));
      bColors.push(col(['#3a4560', '#4a4a5a', '#3d5266', '#55515e', '#2f3c55'][Math.floor(rand() * 5)]));
    }
  }
  // Plain dark roofs (BoxGeometry faces: +x, -x, +y, -y, +z, -z), windows on the four walls only
  const roofMat = track(new THREE.MeshStandardMaterial({ color: '#141a26', roughness: 1 }));
  const buildings = new THREE.InstancedMesh(bGeo, [bMat, bMat, roofMat, roofMat, bMat, bMat], bMatrices.length);
  bMatrices.forEach((m, i) => {
    buildings.setMatrixAt(i, m);
    buildings.setColorAt(i, bColors[i]);
  });
  scene.add(buildings);

  /* ---------- coconut palms */
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: '#3b3128', roughness: 1 }));
  const frondMat = track(new THREE.MeshStandardMaterial({ color: '#16301f', roughness: 1, flatShading: true, side: THREE.DoubleSide }));
  const trunkGeo = track(new THREE.CylinderGeometry(0.16, 0.26, 1, 6));
  trunkGeo.translate(0, 0.5, 0);
  const frondGeo = track(new THREE.ConeGeometry(2.8, 1.3, 7, 1, true));
  frondGeo.translate(0, -0.45, 0);
  const palmSpots: { p: THREE.Vector3; h: number; lean: number; yaw: number }[] = [];
  for (let z = 200; z > -640; ) {
    z -= 7 + rand() * 14;
    for (const side of [-1, 1]) {
      if (rand() < 0.45) continue;
      if (onBridge(z, 4)) continue;
      const nearWater = onBridge(z, 40);
      const { pt, right } = frameAt(uAtZ(z + rand() * 4));
      const lat = side * (nearWater ? 8 + rand() * 30 : 8.5 + rand() * 4 + (z < BRIDGE.to ? rand() * 20 : 0));
      const p = pt.clone().addScaledVector(right, lat);
      p.y = 0;
      palmSpots.push({ p, h: 7 + rand() * 6, lean: (rand() - 0.5) * 0.35, yaw: rand() * Math.PI * 2 });
    }
  }
  // A few palms in the home garden
  for (const [lat, ahead] of [[-12, 8], [-21, -9], [-26, 6]]) {
    const p = at(U_HOME, lat, 0, ahead);
    p.y = 0;
    palmSpots.push({ p, h: 9 + rand() * 3, lean: (rand() - 0.5) * 0.3, yaw: rand() * 6 });
  }
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, palmSpots.length);
  const fronds = new THREE.InstancedMesh(frondGeo, frondMat, palmSpots.length);
  const euler = new THREE.Euler();
  palmSpots.forEach((s, i) => {
    q.setFromEuler(euler.set(s.lean, s.yaw, 0));
    m4.compose(s.p, q, s3.set(1, s.h, 1));
    trunks.setMatrixAt(i, m4);
    const top = new THREE.Vector3(0, s.h, 0).applyQuaternion(q).add(s.p);
    q.setFromEuler(euler.set(s.lean * 0.5, s.yaw, 0));
    m4.compose(top, q, s3.set(1, 1, 1));
    fronds.setMatrixAt(i, m4);
  });
  scene.add(trunks, fronds);

  /* ---------- the bridge: arches, hangers, piers */
  const archMat = track(new THREE.MeshStandardMaterial({ color: '#b8c4dc', emissive: '#7f9cff', emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.6 }));
  const bridgeMidZ = (BRIDGE.from + BRIDGE.to) / 2;
  const archSpan = (BRIDGE.from - BRIDGE.to) / 2 - 6;
  for (const s of [-1, 1]) {
    const arch = new THREE.Mesh(track(new THREE.TorusGeometry(archSpan, 0.32, 8, 48, Math.PI)), archMat);
    arch.rotation.y = Math.PI / 2;
    arch.scale.set(1, 0.42, 1);
    const p = at(uAtZ(bridgeMidZ), 5.6 * s, 0);
    arch.position.set(p.x, BRIDGE.lift, p.z);
    scene.add(arch);
    const hangerCount = 9;
    const hangers = new THREE.InstancedMesh(track(new THREE.CylinderGeometry(0.04, 0.04, 1, 4)), archMat, hangerCount);
    for (let i = 0; i < hangerCount; i++) {
      const a = ((i + 1) / (hangerCount + 1)) * Math.PI;
      const h = Math.sin(a) * archSpan * 0.42;
      const dz = Math.cos(a) * archSpan;
      m4.compose(new THREE.Vector3(p.x, BRIDGE.lift + h / 2, p.z + dz), q.identity(), s3.set(1, h, 1));
      hangers.setMatrixAt(i, m4);
    }
    scene.add(hangers);
  }
  const piers = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1.2, 1, 9)), deckMat, 8);
  for (let i = 0; i < 8; i++) {
    const z = lerp(BRIDGE.from - 16, BRIDGE.to + 16, i / 7);
    const { pt } = frameAt(uAtZ(z));
    m4.compose(new THREE.Vector3(pt.x, pt.y / 2, pt.z), q.identity(), s3.set(1, pt.y, 1));
    piers.setMatrixAt(i, m4);
  }
  scene.add(piers);

  /* ---------- far hills (scene 7 and 8) */
  const hillMat = track(new THREE.MeshStandardMaterial({ color: '#0f2027', roughness: 1, flatShading: true }));
  for (let i = 0; i < 16; i++) {
    const r = 90 + rand() * 170;
    const h = 60 + rand() * 140;
    const hill = new THREE.Mesh(track(new THREE.ConeGeometry(r, h, 7)), hillMat);
    hill.position.set(-700 + i * 95 + rand() * 60, h / 2 - 4, -760 - rand() * 380);
    hill.rotation.y = rand() * 3;
    scene.add(hill);
  }

  /* ---------- home: a Kerala-style house with a sloping tiled roof */
  const home = new THREE.Group();
  {
    const { fwd } = frameAt(U_HOME);
    const pos = at(U_HOME, -19, 0, -1);
    pos.y = 0;
    home.position.copy(pos);
    home.rotation.y = headingOf(fwd) + Math.PI / 2; // front (+z) faces the road
    const wallMat = track(new THREE.MeshStandardMaterial({ color: '#e8e1d3', roughness: 0.9 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: '#8a3b25', roughness: 0.8, flatShading: true }));
    const winMat = track(new THREE.MeshStandardMaterial({ color: '#2a1a08', emissive: '#ffb35c', emissiveIntensity: 1.6 }));
    const doorMat = track(new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.7 }));
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(12, 4.2, 9)), wallMat);
    body.position.y = 2.1;
    home.add(body);
    // Hipped roof: a 4-sided pyramid, stretched
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(9.4, 3.2, 4, 1)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.08, 1, 0.8);
    roof.position.y = 4.2 + 1.6;
    home.add(roof);
    // Veranda roof and pillars
    const veranda = new THREE.Mesh(track(new THREE.BoxGeometry(12.6, 0.25, 3)), roofMat);
    veranda.position.set(0, 3.2, 5.6);
    veranda.rotation.x = 0.18;
    home.add(veranda);
    for (const x of [-5.6, -1.9, 1.9, 5.6]) {
      const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 3, 8)), wallMat);
      pillar.position.set(x, 1.5, 6.8);
      home.add(pillar);
    }
    // Windows and door on the road-facing wall (+z in home space)
    for (const x of [-3.8, 3.8]) {
      const w = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.4, 0.1)), winMat);
      w.position.set(x, 2.2, 4.52);
      home.add(w);
    }
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 2.5, 0.1)), doorMat);
    door.position.set(0, 1.25, 4.52);
    home.add(door);
    const upWin = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 1, 0.1)), winMat);
    upWin.position.set(5.2, 2.4, -4.52);
    home.add(upWin);
    // Compound wall and gate pillars along the road
    const cw = track(new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 1 }));
    for (const x of [-9, 9]) {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(12, 1.3, 0.3)), cw);
      wall.position.set(x + (x > 0 ? 3 : -3), 0.65, 11.2);
      home.add(wall);
      const gp = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 1.9, 0.7)), cw);
      gp.position.set(x > 0 ? 3 : -3, 0.95, 11.2);
      home.add(gp);
      const lampTop = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 12, 8)), winMat);
      lampTop.position.set(x > 0 ? 3 : -3, 2.05, 11.2);
      home.add(lampTop);
    }
  }
  scene.add(home);
  const porchLight = new THREE.PointLight('#ffb35c', 0, 26, 1.6);
  porchLight.position.copy(home.localToWorld(new THREE.Vector3(0, 3, 9)));
  scene.add(porchLight);

  /* ---------- the car (yours: pearl white, no branding) */
  const car = new THREE.Group();
  const paint = track(new THREE.MeshStandardMaterial({ color: '#e6eaf2', roughness: 0.35, metalness: 0.15 }));
  const glass = track(new THREE.MeshStandardMaterial({ color: '#0d1422', roughness: 0.08, metalness: 0.9 }));
  const trim = track(new THREE.MeshStandardMaterial({ color: '#141821', roughness: 0.6 }));
  const tyre = track(new THREE.MeshStandardMaterial({ color: '#0b0c10', roughness: 0.9 }));
  const rim = track(new THREE.MeshStandardMaterial({ color: '#9aa3b5', roughness: 0.3, metalness: 0.8 }));
  const headMat = track(new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4dd', emissiveIntensity: 0 }));
  const tailMat = track(new THREE.MeshStandardMaterial({ color: '#2a0508', emissive: '#ff2a3a', emissiveIntensity: 0.4 }));
  const indMat = track(new THREE.MeshStandardMaterial({ color: '#3a2405', emissive: '#ffa62b', emissiveIntensity: 0 }));
  const cabinGlow = track(new THREE.MeshStandardMaterial({ color: '#0d1422', emissive: '#ffd9a8', emissiveIntensity: 0, roughness: 0.1, metalness: 0.8 }));
  {
    const body = new THREE.Mesh(track(new RoundedBoxGeometry(1.86, 0.72, 4.35, 4, 0.22)), paint);
    body.position.y = 0.62;
    car.add(body);
    const cabin = new THREE.Mesh(track(new RoundedBoxGeometry(1.66, 0.62, 2.3, 4, 0.24)), cabinGlow);
    cabin.position.set(0, 1.18, 0.25);
    car.add(cabin);
    const roofM = new THREE.Mesh(track(new RoundedBoxGeometry(1.5, 0.1, 1.8, 2, 0.05)), paint);
    roofM.position.set(0, 1.5, 0.3);
    car.add(roofM);
    const bumperF = new THREE.Mesh(track(new RoundedBoxGeometry(1.9, 0.26, 0.3, 2, 0.1)), trim);
    bumperF.position.set(0, 0.38, -2.12);
    const bumperR = bumperF.clone();
    bumperR.position.z = 2.12;
    car.add(bumperF, bumperR);
    for (const x of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(track(new RoundedBoxGeometry(0.42, 0.14, 0.08, 2, 0.03)), headMat);
      hl.position.set(x, 0.78, -2.17);
      const tl = new THREE.Mesh(track(new RoundedBoxGeometry(0.42, 0.13, 0.08, 2, 0.03)), tailMat);
      tl.position.set(x, 0.82, 2.17);
      const ind = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.08, 0.06)), indMat);
      ind.position.set(x * 1.38, 0.72, -2.16);
      const indR = ind.clone();
      indR.position.z = 2.16;
      car.add(hl, tl, ind, indR);
    }
    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.16, 0.05)), glass);
    grille.position.set(0, 0.62, -2.18);
    car.add(grille);
  }
  const wheels: THREE.Group[] = [];
  for (const [x, z] of [[-0.86, -1.36], [0.86, -1.36], [-0.86, 1.36], [0.86, 1.36]]) {
    const w = new THREE.Group();
    const t = new THREE.Mesh(track(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 18)), tyre);
    t.rotation.z = Math.PI / 2;
    const r = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 6)), rim);
    r.rotation.z = Math.PI / 2;
    w.add(t, r);
    w.position.set(x, 0.34, z);
    car.add(w);
    wheels.push(w);
  }
  scene.add(car);

  // Headlight beams (two spotlights) and their soft glow on the road ahead
  const beams: THREE.SpotLight[] = [];
  for (const x of [-0.62, 0.62]) {
    const sl = new THREE.SpotLight('#fff1d6', 0, 70, 0.48, 0.65, 1.4);
    sl.position.set(x, 0.8, -2.2);
    sl.target.position.set(x * 2, -0.6, -16);
    car.add(sl, sl.target);
    beams.push(sl);
  }
  const beamGlowMat = track(new THREE.MeshBasicMaterial({ map: glow, color: '#fff0cf', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  const beamGlow = new THREE.Mesh(track(new THREE.PlaneGeometry(7, 16)), beamGlowMat);
  beamGlow.rotation.x = -Math.PI / 2;
  beamGlow.position.set(0, 0.06, -10);
  car.add(beamGlow);

  /* ---------- the route the app plans: a mint line on the road, start to home */
  const routePts: THREE.Vector3[] = [];
  const ROUTE_SEGS = 260;
  for (let i = 0; i <= ROUTE_SEGS; i++) {
    const u = lerp(U_START, U_HOME, i / ROUTE_SEGS);
    const lat = i < 6 ? lerp(KERB_PARK, LANE, i / 6) : i > ROUTE_SEGS - 6 ? lerp(LANE, HOME_PARK, (i - ROUTE_SEGS + 6) / 6) : LANE;
    routePts.push(at(u, lat, 0.12));
  }
  const routeGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(routePts), ROUTE_SEGS * 2, 0.11, 5, false));
  const routeMat = track(new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  const route = new THREE.Mesh(routeGeo, routeMat);
  route.frustumCulled = false;
  scene.add(route);
  const routeIndexCount = routeGeo.index!.count;
  const perSeg = routeIndexCount / (ROUTE_SEGS * 2);

  /* ---------- booking pulse: mint rings rising from the car */
  const ringMat = [0, 1, 2].map(() =>
    track(new THREE.MeshBasicMaterial({ color: BRAND.accent, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })),
  );
  const ringGeo = track(new THREE.RingGeometry(0.92, 1, 64));
  const rings = ringMat.map((m) => {
    const r = new THREE.Mesh(ringGeo, m);
    r.rotation.x = -Math.PI / 2;
    car.add(r);
    return r;
  });

  /* ---------- the Wobz driver: navy shirt, mint stripe */
  const driver = new THREE.Group();
  const shirt = track(new THREE.MeshStandardMaterial({ color: BRAND.primary, roughness: 0.8, transparent: true }));
  const mint = track(new THREE.MeshStandardMaterial({ color: BRAND.accent, emissive: BRAND.accent, emissiveIntensity: 0.35, transparent: true }));
  const pants = track(new THREE.MeshStandardMaterial({ color: '#1c2230', roughness: 0.9, transparent: true }));
  const skin = track(new THREE.MeshStandardMaterial({ color: '#8d5a3b', roughness: 0.7, transparent: true }));
  const driverMats = [shirt, mint, pants, skin];
  const limb = (w: number, h: number, d: number, m: THREE.Material) => {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(track(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, d) * 0.45)), m);
    mesh.position.y = -h / 2;
    g.add(mesh);
    return g;
  };
  const legL = limb(0.17, 0.86, 0.19, pants);
  const legR = limb(0.17, 0.86, 0.19, pants);
  legL.position.set(-0.11, 0.9, 0);
  legR.position.set(0.11, 0.9, 0);
  const torso = new THREE.Mesh(track(new RoundedBoxGeometry(0.46, 0.62, 0.26, 3, 0.1)), shirt);
  torso.position.y = 1.22;
  const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.47, 0.07, 0.27)), mint);
  stripe.position.y = 1.3;
  const armL = limb(0.12, 0.62, 0.13, shirt);
  const armR = limb(0.12, 0.62, 0.13, shirt);
  armL.position.set(-0.3, 1.5, 0);
  armR.position.set(0.3, 1.5, 0);
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 16, 12)), skin);
  head.position.y = 1.7;
  const hair = new THREE.Mesh(track(new THREE.SphereGeometry(0.135, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)), pants);
  hair.position.y = 1.72;
  driver.add(legL, legR, torso, stripe, armL, armR, head, hair);
  scene.add(driver);

  /* ---------- keys: in your hand in s2, back in your hand in s6 (they ride with the camera) */
  const keys = new THREE.Group();
  {
    const metal = track(new THREE.MeshStandardMaterial({ color: '#c9ced8', roughness: 0.25, metalness: 0.95 }));
    const fobMat = track(new THREE.MeshStandardMaterial({ color: '#151a24', roughness: 0.4, metalness: 0.2 }));
    const btn = track(new THREE.MeshStandardMaterial({ color: BRAND.accent, emissive: BRAND.accent, emissiveIntensity: 1.2 }));
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.085, 0.011, 10, 40)), metal);
    ring.position.y = 0.16;
    const fob = new THREE.Mesh(track(new RoundedBoxGeometry(0.1, 0.16, 0.036, 3, 0.016)), fobMat);
    const b1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 16)), btn);
    b1.rotation.x = Math.PI / 2;
    b1.position.set(0, 0.03, 0.02);
    const b2 = b1.clone();
    b2.position.y = -0.025;
    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.13, 0.008)), metal);
    blade.position.set(0, -0.14, 0);
    keys.add(ring, fob, b1, b2, blade);
  }
  const keyLight = new THREE.PointLight('#ffd9a0', 0, 3, 1.5);
  keyLight.position.set(0.5, 0.4, 0.2);
  keys.add(keyLight);
  camera.add(keys);

  /* ---------- plane crossing the sky in s7 */
  const planeMat = track(new THREE.PointsMaterial({ map: glow, color: '#ffffff', size: 9, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const plane = new THREE.Points(pointsGeo([0, 0, 0, 2.2, 0, 0.4]), planeMat);
  scene.add(plane);

  /* ---------- camera path: keyframes in the car's own frame (side, up, back) -> look (side, up, ahead) */
  const CAM: [number, [number, number, number], [number, number, number]][] = [
    [0.0, [5.2, 1.6, -8.4], [-0.6, 0.95, 0.4]],
    [0.1, [4.4, 1.4, -6.6], [-0.4, 0.95, 0.3]],
    [0.185, [2.6, 1.25, -4.4], [-0.2, 1.0, 0.6]],
    [0.29, [-2.4, 3.8, 7.2], [0, 0.8, -2]],
    [0.39, [5.6, 2.8, 7.4], [-0.4, 0.8, -5]],
    [0.465, [7.8, 2.3, -3.5], [-1.6, 1.0, -7]],
    [0.535, [3.4, 1.6, 6.8], [0, 1.0, -6]],
    [0.585, [0.2, 2.5, 7.8], [0, 1.1, -12]],
    [0.65, [-2.7, 1.25, 5.6], [0, 1.0, -14]],
    [0.72, [3.2, 3.4, 8.6], [0, 1.0, -10]],
    [0.785, [6.4, 2.4, -7.2], [-4.6, 1.6, 1.5]],
    [0.845, [4.6, 1.7, -5.2], [-3.6, 1.4, 0.8]],
    [0.888, [16, 42, 28], [0, 0, -120]],
    [0.93, [7, 30, 12], [0, 8, -260]],
    [1.0, [0, 19, 2], [0, 22, -620]],
  ];
  const camLocal = new THREE.Vector3();
  const lookLocal = new THREE.Vector3();
  function cameraAt(p: number) {
    let i = 0;
    while (i < CAM.length - 2 && p > CAM[i + 1][0]) i++;
    const t = clamp01((p - CAM[i][0]) / (CAM[i + 1][0] - CAM[i][0]));
    const k = (j: number) => CAM[Math.min(CAM.length - 1, Math.max(0, j))];
    const a = k(i - 1);
    const b = k(i);
    const c = k(i + 1);
    const d = k(i + 2);
    camLocal.set(catmull(a[1][0], b[1][0], c[1][0], d[1][0], t), catmull(a[1][1], b[1][1], c[1][1], d[1][1], t), catmull(a[1][2], b[1][2], c[1][2], d[1][2], t));
    lookLocal.set(catmull(a[2][0], b[2][0], c[2][0], d[2][0], t), catmull(a[2][1], b[2][1], c[2][1], d[2][1], t), catmull(a[2][2], b[2][2], c[2][2], d[2][2], t));
  }

  /* ---------- per-frame state from progress */
  const night = { top: col('#05070f'), horizon: col('#18203a'), fog: col('#141b30') };
  const dawn = { top: col('#2b4a86'), horizon: col('#ff9a62'), fog: col('#6d5a6e') };
  const tmpC = new THREE.Color();
  const carDrive = (p: number) => {
    const k = smooth(0.535, 0.765, p);
    // ease-in-out on distance, with a slower roll-in at the end
    return lerp(U_START, U_HOME, k);
  };

  let viewW = 16;
  let viewH = 9;

  function render(pRaw: number) {
    const p = clamp01(pRaw);

    // Car on the road
    const u = carDrive(p);
    const lat = lerp(lerp(KERB_PARK, LANE, smooth(0.535, 0.575, p)), HOME_PARK, smooth(0.72, 0.775, p));
    const f = frameAt(u);
    const carPos = f.pt.clone().addScaledVector(f.right, lat);
    car.position.copy(carPos);
    // A little steer while pulling out and pulling in
    const steer = (smooth(0.535, 0.555, p) - smooth(0.555, 0.58, p)) * 0.18 - (smooth(0.72, 0.745, p) - smooth(0.745, 0.775, p)) * 0.2;
    car.rotation.y = headingOf(f.fwd) - steer;
    const spin = ((u - U_START) * roadLength) / 0.34;
    wheels.forEach((w) => (w.rotation.x = -spin));

    // Lights on the car
    const lightsOn = smooth(0.505, 0.525, p) * (1 - smooth(0.79, 0.81, p));
    headMat.emissiveIntensity = 0.15 + lightsOn * 3.2;
    beams.forEach((b) => (b.intensity = lightsOn * 260));
    beamGlowMat.opacity = lightsOn * 0.22;
    const braking = smooth(0.735, 0.75, p) * (1 - smooth(0.78, 0.8, p));
    tailMat.emissiveIntensity = 0.25 + lightsOn * 1.4 + braking * 2.5;
    // Unlock flash as the driver arrives, and again when parked at home
    const flash = (from: number, to: number) => (p > from && p < to ? (Math.sin(((p - from) / (to - from)) * Math.PI * 4) > 0 ? 1 : 0) : 0);
    indMat.emissiveIntensity = Math.max(flash(0.497, 0.512), flash(0.8, 0.815)) * 3;
    cabinGlow.emissiveIntensity = smooth(0.5, 0.52, p) * (1 - smooth(0.8, 0.83, p)) * 0.025;

    // Booking pulse (s3)
    const pulseWin = smooth(0.255, 0.275, p) * (1 - smooth(0.37, 0.4, p));
    rings.forEach((r, i) => {
      const t = (((p - 0.255) / 0.045 + i / 3) % 1 + 1) % 1;
      r.scale.setScalar(0.6 + t * 5);
      r.position.y = 1.6 + t * 2.2;
      ringMat[i].opacity = pulseWin * (1 - t) * 0.9;
    });

    // Route on the road: draws during s3, stays ahead of the car while driving, fades at home
    const draw = smooth(0.29, 0.39, p);
    const behind = clamp01((u - U_START) / (U_HOME - U_START));
    const segTotal = ROUTE_SEGS * 2;
    const startSeg = Math.floor(behind * segTotal);
    const endSeg = Math.floor(draw * segTotal);
    route.geometry.setDrawRange(startSeg * perSeg, Math.max(0, endSeg - startSeg) * perSeg);
    routeMat.opacity = smooth(0.29, 0.3, p) * (1 - smooth(0.76, 0.79, p)) * 0.95;

    // Driver walks up the pavement to the driver's door (right-hand drive), then gets in
    const walkT = smooth(0.405, 0.5, p);
    const startF = frameAt(U_START);
    const pathLocal: [number, number][] = [
      [-7.0, 26],
      [-7.0, 4.2],
      [-2.4, 3.3],
      [-2.9, 0.3],
    ]; // (lat, ahead) relative to the road at the car's start
    const seg = Math.min(pathLocal.length - 2, Math.floor(walkT * (pathLocal.length - 1)));
    const segT = walkT * (pathLocal.length - 1) - seg;
    const [la, aa] = pathLocal[seg];
    const [lb, ab] = pathLocal[seg + 1];
    const dLat = lerp(la, lb, segT);
    const dAhead = lerp(aa, ab, segT);
    driver.position.copy(startF.pt).addScaledVector(startF.right, dLat).addScaledVector(startF.fwd, dAhead);
    driver.position.y = 0.16 * smooth(5.4, 5.6, -dLat); // on the kerb
    const dir = new THREE.Vector3().subVectors(
      startF.pt.clone().addScaledVector(startF.right, lb).addScaledVector(startF.fwd, ab),
      startF.pt.clone().addScaledVector(startF.right, la).addScaledVector(startF.fwd, aa),
    );
    driver.rotation.y = Math.atan2(dir.x, dir.z);
    const stride = Math.sin(walkT * 46) * 0.55 * (1 - smooth(0.49, 0.5, p));
    legL.rotation.x = stride;
    legR.rotation.x = -stride;
    armL.rotation.x = -stride * 0.8;
    armR.rotation.x = stride * 0.8;
    const driverVis = smooth(0.4, 0.415, p) * (1 - smooth(0.515, 0.53, p));
    driver.visible = driverVis > 0.01;
    driverMats.forEach((m) => (m.opacity = driverVis));

    // Home
    porchLight.intensity = smooth(0.72, 0.79, p) * 60;

    // Keys in camera space
    const keyVis = smooth(0.125, 0.16, p) * (1 - smooth(0.225, 0.255, p)) + smooth(0.795, 0.82, p) * (1 - smooth(0.85, 0.875, p));
    // Scale, not .visible: hiding the group would hide its light and force a shader rebuild.
    keys.scale.setScalar(Math.max(keyVis, 0.0001));
    const aspect = viewW / viewH;
    keys.position.set(aspect > 1 ? 0.34 : 0.12, aspect > 1 ? -0.1 : -0.28, -1.15);
    keys.rotation.set(0.25 + Math.sin(p * 40) * 0.12, p * 9, Math.sin(p * 30) * 0.15);
    keyLight.intensity = keyVis * 1.6;

    // Plane over the hills (s7)
    const planeT = smooth(0.85, 0.95, p);
    planeMat.opacity = smooth(0.85, 0.87, p) * (1 - smooth(0.94, 0.96, p)) * (Math.sin(p * 900) > -0.2 ? 1 : 0.35);
    plane.position.copy(at(U_HOME, lerp(-260, 220, planeT), 120 + planeT * 20, 260));

    // Sky: night -> dawn on launch day
    const dawnK = smooth(0.9, 1, p);
    skyUniforms.top.value.copy(night.top).lerp(dawn.top, dawnK);
    skyUniforms.horizon.value.copy(night.horizon).lerp(dawn.horizon, dawnK);
    skyUniforms.sunAmt.value = dawnK;
    starMat.opacity = 1 - dawnK * 0.95;
    moonMat.opacity = 1 - dawnK;
    hemi.intensity = 1.4 + dawnK * 0.9;
    hemi.color.set('#5a70ad').lerp(tmpC.set('#ffc9a0'), dawnK);
    haloMat.opacity = 1 - dawnK * 0.5;
    poolMat.opacity = 0.5 * (1 - dawnK * 0.6);
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(night.fog).lerp(dawn.fog, dawnK);
    fog.far = lerp(280, 1250, smooth(0.84, 0.9, p));
    fog.near = lerp(30, 160, smooth(0.84, 0.9, p));
    renderer.toneMappingExposure = 1.05 + dawnK * 0.2;

    // Camera
    cameraAt(p);
    const carFrame = { right: new THREE.Vector3(-Math.cos(car.rotation.y), 0, Math.sin(car.rotation.y)).multiplyScalar(-1), fwd: new THREE.Vector3(-Math.sin(car.rotation.y), 0, -Math.cos(car.rotation.y)) };
    // Follow the car while it drives; otherwise use its (still) frame
    camera.position.copy(carPos).addScaledVector(carFrame.right, camLocal.x).addScaledVector(carFrame.fwd, -camLocal.z);
    camera.position.y = carPos.y + camLocal.y;
    // Keyframe z is "back" for the camera and its negative ("ahead") for the look target: -12 looks 12 m ahead.
    const look = carPos.clone().addScaledVector(carFrame.right, lookLocal.x).addScaledVector(carFrame.fwd, -lookLocal.z);
    look.y = carPos.y + lookLocal.y;
    camera.lookAt(look);

    sky.position.copy(camera.position);
    stars.position.copy(camera.position);
    moon.position.copy(camera.position).addScaledVector(MOON_DIR, 1300);

    renderer.render(scene, camera);
  }

  function resize(width: number, height: number, dpr: number) {
    viewW = Math.max(1, width);
    viewH = Math.max(1, height);
    renderer.setPixelRatio(dpr);
    renderer.setSize(viewW, viewH, false);
    const aspect = viewW / viewH;
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 62 : 42;
    // Keep the subject clear of the text: right of centre on wide screens, lower on tall ones.
    if (aspect >= 1) camera.setViewOffset(viewW, viewH, -viewW * 0.17, 0, viewW, viewH);
    else camera.setViewOffset(viewW, viewH, 0, -viewH * 0.16, viewW, viewH);
    camera.updateProjectionMatrix();
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
    scene.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
    renderer.dispose();
  }

  resize(canvas.clientWidth || 1280, canvas.clientHeight || 720, Math.min(window.devicePixelRatio || 1, 2));
  return { render, resize, dispose, renderer };
}
