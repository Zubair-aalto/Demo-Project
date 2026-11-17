// 3D route scene: Helsinki Airport (HEL) -> Helsinki city centre, rendered as a premium night "map".
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const canvas = document.getElementById('route-canvas');
if (canvas) init();

function init() {
  const wrap = canvas.parentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07080c, 24, 60);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0x9fb0d8, 0x0a0806, 0.6));
  const key = new THREE.DirectionalLight(0xffe6b8, 1.2);
  key.position.set(-6, 10, 4);
  scene.add(key);

  const GOLD = new THREE.Color(0xd9b46b);
  const GOLD_HI = new THREE.Color(0xf6e2ab);

  // --- Dot-grid ground (shader) ---
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: { uColor: { value: GOLD } },
      vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform vec3 uColor; varying vec2 vP;
        void main(){
          vec2 g = abs(fract(vP*1.6) - 0.5);
          float d = 1.0 - smoothstep(0.03, 0.06, length(g));
          float fade = 1.0 - smoothstep(4.0, 17.0, length(vP));
          gl_FragColor = vec4(uColor, d * fade * 0.5);
        }`,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Sea to the south of the city centre (Helsinki sits on a peninsula)
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `varying vec2 vU; void main(){ float r = length(vU-0.5)*2.0; gl_FragColor = vec4(0.12,0.2,0.36, (1.0-smoothstep(0.5,1.0,r))*0.35); }`,
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(2, 0.01, 17);
  scene.add(sea);

  // --- Key points ---
  const HEL = new THREE.Vector3(-2.6, 0, -7.2);
  const CITY = new THREE.Vector3(1.4, 0, 5.4);
  const curve = new THREE.CatmullRomCurve3([
    HEL,
    new THREE.Vector3(-2.2, 0, -4.2),
    new THREE.Vector3(-0.6, 0, -1.6),
    new THREE.Vector3(-0.3, 0, 1.2),
    new THREE.Vector3(0.6, 0, 3.6),
    CITY,
  ].map((p) => p.clone().setY(0.06)));

  // Route tube with flowing light
  const routeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uA: { value: GOLD }, uB: { value: GOLD_HI }, uProg: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uProg; varying vec2 vUv;
      void main(){
        if (vUv.x > uProg) discard;
        float flow = smoothstep(0.75, 1.0, fract(vUv.x*6.0 - uTime*0.6));
        vec3 c = mix(uA, uB, flow);
        gl_FragColor = vec4(c * (0.55 + flow*1.4), 0.9);
      }`,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.07, 10, false), routeMat);
  scene.add(tube);
  // soft glow underlay
  const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 200, 0.22, 10, false),
    new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(glow);

  // Travelling car light
  const car = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfff4d6 }));
  const carLight = new THREE.PointLight(0xffd99a, 6, 4, 1.5);
  car.add(carLight);
  scene.add(car);

  // --- Pins: light beams + pulsing rings ---
  function pin(pos) {
    const g = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.18, 3.2, 24, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        uniforms: { uC: { value: GOLD_HI } },
        vertexShader: `varying float vY; void main(){ vY = uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 uC; varying float vY; void main(){ gl_FragColor = vec4(uC, pow(1.0-vY, 2.0)*0.22); }`,
      })
    );
    beam.position.y = 1.6;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), new THREE.MeshBasicMaterial({ color: GOLD_HI }));
    dot.position.y = 0.16;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.36, 48),
      new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(beam, dot, ring);
    g.position.copy(pos);
    g.userData.ring = ring;
    scene.add(g);
    return g;
  }
  const pinHel = pin(HEL);
  const pinCity = pin(CITY);

  // --- City centre: instanced towers with lit tops ---
  const N = 150;
  const towerGeo = new THREE.BoxGeometry(1, 1, 1);
  towerGeo.translate(0, 0.5, 0);
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a1c25, roughness: 0.4, metalness: 0.6, emissive: 0x6b4a14, emissiveIntensity: 0.9 });
  const towers = new THREE.InstancedMesh(towerGeo, towerMat, N);
  const m = new THREE.Matrix4();
  const col = new THREE.Color();
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.7) * 3.4;
    const x = CITY.x + Math.cos(a) * r, z = CITY.z + Math.sin(a) * r * 0.75 - 0.6;
    if (Math.hypot(x - CITY.x, z - CITY.z) < 0.55) { towers.setMatrixAt(i, m.makeScale(0, 0, 0)); continue; }
    const h = 0.15 + rnd() * (1.1 - r * 0.22);
    m.makeScale(0.22 + rnd() * 0.2, Math.max(0.1, h), 0.22 + rnd() * 0.2).setPosition(x, 0, z);
    towers.setMatrixAt(i, m);
    col.setHSL(0.11, 0.5, 0.25 + rnd() * 0.35);
    towers.setColorAt(i, col);
  }
  scene.add(towers);

  // City "windows" twinkle: small points above towers
  const twGeo = new THREE.BufferGeometry();
  const twPos = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.6) * 3.6;
    twPos.set([CITY.x + Math.cos(a) * r, 0.05 + rnd() * 0.9, CITY.z + Math.sin(a) * r * 0.75 - 0.6], i * 3);
  }
  twGeo.setAttribute('position', new THREE.BufferAttribute(twPos, 3));
  const twinkle = new THREE.Points(twGeo, new THREE.PointsMaterial({ color: 0xffd58a, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(twinkle);

  // --- Airport: runways with approach lights ---
  const runwayMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.6 });
  const lightsGeo = new THREE.BufferGeometry();
  const lp = [];
  [[0.6, 0], [-0.4, 1.1]].forEach(([rot, off], k) => {
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.32), runwayMat);
    rw.rotation.set(-Math.PI / 2, 0, rot);
    rw.position.set(HEL.x - 0.4 + off, 0.02, HEL.z - 0.9 + k * 0.4);
    scene.add(rw);
    for (let i = -10; i <= 10; i++) {
      const t = i / 10 * 2.1;
      for (const s of [-0.18, 0.18]) {
        const lx = Math.cos(rot) * t - Math.sin(rot) * s, lz = -(Math.sin(rot) * t + Math.cos(rot) * s);
        lp.push(rw.position.x + lx, 0.05, rw.position.z + lz);
      }
    }
  });
  lightsGeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const runwayLights = new THREE.Points(lightsGeo, new THREE.PointsMaterial({ color: 0x9cc4ff, size: 0.06, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(runwayLights);

  // --- Post-processing glow ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.5, 0.32);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // --- Interaction: orbit by drag, parallax by hover ---
  let az = Math.PI - 0.45, el = 0.82, targetAz = az, dragging = false, lastX = 0, autoSpin = true;
  const hover = { x: 0, y: 0 };
  canvas.addEventListener('pointerdown', (e) => { dragging = true; autoSpin = false; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    hover.x = (e.clientX - r.left) / r.width - 0.5;
    hover.y = (e.clientY - r.top) / r.height - 0.5;
    if (dragging) { targetAz -= (e.clientX - lastX) * 0.006; lastX = e.clientX; }
  });
  canvas.addEventListener('pointerup', () => { dragging = false; setTimeout(() => (autoSpin = true), 2500); });

  const lblHel = document.getElementById('lbl-hel');
  const lblCity = document.getElementById('lbl-city');
  const v = new THREE.Vector3();
  function placeLabel(el, obj, h) {
    v.copy(obj.position).setY(h).project(camera);
    const r = canvas.getBoundingClientRect();
    el.style.left = `${(v.x * 0.5 + 0.5) * r.width}px`;
    el.style.top = `${(-v.y * 0.5 + 0.5) * r.height}px`;
    el.style.opacity = v.z < 1 ? 1 : 0;
  }

  function resize() {
    const r = wrap.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    composer.setSize(r.width, r.height);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap);
  resize();

  let inView = false, started = 0;
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView && !started) started = performance.now(); }, { threshold: 0.15 }).observe(wrap);

  const clock = new THREE.Clock();
  const center = new THREE.Vector3(-0.4, 0.6, -0.2);
  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!inView) return;
    const t = clock.elapsedTime;

    // Route draws itself in once, then a car light loops along it
    const prog = reduce ? 1 : Math.min(1, (performance.now() - started) / 2200);
    routeMat.uniforms.uProg.value = prog;
    routeMat.uniforms.uTime.value = t;
    const ct = ((t * 0.09) % 1);
    car.visible = prog >= 1;
    car.position.copy(curve.getPointAt(ct)).setY(0.14);

    for (const p of [pinHel, pinCity]) {
      const s = 1 + ((t * 0.8) % 1) * 2.2;
      p.userData.ring.scale.setScalar(s);
      p.userData.ring.material.opacity = 1 - ((t * 0.8) % 1);
    }
    twinkle.material.opacity = 0.7 + Math.sin(t * 3) * 0.2;
    runwayLights.material.opacity = 0.6 + (Math.sin(t * 6) > 0.6 ? 0.4 : 0);

    if (autoSpin && !reduce) targetAz = Math.PI - 0.45 + Math.sin(t * 0.12) * 0.5;
    az += (targetAz - az) * 0.08;
    const dist = 19.5;
    const elev = el - hover.y * 0.12;
    camera.position.set(
      center.x + Math.sin(az + hover.x * 0.25) * Math.cos(elev) * dist,
      center.y + Math.sin(elev) * dist,
      center.z + Math.cos(az + hover.x * 0.25) * Math.cos(elev) * dist
    );
    camera.lookAt(center);

    composer.render();
    placeLabel(lblHel, pinHel, 0.9);
    placeLabel(lblCity, pinCity, 1.6);
  }
  tick();
}
