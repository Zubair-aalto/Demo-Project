// Page UI: price tables, fare estimator, booking request, navigation, reveal effects.
import { VEHICLES, CONTACT, CHILD_SEAT, distanceFare, rateFor, eur } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- Price grids ----------
const icon = {
  pax: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 20v1M15 20v1"/></svg>',
  hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="9" width="12" height="11" rx="2"/><path d="M10 9V6h4v3"/></svg>',
};
function specRow(v, withHand = true) {
  return `<ul class="specs">
    <li>${icon.pax}<span>${v.pax}</span><em>passengers</em></li>
    <li>${icon.bag}<span>${v.bags}</span><em>large bags</em></li>
    ${withHand && v.hand ? `<li>${icon.hand}<span>${v.hand}</span><em>hand luggage</em></li>` : ''}
  </ul>`;
}
$('#airport-grid').innerHTML = VEHICLES.map((v) => `
  <article class="price-card tilt" data-vehicle="${v.id}">
    <header><h3>${v.name}</h3><p>${v.model}</p></header>
    ${specRow(v)}
    <div class="price"><strong>${eur(v.airport)}</strong><span>fixed · per car · incl. VAT</span></div>
    <button class="btn btn-ghost book-btn" data-mode="airport" data-vehicle="${v.id}">Book</button>
  </article>`).join('');
$('#tour-grid').innerHTML = VEHICLES.map((v) => `
  <article class="price-card tilt" data-vehicle="${v.id}">
    <header><h3>${v.name}</h3><p>${v.model}</p></header>
    ${specRow(v, false)}
    <div class="price"><strong>${eur(v.hourly)}<small>/hour</small></strong><span>2 hours: ${eur(v.hourly * 2)} · incl. VAT</span></div>
    <button class="btn btn-ghost book-btn" data-mode="tour" data-vehicle="${v.id}">Book</button>
  </article>`).join('');

// ---------- Fare estimator ----------
const form = $('#estimator');
const vSel = $('#est-vehicle');
vSel.innerHTML = VEHICLES.map((v) => `<option value="${v.id}">${v.name} — ${v.pax} pax, ${v.bags} bags</option>`).join('');

function state() {
  return {
    mode: $('input[name="mode"]:checked', form).value,
    v: VEHICLES.find((x) => x.id === vSel.value),
    km: +$('#est-km').value,
    hours: +$('#est-hours').value,
    seats: +$('#est-seats').value,
    ret: $('#est-return').checked,
  };
}
function compute(s) {
  const lines = [];
  let total = 0;
  if (s.mode === 'distance') {
    const fare = distanceFare(s.v, s.km);
    const rate = rateFor(s.v, s.km);
    lines.push([s.km <= 6 || fare === s.v.min ? `Minimum fare (${s.km} km)` : `${s.km} km × ${eur(rate)}/km`, fare]);
    total += fare;
    if (s.ret) { lines.push(['Return trip', fare]); total += fare; }
  } else if (s.mode === 'airport') {
    lines.push(['Airport → city centre, fixed price', s.v.airport]);
    total += s.v.airport;
  } else {
    lines.push([`${s.hours} h × ${eur(s.v.hourly)}/h`, s.hours * s.v.hourly]);
    total += s.hours * s.v.hourly;
  }
  if (s.seats) { lines.push([`${s.seats} child seat${s.seats > 1 ? 's' : ''} × €10`, s.seats * CHILD_SEAT]); total += s.seats * CHILD_SEAT; }
  return { lines, total };
}
let shown = 0;
function animateTotal(to) {
  const from = shown, t0 = performance.now();
  const el = $('#est-total');
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 450);
    const val = from + (to - from) * (1 - Math.pow(1 - k, 3));
    el.textContent = eur(Math.round(val * 100) / 100);
    if (k < 1) requestAnimationFrame(step); else { shown = to; el.textContent = eur(to); }
  };
  requestAnimationFrame(step);
}
function render() {
  const s = state();
  form.dataset.mode = s.mode;
  $('#est-km-out').textContent = `${s.km} km`;
  $('#est-hours-out').textContent = `${s.hours} hours`;
  $('#est-seats-out').textContent = s.seats;
  const tier = s.km <= 30 ? 'Up to 30 km' : s.km <= 80 ? '31–80 km' : 'Over 80 km';
  $('#est-tier').textContent = s.mode === 'distance' ? `Rate band: ${tier} · ${eur(rateFor(s.v, s.km))}/km for the whole trip` : '';
  const { lines, total } = compute(s);
  $('#est-lines').innerHTML = lines.map(([l, n]) => `<li><span>${l}</span><b>${eur(n)}</b></li>`).join('');
  animateTotal(total);
  window.dispatchEvent(new CustomEvent('hd:boost'));
}
form.addEventListener('input', render);
render();

