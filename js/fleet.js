// 3D photo carousel of the 7 vehicle categories (CSS 3D transforms, drag / swipe / tabs / arrows).
import { VEHICLES, eur } from './data.js';

const $ = (s) => document.querySelector(s);
const ring = $('#fleet-ring');
const stage = $('#fleet-stage');
const N = VEHICLES.length;
const STEP = 360 / N;

ring.innerHTML = VEHICLES.map((v, i) => `
  <figure class="slide" data-i="${i}" style="--i:${i}">
    <div class="frame">
      <img src="${v.photo}" alt="${v.name} — ${v.model}" loading="${i < 2 ? 'eager' : 'lazy'}" draggable="false" />
      <figcaption><b>${v.name}</b><span>${v.model}</span></figcaption>
      <small class="credit">Photo: ${v.credit} / Unsplash</small>
    </div>
  </figure>`).join('');

const tabs = $('#fleet-tabs');
tabs.innerHTML = VEHICLES.map((v, i) =>
  `<button class="fleet-tab" role="tab" data-i="${i}" aria-selected="false">${v.name}</button>`).join('');

let rot = 0;        // current ring rotation (deg)
let target = 0;     // target rotation
let index = 0;

function radius() {
  const w = ring.querySelector('.slide').offsetWidth;
  return Math.round(w / 2 / Math.tan(Math.PI / N)) + 60;
}
function layout() {
  const r = radius();
  ring.style.setProperty('--r', `${r}px`);
}
new ResizeObserver(layout).observe(stage);
layout();

function select(i, spin = true) {
  index = ((i % N) + N) % N;
  if (spin) {
    // rotate the shortest way to the chosen slide
    const want = -index * STEP;
    let d = ((want - target) % 360 + 540) % 360 - 180;
    target += d;
  }
  const v = VEHICLES[index];
  $('#fleet-name').textContent = v.name;
  $('#fleet-model').textContent = v.model;
  $('#fleet-desc').textContent = v.desc;
  $('#fleet-pax').textContent = v.pax;
  $('#fleet-bags').textContent = v.bags;
  $('#fleet-hand').textContent = v.hand || '—';
  $('#fleet-count').textContent = `${String(index + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
  $('#fleet-t1').textContent = eur(v.tiers[0]) + ' / km';
  $('#fleet-t2').textContent = eur(v.tiers[1]) + ' / km';
  $('#fleet-t3').textContent = eur(v.tiers[2]) + ' / km';
  $('#fleet-min').textContent = eur(v.min);
  $('#fleet-air').textContent = eur(v.airport);
  $('#fleet-hour').textContent = eur(v.hourly) + ' / h';
  $('#fleet-book').dataset.vehicle = v.id;
  document.querySelectorAll('.fleet-tab').forEach((b) => b.setAttribute('aria-selected', String(+b.dataset.i === index)));
  ring.querySelectorAll('.slide').forEach((s) => s.classList.toggle('active', +s.dataset.i === index));
}

tabs.addEventListener('click', (e) => { const b = e.target.closest('.fleet-tab'); if (b) select(+b.dataset.i); });
ring.addEventListener('click', (e) => { const s = e.target.closest('.slide'); if (s && !moved) select(+s.dataset.i); });
$('#fleet-prev').addEventListener('click', () => select(index - 1));
$('#fleet-next').addEventListener('click', () => select(index + 1));
stage.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') select(index - 1);
  if (e.key === 'ArrowRight') select(index + 1);
});

// Drag / swipe to spin; snaps to the nearest car on release
let dragging = false, startX = 0, startRot = 0, moved = false;
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  dragging = true; moved = false; startX = e.clientX; startRot = target;
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 4) moved = true;
  target = startRot + dx * 0.25;
});
const end = () => {
  if (!dragging) return;
  dragging = false;
  const i = Math.round(-target / STEP);
  target = -i * STEP;
  select(i, false);
};
stage.addEventListener('pointerup', end);
stage.addEventListener('pointercancel', end);

// Smooth animation + gentle 3D tilt toward the pointer
let tiltX = 0, tiltY = 0, tx = 0, ty = 0;
stage.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect();
  tx = ((e.clientY - r.top) / r.height - 0.5) * -6;
  ty = ((e.clientX - r.left) / r.width - 0.5) * 8;
});
stage.addEventListener('pointerleave', () => { tx = ty = 0; });

function tick() {
  rot += (target - rot) * 0.12;
  tiltX += (tx - tiltX) * 0.08;
  tiltY += (ty - tiltY) * 0.08;
  ring.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(${tiltX - 6}deg) rotateY(${rot + tiltY}deg)`;
  requestAnimationFrame(tick);
}
select(0);
tick();
