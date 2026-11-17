// Fixed full-page 3D background: a HallureDrop taxi cruising through a snowy Helsinki night.
// The camera flies between keyframes as the visitor scrolls.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeCar } from './car.js';

const canvas = document.getElementById('scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = matchMedia('(max-width: 760px)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !isSmall;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const NIGHT = new THREE.Color(0x070b18);
scene.background = NIGHT;
scene.fog = new THREE.Fog(NIGHT, 18, 95);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);

// ---------- Lights ----------
scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x1a1408, 0.55));
const moon = new THREE.DirectionalLight(0xb8c8ff, 1.1);
moon.position.set(-12, 22, 10);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
Object.assign(moon.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 60 });
scene.add(moon);

// ---------- Ground, road, snow banks ----------
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400),
  new THREE.MeshStandardMaterial({ color: 0xc9d3e6, roughness: 0.85 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 9),
  new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55, metalness: 0.1 })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0.01;
road.receiveShadow = true;
scene.add(road);

for (const z of [5.6, -5.6]) {
  const walk = new THREE.Mesh(
    new THREE.BoxGeometry(400, 0.18, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x5b6273, roughness: 0.9 })
  );
  walk.position.set(0, 0.09, z);
  walk.receiveShadow = true;
  scene.add(walk);
}

// Lane dashes (recycled)
const dashMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, emissive: 0x666666 });
const dashGeo = new THREE.BoxGeometry(2.2, 0.02, 0.16);
const dashes = [];
for (let i = 0; i < 40; i++) {
  const d = new THREE.Mesh(dashGeo, dashMat);
  d.position.set(-100 + i * 5, 0.02, 0);
  scene.add(d);
  dashes.push(d);
}
// Taxi lane (yellow) edge lines – static
for (const z of [4.3, -4.3]) {
  const l = new THREE.Mesh(new THREE.BoxGeometry(400, 0.02, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0x6a4a00 }));
  l.position.set(0, 0.02, z);
  scene.add(l);
}

// ---------- City blocks with lit windows ----------
function windowTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1424'; g.fillRect(0, 0, 128, 256);
  let r = seed;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let y = 8; y < 256; y += 18) {
    for (let x = 8; x < 128; x += 16) {
      const lit = rnd();
      g.fillStyle = lit > 0.55 ? (lit > 0.9 ? '#ffd27a' : '#f6b85a') : lit > 0.45 ? '#7fa6ff' : '#1a2135';
      g.fillRect(x, y, 9, 11);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const facadeMats = [11, 47, 83, 129].map((s, i) => {
  const tex = windowTexture(s);
  return new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5,
    color: [0x9aa3b8, 0xc2b59b, 0x8d97a8, 0xb2a48c][i], roughness: 0.8,
  });
});
const roofMat = new THREE.MeshStandardMaterial({ color: 0xe6edf7, roughness: 0.9 }); // snowy roofs
const buildings = [];
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (const side of [1, -1]) {
  let x = -100;
  while (x < 100) {
    const w = 5 + rnd() * 6;
    const h = 5 + rnd() * 14;
    const d = 6 + rnd() * 5;
    const mat = facadeMats[Math.floor(rnd() * facadeMats.length)].clone();
    mat.map = mat.map.clone(); mat.map.needsUpdate = true;
    mat.map.repeat.set(w / 6, h / 12);
    mat.emissiveMap = mat.map;
    const geo = new THREE.BoxGeometry(w, h, d);
    const b = new THREE.Group();
    const m = new THREE.Mesh(geo, [mat, mat, roofMat, roofMat, mat, mat]);
    m.position.y = h / 2;
    m.castShadow = m.receiveShadow = true;
    b.add(m);
    b.position.set(x + w / 2, 0, side * (8 + d / 2 + rnd() * 2));
    scene.add(b);
    buildings.push(b);
    x += w + 0.6 + rnd() * 1.5;
  }
}

// Cathedral-like landmark (white dome + green cupola) as a nod to Senate Square
const landmark = new THREE.Group();
{
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6, emissive: 0x30302a });
  const green = new THREE.MeshStandardMaterial({ color: 0x5f9c8a, roughness: 0.5, emissive: 0x0d2a22 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 14), white); base.position.y = 4.5;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 4, 24), white); drum.position.y = 11;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), green); dome.position.y = 13;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.6, 12), white); lantern.position.y = 17.2;
  landmark.add(base, drum, dome, lantern);
  for (const [x, z] of [[6, 6], [6, -6], [-6, 6], [-6, -6]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3, 16), white); t.position.set(x, 10.5, z);
    const c = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), green); c.position.set(x, 12, z);
    landmark.add(t, c);
  }
  // floodlights
  const flood = new THREE.PointLight(0xfff0d0, 60, 40, 1.6);
  flood.position.set(0, 4, 14);
  landmark.add(flood);
  landmark.position.set(40, 0, -32);
  scene.add(landmark);
}