// ---------- Booking request (WhatsApp / email) ----------
const dialog = $('#book-dialog');
function openBooking(mode, vehicleId) {
  if (mode) $(`input[name="mode"][value="${mode}"]`, form).checked = true;
  if (vehicleId) vSel.value = vehicleId;
  render();
  const s = state();
  $('#bk-summary').textContent = `${s.v.name} · ${{ distance: 'Ride by distance', airport: 'Airport transfer', tour: 'City tour' }[s.mode]} · est. ${eur(compute(s).total)}`;
  if (s.mode === 'airport') $('#bk-from').value ||= 'Helsinki Airport (HEL)';
  dialog.showModal();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.book-btn');
  if (!b) return;
  e.preventDefault();
  openBooking(b.dataset.mode, b.dataset.vehicle);
});
$('#bk-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

function bookingText() {
  const s = state();
  const f = Object.fromEntries(new FormData($('#book-form')));
  const kind = { distance: `Ride by distance (~${s.km} km${s.ret ? ', return' : ''})`, airport: 'Airport → city centre transfer', tour: `City tour, ${s.hours} hours` }[s.mode];
  return [
    'Hello HallureDrop, I would like to book a ride:',
    `• Service: ${kind}`,
    `• Vehicle: ${s.v.name}`,
    `• Date & time: ${f.date || '-'} ${f.time || ''}`,
    `• Pickup: ${f.from || '-'}`,
    `• Drop-off: ${f.to || '-'}`,
    f.flight ? `• Flight number: ${f.flight}` : null,
    `• Passengers: ${f.pax || '-'}${s.seats ? `, child seats: ${s.seats}` : ''}`,
    `• Name: ${f.name || '-'}`,
    `• Estimated fare: ${eur(compute(s).total)}`,
    f.notes ? `• Notes: ${f.notes}` : null,
  ].filter(Boolean).join('\n');
}
$('#bk-wa').addEventListener('click', (e) => {
  if (!$('#book-form').reportValidity()) { e.preventDefault(); return; }
  e.currentTarget.href = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(bookingText())}`;
});
$('#bk-mail').addEventListener('click', (e) => {
  if (!$('#book-form').reportValidity()) { e.preventDefault(); return; }
  e.currentTarget.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent('Booking request')}&body=${encodeURIComponent(bookingText())}`;
});
// Min date = today
const today = new Date();
$('#bk-date').min = today.toISOString().slice(0, 10);

// ---------- Nav ----------
const nav = $('.nav');
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 30);
  document.body.classList.toggle('past-hero', scrollY > innerHeight * 0.6);
  $('#progress').style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();
$('.nav-toggle').addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  $('.nav-toggle').setAttribute('aria-expanded', String(open));
});
$$('.nav-links a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('open')));

// Active section highlight
const links = new Map($$('.nav-links a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { links.forEach((a) => a.classList.remove('active')); links.get(e.target.id)?.classList.add('active'); }
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('section[id]').forEach((s) => sectionObserver.observe(s));

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
$$('.reveal').forEach((el) => io.observe(el));

// ---------- 3D tilt on cards ----------
if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest('.tilt');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(800px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(6px)`;
    card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
    card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
  });
  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest('.tilt');
    if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
  });
}

// Year
$('#year').textContent = new Date().getFullYear();
