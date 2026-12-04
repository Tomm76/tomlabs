// Tomlabs : objet 3D unique (les blocs du logo), dans un calque fixe.
// Il se pose dans chaque emplacement .slot et tourne d'une section à l'autre, comme sur ORYZO.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const slots = Array.from(document.querySelectorAll('.slot'));
if (slots.length) init();

function init() {
  const small = window.matchMedia('(max-width: 960px)').matches;
  const holder = document.createElement('div');
  holder.className = 'stage3d';
  holder.setAttribute('aria-hidden', 'true');
  document.body.prepend(holder);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  holder.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const FOV = 28;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  camera.position.set(0, 0, 30);

  // Lumière en haut à droite, contour chaud
  scene.add(new THREE.HemisphereLight(0xF3E9DA, 0x0E0D0C, 0.9));
  const key = new THREE.DirectionalLight(0xFFF0DD, 2.6);
  key.position.set(8, 10, 9);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xE0875A, 1.4);
  rim.position.set(-9, 3, -8);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9AA0B0, 0.25);
  fill.position.set(-6, -6, 6);
  scene.add(fill);

  const mat = (c, r = 0.82) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.0 });
  const round = (w, h, d, r = 0.06) => {
    // Bloc aux arêtes très légèrement adoucies
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 6 });
    g.translate(0, 0, -d / 2);
    return g;
  };

  // Blocs du logo : charbon, bordeaux, crème. Pas d'autre couleur.
  const defs = [
    { w: 4.0, h: 2.3, d: 0.7, c: 0x2A2825, p: [-1.0, 1.15, -0.4] },
    { w: 3.1, h: 3.4, d: 0.7, c: 0x691F2D, p: [0.85, -0.2, 0.5] },
    { w: 2.0, h: 1.7, d: 0.7, c: 0xE9DECE, p: [2.15, 1.95, -1.0] },
    { w: 2.6, h: 1.6, d: 0.7, c: 0x1D1D1B, p: [-1.75, -1.55, 1.1] },
    { w: 4.2, h: 0.32, d: 0.32, c: 0x691F2D, p: [0.2, -2.75, 1.7] },
  ];
  const obj = new THREE.Group();
  const inner = new THREE.Group();
  obj.add(inner);
  const meshes = defs.map((d, i) => {
    const m = new THREE.Mesh(round(d.w, d.h, d.d), mat(d.c, d.c === 0xE9DECE ? 0.9 : 0.78));
    m.userData = { home: new THREE.Vector3(...d.p), delay: i * 0.11 };
    inner.add(m);
    return m;
  });
  // Recentrer la composition
  const box = new THREE.Box3().setFromObject(inner);
  const ctr = box.getCenter(new THREE.Vector3());
  meshes.forEach((m) => m.userData.home.sub(ctr));
  const objSize = box.getSize(new THREE.Vector3());
  const objW = Math.max(objSize.x, objSize.y);
  scene.add(obj);

  // Poses par emplacement : data-rx / data-ry / data-rz en degrés
  const deg = (v, f) => (parseFloat(v ?? f) * Math.PI) / 180;
  const poses = slots.map((el) => ({
    el,
    rx: deg(el.dataset.rx, -12), ry: deg(el.dataset.ry, -24), rz: deg(el.dataset.rz, 0),
    spread: parseFloat(el.dataset.spread ?? 1),
  }));

  let vw = 1, vh = 1, unit = 1;
  const resize = () => {
    vw = window.innerWidth; vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    unit = (2 * camera.position.z * Math.tan((FOV * Math.PI) / 360)) / vh; // unités 3D par pixel au plan z = 0
  };
  resize();
  window.addEventListener('resize', resize);

  const pointer = { x: 0, y: 0 }, pSm = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / vw) * 2 - 1;
    pointer.y = (e.clientY / vh) * 2 - 1;
  }, { passive: true });

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Où doit être l'objet ? Entre deux emplacements, il reste au centre de l'écran et tourne.
  const state = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, spread: 1 };
  const target = { ...state };
  function compute() {
    const rects = poses.map((p) => p.el.getBoundingClientRect());
    const c = rects.map((r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, s: Math.min(r.width, r.height) }));
    const mid = vh / 2;
    const sy = window.scrollY;
    const maxS = Math.max(0, document.documentElement.scrollHeight - vh);
    // Défilement auquel chaque emplacement est « à sa place » (centré, ou au plus près si la page ne le permet pas)
    const anc = c.map((p) => clamp(sy + p.y - mid, 0, maxS));
    let i = 0;
    while (i < c.length - 1 && anc[i + 1] <= sy) i++;
    let a = i, b = i, t = 0;
    if (sy > anc[i] && i < c.length - 1) { b = i + 1; t = ease(clamp((sy - anc[a]) / Math.max(1, anc[b] - anc[a]), 0, 1)); }
    const A = poses[a], B = poses[b];
    target.x = lerp(c[a].x, c[b].x, t);
    target.y = lerp(c[a].y, c[b].y, t);
    target.s = lerp(c[a].s, c[b].s, t);
    target.rx = lerp(A.rx, B.rx, t);
    target.ry = lerp(A.ry, B.ry, t) + (a !== b ? Math.sin(t * Math.PI) * 0.9 : 0);
    target.rz = lerp(A.rz, B.rz, t);
    target.spread = lerp(A.spread, B.spread, t) + (a !== b ? Math.sin(t * Math.PI) * 0.35 : 0);
  }

  const start = performance.now();
  let first = true;
  function frame(now) {
    const tt = (now - start) / 1000;
    compute();
    if (first) { Object.assign(state, target); first = false; }
    const k = 0.09;
    for (const key of Object.keys(state)) state[key] += (target[key] - state[key]) * k;
    pSm.x += (pointer.x - pSm.x) * 0.05; pSm.y += (pointer.y - pSm.y) * 0.05;

    obj.position.set((state.x - vw / 2) * unit, -(state.y - vh / 2) * unit, 0);
    obj.scale.setScalar((state.s * 0.78 * unit) / objW);
    obj.rotation.set(state.rx + pSm.y * 0.12, state.ry + pSm.x * 0.2, state.rz + Math.sin(tt * 0.4) * 0.02);

    // Entrée : les blocs arrivent l'un après l'autre et s'écartent légèrement entre deux sections
    meshes.forEach((m, i) => {
      const e = 1 - Math.pow(1 - clamp((tt - 0.15 - m.userData.delay) / 1.4, 0, 1), 4);
      const h = m.userData.home;
      const sp = state.spread;
      m.position.set(h.x * sp, h.y * sp + (1 - e) * -3, h.z * sp * 1.8 + (1 - e) * -8);
      m.scale.setScalar(Math.max(e, 0.001));
      m.rotation.z = (1 - e) * (i % 2 ? 0.4 : -0.4);
    });
    renderer.render(scene, camera);
  }

  let raf = 0;
  const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });
  raf = requestAnimationFrame(loop);
  requestAnimationFrame(() => document.documentElement.classList.add('has-3d'));
}
