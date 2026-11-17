// Procedural low-poly vehicles, built from primitives (no external models).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const SHAPES = {
  //        length width bodyH  cabinLen cabinH cabinOffset wheelR  roofSign
  sedan:    { L: 4.5, W: 1.85, H: 0.72, cL: 2.3, cH: 0.62, cO: -0.15, r: 0.36, gap: 0.30 },
  wagon:    { L: 4.7, W: 1.85, H: 0.78, cL: 2.9, cH: 0.68, cO: -0.35, r: 0.37, gap: 0.30 },
  fastback: { L: 4.7, W: 1.9,  H: 0.66, cL: 2.6, cH: 0.58, cO: -0.25, r: 0.38, gap: 0.26 },
  suv:      { L: 4.8, W: 2.0,  H: 0.95, cL: 2.9, cH: 0.75, cO: -0.30, r: 0.44, gap: 0.38 },
  van:      { L: 5.2, W: 2.0,  H: 1.05, cL: 4.1, cH: 0.95, cO: -0.45, r: 0.40, gap: 0.30 },
  luxvan:   { L: 5.4, W: 2.0,  H: 1.05, cL: 4.3, cH: 0.95, cO: -0.45, r: 0.42, gap: 0.30 },
};

let signTexture;
function makeSignTexture() {
  if (signTexture) return signTexture;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffc21a'; g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#111'; g.font = 'bold 40px Sora, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('TAXI', 128, 34);
  signTexture = new THREE.CanvasTexture(c);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  return signTexture;
}

export function makeCar({ shape = 'sedan', color = 0xffc21a, sign = true, lights = true } = {}) {
  const s = SHAPES[shape] || SHAPES.sedan;
  const car = new THREE.Group();
  car.userData.wheels = [];

  const paint = new THREE.MeshPhysicalMaterial({
    color, metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0b1220, metalness: 0.2, roughness: 0.05, transmission: 0, clearcoat: 1, opacity: 0.92, transparent: true,
  });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xcfd6de, metalness: 1, roughness: 0.2 });

  const baseY = s.r + s.gap * 0.4;

  // Body
  const body = new THREE.Mesh(new RoundedBoxGeometry(s.L, s.H, s.W, 4, 0.22), paint);
  body.position.y = baseY + s.H / 2;
  car.add(body);

  // Lower skirt
  const skirt = new THREE.Mesh(new RoundedBoxGeometry(s.L * 0.98, 0.2, s.W * 1.01, 2, 0.08), dark);
  skirt.position.y = baseY + 0.1;
  car.add(skirt);

  // Cabin (glass) + roof
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(s.cL, s.cH, s.W * 0.88, 4, 0.2), glass);
  cabin.position.set(s.cO, baseY + s.H + s.cH / 2 - 0.05, 0);
  car.add(cabin);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(s.cL * 0.9, 0.08, s.W * 0.86, 2, 0.04), paint);
  roof.position.set(s.cO, baseY + s.H + s.cH - 0.04, 0);
  car.add(roof);

  // Pillars (B-pillars) for a less "bubble" look
  const pillarGeo = new THREE.BoxGeometry(0.1, s.cH * 0.9, s.W * 0.9);
  const nPillars = shape === 'van' || shape === 'luxvan' ? 3 : 1;
  for (let i = 0; i < nPillars; i++) {
    const p = new THREE.Mesh(pillarGeo, paint);
    const t = (i + 1) / (nPillars + 1);
    p.position.set(s.cO - s.cL / 2 + s.cL * t, cabin.position.y, 0);
    car.add(p);
  }

  // Wheels
  const tireGeo = new THREE.CylinderGeometry(s.r, s.r, 0.28, 24);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(s.r * 0.62, s.r * 0.62, 0.3, 12);
  rimGeo.rotateX(Math.PI / 2);
  const wx = s.L / 2 - s.r - 0.35;
  for (const [x, z] of [[wx, 1], [wx, -1], [-wx, 1], [-wx, -1]]) {
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tireGeo, dark));
    const rim = new THREE.Mesh(rimGeo, chrome);
    w.add(rim);
    // spokes so rotation is visible
    for (let k = 0; k < 5; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(s.r * 1.1, 0.06, 0.32), dark);
      sp.rotation.z = (k / 5) * Math.PI;
      w.add(sp);
    }
    w.position.set(x, s.r, z * (s.W / 2 - 0.08));
    car.add(w);
    car.userData.wheels.push(w);
  }

  // Lights
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: lights ? 3 : 0.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: lights ? 2.2 : 0.4 });
  for (const z of [1, -1]) {
    const h = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.14, 0.42, 2, 0.03), headMat);
    h.position.set(s.L / 2 - 0.02, baseY + s.H * 0.68, z * (s.W / 2 - 0.35));
    car.add(h);
    const t = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.12, 0.5, 2, 0.03), tailMat);
    t.position.set(-s.L / 2 + 0.02, baseY + s.H * 0.72, z * (s.W / 2 - 0.32));
    car.add(t);
  }
  // Light bar across rear (modern look)
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, s.W * 0.7), tailMat);
  bar.position.set(-s.L / 2 + 0.01, baseY + s.H * 0.72, 0);
  car.add(bar);

  // Grille
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.18, s.W * 0.42, 2, 0.03), dark);
  grille.position.set(s.L / 2 - 0.01, baseY + s.H * 0.45, 0);
  car.add(grille);

  // Mirrors
  for (const z of [1, -1]) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.14, 0.18, 2, 0.04), paint);
    m.position.set(s.cO + s.cL / 2 - 0.15, baseY + s.H + 0.06, z * (s.W / 2 + 0.06));
    car.add(m);
  }

  // Roof taxi sign
  if (sign) {
    const signMat = new THREE.MeshStandardMaterial({
      map: makeSignTexture(), emissive: 0xffc21a, emissiveMap: makeSignTexture(), emissiveIntensity: 1.6,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffc21a, emissive: 0xffaa00, emissiveIntensity: 1.2 });
    const geo = new THREE.BoxGeometry(0.75, 0.2, 0.3);
    const mats = [capMat, capMat, capMat, capMat, signMat, signMat]; // +x,-x,+y,-y,+z,-z
    // Text on the ±z faces, i.e. readable from both sides of the car
    const signMesh = new THREE.Mesh(geo, mats);
    signMesh.position.set(s.cO, roof.position.y + 0.14, 0);
    car.add(signMesh);
  }

  car.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  car.userData.size = s;
  return car;
}