// Street lamps (recycled)
const lamps = [];
const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.6, roughness: 0.4 });
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd08a, emissiveIntensity: 4 });
for (let i = 0; i < 10; i++) {
  for (const side of [1, -1]) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 8), poleMat); pole.position.y = 2.5;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.2), poleMat); arm.position.set(0, 4.95, -side * 0.55);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), bulbMat); bulb.position.set(0, 4.88, -side * 1.05);
    g.add(pole, arm, bulb);
    g.position.set(-100 + i * 20 + (side > 0 ? 0 : 10), 0, side * 5.2);
    scene.add(g);
    lamps.push(g);
  }
}
// A few moving point lights that follow lamp positions near the car
const lampLights = [0, 1, 2].map(() => {
  const l = new THREE.PointLight(0xffc98a, 18, 14, 1.8);
  scene.add(l);
  return l;
});

// ---------- The taxi ----------
const taxi = makeCar({ shape: 'sedan', color: 0xffc21a });
scene.add(taxi);
const head = new THREE.SpotLight(0xfff1d6, 120, 40, 0.5, 0.6, 1.4);
head.position.set(2.2, 0.9, 0);
head.target.position.set(14, 0, 0);
taxi.add(head, head.target);

// ---------- Airplane (Helsinki-Vantaa approach) ----------
const plane = new THREE.Group();
{
  const white = new THREE.MeshStandardMaterial({ color: 0xe8ecf3, roughness: 0.4, metalness: 0.3 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x1d3f8f });
  const fus = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 9, 6, 16), white); fus.rotation.z = Math.PI / 2;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.15, 12), white); wing.position.x = 0.4;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, 0.15), blue); tail.position.set(-4.8, 1.4, 0);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 4), white); stab.position.set(-4.8, 0.3, 0);
  plane.add(fus, wing, tail, stab);
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
  const grn = new THREE.Mesh(new THREE.SphereGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0x2aff6a }));
  red.position.set(0.4, 0, -6); grn.position.set(0.4, 0, 6);
  plane.add(red, grn);
  plane.userData.blink = [red, grn];
  plane.scale.setScalar(1.1);
  scene.add(plane);
}

// ---------- Snow + stars ----------
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
const SNOW = isSmall ? 1500 : 3500;
const snowGeo = new THREE.BufferGeometry();
const snowPos = new Float32Array(SNOW * 3);
for (let i = 0; i < SNOW; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 80;
  snowPos[i * 3 + 1] = Math.random() * 30;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 50;
}
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({
  size: 0.16, map: dotTexture(), transparent: true, depthWrite: false, color: 0xffffff, opacity: 0.9,
}));
scene.add(snow);

const starGeo = new THREE.BufferGeometry();
const starPos = new Float32Array(1200 * 3);
for (let i = 0; i < 1200; i++) {
  const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.45;
  starPos[i * 3] = 300 * Math.sin(ph) * Math.cos(th);
  starPos[i * 3 + 1] = 300 * Math.cos(ph);
  starPos[i * 3 + 2] = 300 * Math.sin(ph) * Math.sin(th);
}
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.2, color: 0xcfe0ff, map: dotTexture(), transparent: true, fog: false, depthWrite: false }));
scene.add(stars);

