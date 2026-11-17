// Interactive 3D showroom for the 7 vehicle categories.
import * as THREE from 'three';
import { makeCar } from './car.js';
import { VEHICLES, eur } from './data.js';

const canvas = document.getElementById('fleet-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(8.5, 3.6, 8.5);

scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x20180a, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(5, 9, 6);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
scene.add(key);
const rim = new THREE.DirectionalLight(0xffc21a, 1.2);
rim.position.set(-6, 3, -6);
scene.add(rim);
const fill = new THREE.PointLight(0x6f8cff, 20, 20);
fill.position.set(-4, 2, 5);
scene.add(fill);

// Turntable
const table = new THREE.Group();
scene.add(table);
const disc = new THREE.Mesh(
  new THREE.CylinderGeometry(3.6, 3.7, 0.18, 64),
  new THREE.MeshStandardMaterial({ color: 0x141824, metalness: 0.4, roughness: 0.45 })
);
disc.position.y = -0.09;
disc.receiveShadow = true;
table.add(disc);
const ring = new THREE.Mesh(
  new THREE.TorusGeometry(3.65, 0.03, 8, 96),
  new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffc21a, emissiveIntensity: 2 })
);
ring.rotation.x = Math.PI / 2;
table.add(ring);

let current = null;
let target = null;
let swapT = 1;

function show(id) {
  const v = VEHICLES.find((x) => x.id === id) || VEHICLES[0];
  target = makeCar({ shape: v.shape, color: v.color, sign: true, lights: true });
  target.scale.setScalar(0.001);
  table.add(target);
  swapT = 0;
  updatePanel(v);
}

function updatePanel(v) {
  const $ = (s) => document.querySelector(s);
  $('#fleet-name').textContent = v.name;
  $('#fleet-model').textContent = v.model;
  $('#fleet-desc').textContent = v.desc;
  $('#fleet-pax').textContent = v.pax;
  $('#fleet-bags').textContent = v.bags;
  $('#fleet-hand').textContent = v.hand;
  $('#fleet-t1').textContent = eur(v.tiers[0]) + ' / km';
  $('#fleet-t2').textContent = eur(v.tiers[1]) + ' / km';
  $('#fleet-t3').textContent = eur(v.tiers[2]) + ' / km';
  $('#fleet-min').textContent = eur(v.min);
  $('#fleet-air').textContent = eur(v.airport);
  $('#fleet-hour').textContent = eur(v.hourly) + ' / h';
  $('#fleet-book').dataset.vehicle = v.id;
  document.querySelectorAll('.fleet-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.id === v.id)));
}

// Drag to rotate
let dragging = false, lastX = 0, spinVel = 0.25, userRot = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const d = (e.clientX - lastX) * 0.01;
  userRot += d; spinVel = d * 30; lastX = e.clientX;
});
canvas.addEventListener('pointerup', () => { dragging = false; });

function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.position.setLength(r.width < 520 ? 17 : 14.5);
  camera.lookAt(0, 0.7, 0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);

let inView = false;
new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { rootMargin: '100px' }).observe(canvas);

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!inView) return;
  if (!dragging) { spinVel += (0.25 - spinVel) * 0.03; userRot += spinVel * dt; }
  table.rotation.y = userRot;

  if (swapT < 1) {
    swapT = Math.min(1, swapT + dt * 2.2);
    const e = 1 - Math.pow(1 - swapT, 3);
    if (current) {
      current.scale.setScalar(Math.max(0.001, 1 - e));
      current.position.y = e * 0.6;
    }
    target.scale.setScalar(Math.max(0.001, e));
    target.position.y = (1 - e) * -0.4;
    if (swapT === 1) {
      if (current) {
        table.remove(current);
        current.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } });
      }
      current = target; target = null;
    }
  }
  renderer.render(scene, camera);
}

// Tabs
const tabs = document.getElementById('fleet-tabs');
tabs.innerHTML = VEHICLES.map((v) =>
  `<button class="fleet-tab" role="tab" data-id="${v.id}" aria-selected="false">${v.name}</button>`).join('');
tabs.addEventListener('click', (e) => {
  const b = e.target.closest('.fleet-tab');
  if (b && swapT >= 1) show(b.dataset.id);
});

resize();
show('eco');
tick();
