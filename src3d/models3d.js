// Modelli 3D procedurali (nessun file esterno da scaricare): grappolo, acino, tino, botte.
// Si compila con: npm run build:3d  → vendor/models3d.js
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });

function cylBetween(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), 8), mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
const tag = (obj, part) => { obj.traverse((o) => { if (o.isMesh) o.userData.part = part; }); return obj; };

// ---------- Costruttori ----------
const BUILDERS = {
  grappolo(ctx) {
    const g = new THREE.Group();
    const berryMat = std(0x4b1d5e, { roughness: 0.25 });
    const stemMat = std(0x7a8a3c, { roughness: 0.8 });
    const woodMat = std(0x6b4a2f, { roughness: 0.9 });
    ctx.mats.acini = [berryMat]; ctx.mats.raspo = [stemMat]; ctx.mats.peduncolo = [woodMat];
    const berries = new THREE.Group(), rachis = new THREE.Group();
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const N = 64, top = 1.1, len = 2.5;
    for (let i = 0; i < N; i++) {
      const t = Math.pow(i / N, 0.85);
      const rmax = 0.95 * (1 - t) + 0.2;
      const ang = i * 2.399963;
      const rad = rmax * (0.5 + 0.5 * rnd());
      const y = top - len * t;
      const p = new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
      const s = 0.19 + 0.035 * rnd();
      const b = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 18), berryMat);
      b.position.copy(p); berries.add(b);
      rachis.add(cylBetween(new THREE.Vector3(0, y + 0.02, 0), p, 0.018, stemMat));
    }
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, top + 0.1, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, -1.4, 0.02)]);
    rachis.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.04, 8), stemMat));
    const pc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, top + 0.1, 0), new THREE.Vector3(0.05, top + 0.5, 0), new THREE.Vector3(0.35, top + 0.85, 0), new THREE.Vector3(0.8, top + 1.0, 0)]);
    const ped = new THREE.Mesh(new THREE.TubeGeometry(pc, 20, 0.07, 10), woodMat);
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.4, 6), std(0x4f9a4b, { side: THREE.DoubleSide }));
    leaf.position.set(0.9, top + 0.95, 0.2); leaf.rotation.set(-0.5, 0.3, 0.5);
    g.add(tag(berries, 'acini'), tag(rachis, 'raspo'), tag(ped, 'peduncolo'), leaf);
    g.position.y = -0.3;
    ctx.setOption = (id, on) => { if (id === 'bianca') berryMat.color.set(on ? 0xc9d35c : 0x4b1d5e); };
    ctx.camera.position.set(0.5, 0.5, 7.4); ctx.target.set(0, 0.2, 0);
    return g;
  },

  acino(ctx) {
    const g = new THREE.Group();
    ctx.renderer.localClippingEnabled = true;
    const plane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const skin = std(0x5a2370, { side: THREE.DoubleSide, clippingPlanes: [plane], roughness: 0.3 });
    const pulp = std(0xc9d98a, { side: THREE.DoubleSide, clippingPlanes: [plane], roughness: 0.7 });
    const seedMat = std(0x7a4a22, { roughness: 0.6 });
    const capMat = std(0x7a8a3c);
    ctx.mats.buccia = [skin]; ctx.mats.polpa = [pulp]; ctx.mats.vinaccioli = [seedMat]; ctx.mats.pennello = [capMat];
    const outer = new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 36), skin);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(1.4, 48, 36), pulp);
    // Dischi di taglio per dare spessore visibile
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.5, 48), skin.clone());
    ring.material.clippingPlanes = []; ring.material.side = THREE.DoubleSide; ring.rotation.y = Math.PI / 2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), pulp.clone());
    disc.material.clippingPlanes = []; disc.material.side = THREE.DoubleSide; disc.rotation.y = Math.PI / 2; disc.material.color.set(0xdde8a8);
    const seeds = new THREE.Group();
    for (const [x, y, z, rz] of [[-0.25, 0.1, 0.35, 0.4], [-0.25, -0.15, -0.35, -0.5]]) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 18), seedMat);
      s.scale.set(0.8, 1.35, 0.8); s.position.set(x, y, z); s.rotation.z = rz; seeds.add(s);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.8, 12), capMat); cap.position.set(0, 1.85, 0);
    g.add(tag(outer, 'buccia'), tag(ring, 'buccia'), tag(inner, 'polpa'), tag(disc, 'polpa'), tag(seeds, 'vinaccioli'), tag(cap, 'pennello'));
    ctx.camera.position.set(5, 1.2, 4); ctx.target.set(0, 0.2, 0);
    return g;
  },

  tino(ctx) {
    const g = new THREE.Group();
    const steel = std(0xaab4bd, { metalness: 0.7, roughness: 0.3, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
    const wine = std(0x8e2f45, { roughness: 0.3 });
    const cap = std(0x4a2f27, { roughness: 0.95 });
    const jacket = std(0x4aa3df, { metalness: 0.2, roughness: 0.4, transparent: true, opacity: 0.6 });
    const metal = std(0x8a949c, { metalness: 0.8, roughness: 0.3 });
    ctx.mats.mosto = [wine]; ctx.mats.cappello = [cap]; ctx.mats.camicia = [jacket]; ctx.mats.valvola = [metal]; ctx.mats.tubo = [metal];
    const R = 1.1, H = 3;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true), steel);
    const bottom = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.35, 0.55, 48), std(0xaab4bd, { metalness: 0.7, roughness: 0.3 })); bottom.position.y = -H / 2 - 0.27;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.35, R, 0.5, 48), std(0xaab4bd, { metalness: 0.7, roughness: 0.3 })); top.position.y = H / 2 + 0.25;
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, 2.2, 48), wine); liquid.position.y = -0.3;
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, 0.4, 48), cap); capL.position.y = 0.97;
    const jk = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, 1.1, 48, 1, true), jacket); jk.material.side = THREE.DoubleSide; jk.position.y = 0.2;
    const jk2 = jk.clone(); jk2.position.y = -1.2;
    const vlv = new THREE.Group();
    const vp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 12), metal); vp.position.y = H / 2 + 0.75;
    const vb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), metal); vb.position.y = H / 2 + 1.05;
    vlv.add(vp, vb);
    const pipeMat = metal;
    const pipe = new THREE.Group();
    pipe.add(cylBetween(new THREE.Vector3(R + 0.1, -1.7, 0), new THREE.Vector3(R + 0.7, -1.7, 0), 0.07, pipeMat),
      cylBetween(new THREE.Vector3(R + 0.7, -1.7, 0), new THREE.Vector3(R + 0.7, 2.2, 0), 0.07, pipeMat),
      cylBetween(new THREE.Vector3(R + 0.7, 2.2, 0), new THREE.Vector3(0.3, 2.2, 0), 0.07, pipeMat));
    g.add(body, bottom, top, tag(liquid, 'mosto'), tag(capL, 'cappello'), tag(jk, 'camicia'), tag(jk2, 'camicia'), tag(vlv, 'valvola'), tag(pipe, 'tubo'));

    // Bolle di CO2
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 80);
    const bd = Array.from({ length: 80 }, () => ({ a: Math.random() * 6.28, r: Math.random() * (R - 0.15), y: -1.4 + Math.random() * 2.3, v: 0.25 + Math.random() * 0.5, s: 0.6 + Math.random() }));
    const m4 = new THREE.Matrix4();
    const place = (dt) => bd.forEach((b, i) => { b.y += b.v * dt; if (b.y > 0.9) { b.y = -1.4; b.a = Math.random() * 6.28; b.r = Math.random() * (R - 0.15); } m4.makeScale(b.s, b.s, b.s); m4.setPosition(Math.cos(b.a) * b.r, b.y, Math.sin(b.a) * b.r); bubbles.setMatrixAt(i, m4); });
    place(0); bubbles.instanceMatrix.needsUpdate = true;
    g.add(bubbles);
    ctx.tick = (dt) => { if (bubbles.visible && !ctx.reduceMotion) { place(dt); bubbles.instanceMatrix.needsUpdate = true; } };
    ctx.setOption = (id, on) => {
      if (id === 'trasparente') { steel.opacity = on ? 0.25 : 0.95; steel.depthWrite = !on; steel.needsUpdate = true; }
      if (id === 'bolle') bubbles.visible = on;
    };
    g.position.y = 0.2;
    ctx.camera.position.set(4.6, 1.8, 5.4); ctx.target.set(0.2, 0.3, 0);
    return g;
  },

  botte(ctx) {
    const g = new THREE.Group();
    // Texture a doghe disegnata al volo
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#a9753f' : '#b98348'; x.fillRect(i * 32, 0, 32, 256); x.fillStyle = 'rgba(60,30,10,.55)'; x.fillRect(i * 32, 0, 2, 256); for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(80,45,15,.12)'; x.fillRect(i * 32 + Math.random() * 28, Math.random() * 256, 1 + Math.random() * 2, 20 + Math.random() * 60); } }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    const wood = std(0xffffff, { map: tex, roughness: 0.7 });
    const pts = []; const H = 1.9, Rm = 1.15, Re = 0.95;
    for (let i = 0; i <= 24; i++) { const t = i / 24; const y = (t - 0.5) * H; pts.push(new THREE.Vector2(Re + (Rm - Re) * Math.cos((t - 0.5) * Math.PI), y)); }
    const stave = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), wood);
    const headMat = std(0x9a6a38, { roughness: 0.8 });
    const mk = (y) => { const d = new THREE.Mesh(new THREE.CircleGeometry(Re - 0.005, 48), headMat); d.rotation.x = -Math.PI / 2 * Math.sign(y); d.position.y = y; return d; };
    const heads = new THREE.Group(); heads.add(mk(H / 2), mk(-H / 2));
    const hoopMat = std(0x555b61, { metalness: 0.8, roughness: 0.35 });
    const hoops = new THREE.Group();
    for (const t of [0.04, 0.2, 0.8, 0.96]) { const y = (t - 0.5) * H; const r = Re + (Rm - Re) * Math.cos((t - 0.5) * Math.PI) + 0.012; const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 12, 64), hoopMat); h.rotation.x = Math.PI / 2; h.position.y = y; hoops.add(h); }
    const bung = new THREE.Group();
    const bm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 20), std(0x2b2b2b)); bm.rotation.z = Math.PI / 2; bm.position.set(Rm + 0.02, 0, 0);
    const bring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 24), hoopMat); bring.rotation.y = Math.PI / 2; bring.position.set(Rm - 0.02, 0, 0);
    bung.add(bm, bring);
    ctx.mats.doghe = [wood]; ctx.mats.fondo = [headMat]; ctx.mats.cerchi = [hoopMat]; ctx.mats.cocchiume = [bm.material];
    g.add(tag(stave, 'doghe'), tag(heads, 'fondo'), tag(hoops, 'cerchi'), tag(bung, 'cocchiume'));
    g.rotation.z = Math.PI / 2; // botte sdraiata
    const wrap = new THREE.Group(); wrap.add(g); wrap.rotation.y = -0.6;
    ctx.camera.position.set(2.6, 1.6, 4.4); ctx.target.set(0, 0, 0);
    return wrap;
  },
};

