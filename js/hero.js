// Photo-real background: a real snowy Helsinki night photo with depth parallax,
// and a WebGL layer of 3D snowflakes falling in front of it.
import * as THREE from 'three';

const canvas = document.getElementById('scene');
const bg = document.querySelector('.photo-bg');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = matchMedia('(max-width: 760px)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.z = 10;

function flakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// Three depth layers -> real parallax and depth-of-field feel
const layers = [
  { n: isSmall ? 500 : 1100, size: 0.07, z: [-14, -4], speed: 0.5, opacity: 0.55 },
  { n: isSmall ? 260 : 600, size: 0.14, z: [-4, 3], speed: 0.9, opacity: 0.8 },
  { n: isSmall ? 30 : 70, size: 0.42, z: [3, 7], speed: 1.6, opacity: 0.5 },
  // warm city-light bokeh drifting slowly, far behind the flakes
  { n: isSmall ? 18 : 40, size: 1.6, z: [-12, -6], speed: 0.08, opacity: 0.22, color: 0xe9c47a },
].map((L) => {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(L.n * 3);
  const seed = new Float32Array(L.n);
  for (let i = 0; i < L.n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 34;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 22;
    pos[i * 3 + 2] = L.z[0] + Math.random() * (L.z[1] - L.z[0]);
    seed[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: L.size, map: flakeTexture(), transparent: true, depthWrite: false,
    opacity: L.opacity, color: L.color ?? 0xfff6e8,
    blending: L.color ? THREE.AdditiveBlending : THREE.NormalBlending,
  }));
  scene.add(pts);
  return { ...L, geo, seed, pts };
});

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = (e.clientY / innerHeight) * 2 - 1;
});

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
const clock = new THREE.Clock();
const speedK = reduceMotion ? 0.25 : 1;

function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  mouse.sx += (mouse.x - mouse.sx) * 0.05;
  mouse.sy += (mouse.y - mouse.sy) * 0.05;

  for (const L of layers) {
    const p = L.geo.attributes.position.array;
    for (let i = 0; i < L.n; i++) {
      const s = L.seed[i];
      p[i * 3 + 1] -= dt * L.speed * speedK * (0.7 + (s % 1) * 0.6);
      p[i * 3] += Math.sin(t * 0.8 + s) * dt * 0.25 * speedK;
      if (p[i * 3 + 1] < -11) { p[i * 3 + 1] = 11; p[i * 3] = (Math.random() - 0.5) * 34; }
    }
    L.geo.attributes.position.needsUpdate = true;
  }

  // Camera drifts with the mouse: near flakes move more than far ones (true parallax)
  camera.position.x = mouse.sx * 1.2;
  camera.position.y = -mouse.sy * 0.7;
  camera.lookAt(0, 0, -6);

  // Background photo: slow push-in on scroll + counter-parallax with the mouse
  if (bg) {
    const f = Math.min(1, scrollY / (document.documentElement.scrollHeight - innerHeight || 1));
    const scale = 1.08 + f * 0.12;
    bg.style.transform =
      `translate3d(${-mouse.sx * 14}px, ${-mouse.sy * 10 - f * 40}px, 0) scale(${scale})`;
  }
  renderer.render(scene, camera);
}
tick();