// Aurora ribbon in the sky
const aurora = new THREE.Mesh(
  new THREE.PlaneGeometry(260, 60, 120, 1),
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `uniform float uTime; varying vec2 vUv;
      void main(){ vUv=uv; vec3 p=position; p.z += sin(p.x*0.04+uTime*0.3)*14.0; p.y += sin(p.x*0.02+uTime*0.2)*6.0;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);} `,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){ float band = smoothstep(0.0,0.35,vUv.y)*smoothstep(1.0,0.4,vUv.y);
      float flick = 0.6+0.4*sin(vUv.x*40.0+uTime*1.3)*sin(vUv.x*13.0-uTime*0.7);
      vec3 col = mix(vec3(0.1,0.95,0.6), vec3(0.45,0.3,1.0), vUv.y);
      gl_FragColor = vec4(col, band*flick*0.35); }`,
  })
);
aurora.position.set(20, 70, -170);
aurora.rotation.x = 0.25;
scene.add(aurora);

// ---------- Post-processing ----------
let composer = null;
if (!isSmall) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.6, 0.82));
  composer.addPass(new OutputPass());
}

// ---------- Camera keyframes driven by scroll ----------
const KEYS = [
  { p: [8.5, 2.4, 9.5],  t: [-3.2, 1.3, -1.5] }, // hero: front 3/4, car on the right
  { p: [-1.5, 1.3, 7.5], t: [0.5, 0.9, 0] },   // side profile
  { p: [-10, 9, 12],     t: [6, 3, 0] },       // high: watching the plane
  { p: [-8, 2.2, -5.5],  t: [1.5, 1, 0] },     // rear 3/4
  { p: [14, 6, -9],      t: [20, 6, -20] },    // landmark view
  { p: [0.1, 22, 0.1],   t: [0, 0, 0] },       // aerial
];
const vA = new THREE.Vector3(), vB = new THREE.Vector3();
let camPos = new THREE.Vector3(...KEYS[0].p), camTgt = new THREE.Vector3(...KEYS[0].t);
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = (e.clientY / innerHeight) * 2 - 1;
});
function scrollFrac() {
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
const ease = (x) => x * x * (3 - 2 * x);
function keyAt(f) {
  const n = KEYS.length - 1;
  const x = f * n;
  const i = Math.min(n - 1, Math.floor(x));
  const t = ease(x - i);
  vA.fromArray(KEYS[i].p).lerp(vB.fromArray(KEYS[i + 1].p), t);
  const pos = vA.clone();
  vA.fromArray(KEYS[i].t).lerp(vB.fromArray(KEYS[i + 1].t), t);
  return [pos, vA.clone()];
}

// ---------- Resize ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer?.setSize(w, h);
  camera.aspect = w / h;
  camera.fov = w < 700 ? 58 : 42;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- Loop ----------
const clock = new THREE.Clock();
let speed = reduceMotion ? 3 : 14; // world units per second
let boost = 0;
window.addEventListener('hd:boost', () => { boost = 1; });
let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;

  boost = Math.max(0, boost - dt * 0.6);
  const v = speed * (1 + boost * 2.5);
  const dx = v * dt;

  for (const d of dashes) { d.position.x -= dx; if (d.position.x < -100) d.position.x += 200; }
  for (const b of buildings) { b.position.x -= dx; if (b.position.x < -105) b.position.x += 210; }
  for (const l of lamps) { l.position.x -= dx; if (l.position.x < -100) l.position.x += 200; }
  landmark.position.x -= dx * 0.35; if (landmark.position.x < -120) landmark.position.x += 240;

  // Point lights follow the 3 lamps closest to the car
  const near = lamps.slice().sort((a, b) => Math.abs(a.position.x) - Math.abs(b.position.x)).slice(0, 3);
  near.forEach((lp, i) => lampLights[i].position.set(lp.position.x, 4.6, lp.position.z * 0.75));

  // Wheels + subtle suspension bob
  for (const w of taxi.userData.wheels) w.rotation.z -= dx / taxi.userData.size.r;
  taxi.position.y = Math.sin(time * 9) * 0.012;
  taxi.rotation.x = Math.sin(time * 1.7) * 0.004;

  // Snow falls and streams past
  const p = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW; i++) {
    p[i * 3 + 1] -= dt * (1.2 + (i % 7) * 0.15);
    p[i * 3] -= dx * 0.9 + Math.sin(time + i) * 0.01;
    if (p[i * 3 + 1] < 0) p[i * 3 + 1] += 30;
    if (p[i * 3] < -40) p[i * 3] += 80;
  }
  snowGeo.attributes.position.needsUpdate = true;

  // Plane loop: crosses the sky every ~16s
  const pt = (time % 16) / 16;
  plane.position.set(-90 + pt * 200, 16 + pt * 10, -14);
  plane.rotation.z = 0.12;
  const blinkOn = (time * 1.5) % 1 < 0.2;
  plane.userData.blink.forEach((b) => (b.visible = blinkOn));

  aurora.material.uniforms.uTime.value = time;

  // Camera
  const [kp, kt] = keyAt(scrollFrac());
  kp.x += mouse.x * 0.6; kp.y += -mouse.y * 0.3;
  camPos.lerp(kp, 0.06);
  camTgt.lerp(kt, 0.06);
  camera.position.copy(camPos);
  camera.lookAt(camTgt);

  composer ? composer.render() : renderer.render(scene, camera);
}
tick();
document.documentElement.classList.add('scene-ready');