// ---------- Montaggio nella pagina ----------
export function mountModel(id, host, opts = {}) {
  const build = BUILDERS[id];
  if (!build) throw new Error('Modello sconosciuto: ' + id);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a68, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(3, 5, 4); scene.add(sun);
  const back = new THREE.DirectionalLight(0xffe6c8, 0.9); back.position.set(-4, 2, -3); scene.add(back);

  const ctx = { renderer, camera, target: new THREE.Vector3(), mats: {}, tick: null, setOption: null, reduceMotion: !!opts.reduceMotion };
  const model = build(ctx);
  scene.add(model);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(ctx.target); controls.enableDamping = !ctx.reduceMotion; controls.minDistance = 2.5; controls.maxDistance = 14; controls.enablePan = false;
  controls.autoRotateSpeed = 1.6; controls.autoRotate = !!opts.autoRotate && !ctx.reduceMotion;
  const home = { pos: camera.position.clone(), tgt: ctx.target.clone() };

  const resize = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, true); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // Evidenziazione della parte scelta
  let selected = null, t0 = performance.now();
  const setEmissive = (part, v) => (ctx.mats[part] || []).forEach((m) => { if (m.emissive) { m.emissive.setRGB(v * 0.9, v * 0.55, v * 0.1); } });
  const select = (part) => { if (selected) setEmissive(selected, 0); selected = part || null; if (selected) setEmissive(selected, 0.35); };

  // Click sul modello
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let down = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const r = el.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObject(model, true).find((h) => h.object.userData.part);
    if (hit && opts.onPick) opts.onPick(hit.object.userData.part);
  });

  let raf = 0, last = performance.now(), alive = true;
  const loop = (now) => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (selected && !ctx.reduceMotion) setEmissive(selected, 0.25 + 0.15 * Math.sin((now - t0) / 220));
    ctx.tick && ctx.tick(dt);
    controls.update(); renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
  const onVis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (alive) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);

  return {
    select,
    setAutoRotate: (on) => { controls.autoRotate = on && !ctx.reduceMotion; },
    setOption: (k, v) => ctx.setOption && ctx.setOption(k, v),
    reset: () => { camera.position.copy(home.pos); controls.target.copy(home.tgt); controls.update(); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map && m.map.dispose(); m.dispose(); }); });
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
