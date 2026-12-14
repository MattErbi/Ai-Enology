// Modelli 3D procedurali (nessun file esterno da scaricare).
// Modelli: grappolo, acino, tino, botte, vite, torchio, bottiglia.
// Si compila con: npm run build:3d  -> vendor/models3d.js
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- Utilita ----------
const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, metalness: 0, ...o });
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const tag = (obj, part) => { obj.traverse((o) => { if (o.isMesh) o.userData.part = part; }); return obj; };

function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

function orientBetween(obj, a, b) {
  const d = V().subVectors(b, a); const len = d.length();
  obj.position.copy(a).addScaledVector(d, 0.5);
  obj.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / len));
  return len;
}
function cylBetween(a, b, r, mat, seg = 10) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, seg), mat);
  m.scale.y = orientBetween(m, a, b); return m;
}
// Tubo con giunti arrotondati (tubazioni di cantina)
function pipe(points, r, mat, seg = 12) {
  const grp = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) grp.add(cylBetween(points[i], points[i + 1], r, mat, seg));
  for (let i = 1; i < points.length - 1; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 8), mat); s.position.copy(points[i]); grp.add(s); }
  return grp;
}
// Tubo curvo con raggio variabile lungo il percorso
function tubeGeo(points, r0, r1 = r0, seg = 32, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, seg, 1, rad, false);
  const pos = geo.attributes.position, p = V(), c = V();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg; curve.getPointAt(t, c); const r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, p.x, p.y, p.z); }
  }
  geo.computeVertexNormals();
  geo.userData.curve = curve;
  return geo;
}
const tube = (points, r0, mat, r1 = r0, seg = 32, rad = 8) => { const g = tubeGeo(points, r0, r1, seg, rad); const m = new THREE.Mesh(g, mat); m.userData.curve = g.userData.curve; return m; };

// Ombra di contatto morbida (finta, leggerissima)
function contactShadow(w, d, y, opacity = 0.5) {
  const t = canvasTex(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  }, { srgb: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity, depthWrite: false, color: 0x000000 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1;
  return m;
}

// Texture legno (venatura lungo v)
function woodTex(base, dark, seed = 3, w = 256, h = 512, rays = true) {
  const R = rng(seed);
  return canvasTex(w, h, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = dark; x.globalAlpha = 0.08 + R() * 0.22; x.lineWidth = 0.6 + R() * 2.2;
      let px = R() * w; x.beginPath(); x.moveTo(px, 0);
      for (let y = 0; y <= h; y += 16) { px += (R() - 0.5) * 3; x.lineTo(px, y); }
      x.stroke();
    }
    if (rays) for (let i = 0; i < 60; i++) { x.globalAlpha = 0.18; x.fillStyle = '#f3d9b0'; x.fillRect(R() * w, R() * h, 1 + R() * 3, 3 + R() * 10); }
    x.globalAlpha = 1;
  });
}

// Foglia di vite pentalobata (picciolo all'origine, lamina verso +y)
function leafGeometry() {
  const s = new THREE.Shape(); const N = 120; const pts = [];
  for (let i = 0; i <= N; i++) {
    const th = -Math.PI / 2 + (i / N) * TAU;
    const lob = Math.pow((1 + Math.cos(5 * (th - Math.PI / 2))) / 2, 0.75);
    const d = Math.min(Math.abs(th + Math.PI / 2), Math.abs(th - 1.5 * Math.PI));
    let r = (0.3 + 0.2 * lob + 0.016 * Math.abs(Math.sin(th * 23))) * (1 - 0.6 * Math.exp(-((d / 0.3) ** 2)));
    pts.push(new THREE.Vector2(Math.cos(th) * r, 0.5 + Math.sin(th) * r));
  }
  const sy = pts[0].y; pts.forEach((p) => { p.y -= sy; });
  s.setFromPoints(pts);
  const blade = new THREE.ShapeGeometry(s, 4);
  const pos = blade.attributes.position, uv = blade.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    uv.setXY(i, x + 0.5, (y + 0.37) / 1.02);
    pos.setXYZ(i, x, y + 0.3, -0.22 * x * x - 0.1 * (y - 0.25) * (y - 0.25) + 0.05 * y);
  }
  blade.computeVertexNormals();
  const pet = new THREE.CylinderGeometry(0.012, 0.016, 0.3, 5); pet.translate(0, 0.15, 0);
  const g = mergeGeometries([blade, pet]); blade.dispose(); pet.dispose();
  return g;
}
function leafTexture() {
  return canvasTex(256, 256, (x) => {
    const gr = x.createRadialGradient(128, 128, 10, 128, 128, 150); gr.addColorStop(0, '#6c9a3a'); gr.addColorStop(1, '#3f6e25');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const bx = 128, by = 256 * (1 - 0.37), cx = 128, cy = 256 * (1 - 0.505);
    x.strokeStyle = 'rgba(214,232,160,.75)'; x.lineCap = 'round';
    for (const a of [90, 18, 162, -54, 234]) {
      const rad = a * Math.PI / 180; const tx = cx + Math.cos(rad) * 118, ty = cy - Math.sin(rad) * 118;
      x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by); x.lineTo(tx, ty); x.stroke();
      for (let k = 1; k < 5; k++) {
        const f = k / 5, px = bx + (tx - bx) * f, py = by + (ty - by) * f;
        for (const sgn of [-1, 1]) { x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(rad + sgn * 0.9) * 28 * (1 - f * 0.5), py - Math.sin(rad + sgn * 0.9) * 28 * (1 - f * 0.5)); x.stroke(); }
      }
    }
  });
}

const bloom = (color) => phys(color, { roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(0x9aa6c8), sheenRoughness: 0.55 });

// Texture acciaio satinato (spazzolatura circonferenziale)
function brushedTex() {
  return canvasTex(64, 512, (x, w, h) => {
    x.fillStyle = '#c9cfd5'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < h; i++) { const v = (170 + Math.random() * 70) | 0; x.fillStyle = `rgba(${v},${v + 3},${v + 7},.45)`; x.fillRect(0, i, w, 1); }
  }, { repeat: [1, 2] });
}

// ---------- Costruttori ----------
const BUILDERS = {
  // ===================== GRAPPOLO =====================
  grappolo(ctx) {
    const g = new THREE.Group(), R = rng(7);
    const berryMat = bloom(0x40204f);
    const stemMat = std(0x7f9440, { roughness: 0.7 });
    const woodMat = std(0xffffff, { map: woodTex('#6b5433', '#2e2213', 5, 64, 256, false), roughness: 0.85 });
    ctx.mats.acini = [berryMat]; ctx.mats.raspo = [stemMat]; ctx.mats.peduncolo = [woodMat];

    const top = 1.05, bot = -1.55, span = top - bot;
    const env = (y) => { const t = (top - y) / span; return 0.2 + 0.85 * Math.pow(1 - t, 0.9) * Math.min(1, 0.55 + t * 3); };
    const axisAt = (y) => { const t = (top - y) / span; return V(0.07 * t * t, y, 0.04 * t); };
    const B = [];
    for (let i = 0; i < 88; i++) {
      const y = top - span * Math.pow(R(), 1.25), a = R() * TAU, rr = env(y) * Math.sqrt(R());
      B.push({ p: V(Math.cos(a) * rr, y, Math.sin(a) * rr), r: 0.158 + 0.03 * R() });
    }
    const push = V();
    for (let it = 0; it < 60; it++) {
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
        const a = B[i], b = B[j]; const d = a.p.distanceTo(b.p), m = a.r + b.r + 0.006;
        if (d < m && d > 1e-6) { push.subVectors(a.p, b.p).multiplyScalar(((m - d) / d) * 0.5); a.p.add(push); b.p.sub(push); }
      }
      for (const b of B) { const ax = axisAt(b.p.y); const dx = b.p.x - ax.x, dz = b.p.z - ax.z; const rr = Math.hypot(dx, dz); const lim = env(b.p.y); const k = rr > lim ? lim / rr : 0.985; b.p.x = ax.x + dx * k; b.p.z = ax.z + dz * k; b.p.y = Math.min(top, Math.max(bot, b.p.y)); }
    }
    // Rachide e ramificazioni
    const rachis = new THREE.Group();
    const axisPts = []; for (let i = 0; i <= 8; i++) axisPts.push(axisAt(top + 0.15 - (span + 0.12) * (i / 8)));
    rachis.add(new THREE.Mesh(tubeGeo(axisPts, 0.05, 0.02, 40, 8), stemMat));
    const nodes = [];
    for (let k = 0; k < 10; k++) {
      const y = top - 0.05 - k * 0.25; if (y < bot + 0.1) break;
      const a = k * 2.4, len = env(y) * 0.55, base = axisAt(y);
      const tip = axisAt(y - 0.12).add(V(Math.cos(a) * len, 0, Math.sin(a) * len));
      rachis.add(cylBetween(base, tip, 0.024 - k * 0.0013, stemMat, 6));
      nodes.push(base, tip, base.clone().lerp(tip, 0.5));
    }
    for (let i = 0; i <= 12; i++) nodes.push(axisAt(top - span * (i / 12)));
    // Acini (InstancedMesh) e pedicelli (InstancedMesh)
    const berries = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 16), berryMat, B.length);
    const peds = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1.4, 1, 5), stemMat, B.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(), col = new THREE.Color();
    B.forEach((b, i) => {
      let best = nodes[0], bd = 1e9; for (const n of nodes) { const d = n.distanceTo(b.p) + Math.max(0, b.p.y - n.y) * 0.8; if (d < bd) { bd = d; best = n; } }
      const dir = V().subVectors(best, b.p).normalize();
      q.setFromUnitVectors(UP, dir.clone().negate());
      m4.compose(b.p, q, sc.set(b.r, b.r * 1.08, b.r)); berries.setMatrixAt(i, m4);
      const v = 0.85 + R() * 0.25; berries.setColorAt(i, col.setRGB(v, v * (0.95 + R() * 0.08), v * (0.98 + R() * 0.1)));
      const a = b.p.clone().addScaledVector(dir, b.r * 0.9);
      const len = Math.max(0.02, a.distanceTo(best)); q.setFromUnitVectors(UP, V().subVectors(best, a).normalize());
      m4.compose(a.clone().lerp(best, 0.5), q, sc.set(0.012, len, 0.012)); peds.setMatrixAt(i, m4);
    });
    rachis.add(peds);
    // Peduncolo legnoso + tralcio + foglia
    const pedPts = [V(0, top + 0.12, 0), V(0.02, top + 0.45, 0), V(0.15, top + 0.75, 0.02), V(0.42, top + 0.98, 0.03)];
    const ped = new THREE.Group();
    ped.add(new THREE.Mesh(tubeGeo(pedPts, 0.055, 0.045, 24, 10), woodMat));
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), woodMat); knot.position.copy(pedPts[0]); ped.add(knot);
    const shootMat = std(0x8a7a3e, { roughness: 0.7 });
    const shoot = new THREE.Mesh(tubeGeo([V(-1.0, top + 1.1, -0.15), V(0, top + 1.03, -0.02), V(0.42, top + 1.0, 0.03), V(1.5, top + 0.92, 0.1)], 0.06, 0.045, 30, 10), shootMat);
    const leafMat = std(0xffffff, { map: leafTexture(), side: THREE.DoubleSide, roughness: 0.65 });
    const leaf = new THREE.Mesh(leafGeometry(), leafMat);
    leaf.position.set(0.55, top + 1.02, -0.1); leaf.scale.setScalar(1.35); leaf.rotation.set(-1.1, 0.25, -0.5);
    g.add(tag(berries, 'acini'), tag(rachis, 'raspo'), tag(ped, 'peduncolo'), shoot, leaf);
    g.position.y = -0.4;
    ctx.label('acini', 'Acini', g, V(0.55, -0.2, 0.75));
    ctx.label('raspo', 'Raspo', g, axisAt(top + 0.08));
    ctx.label('peduncolo', 'Peduncolo', g, pedPts[2]);
    ctx.setOption = (id, on) => { if (id === 'bianca') berryMat.color.set(on ? 0xc4cc66 : 0x40204f); };
    ctx.camera.position.set(0.8, 0.6, 7.2); ctx.target.set(0, 0.15, 0); ctx.radius = 2.25;
    return g;
  },

  // ===================== ACINO IN SEZIONE =====================
  acino(ctx) {
    const g = new THREE.Group();
    ctx.renderer.localClippingEnabled = true;
    const plane = new THREE.Plane(V(-1, 0, 0), 0);
    const berry = new THREE.Group(); berry.scale.set(1, 1.08, 1); g.add(berry);
    const skin = bloom(0x3a1b4d); skin.clippingPlanes = [plane];
    let white = false;
    const drawCut = (x) => {
      x.clearRect(0, 0, 512, 512);
      const c = 256, rp = 239, R = rng(4);
      x.fillStyle = white ? '#8f9a3a' : '#2a0f38'; x.beginPath(); x.arc(c, c, 256, 0, TAU); x.fill();
      const hg = x.createRadialGradient(c, c, rp - 6, c, c, 256); hg.addColorStop(0, white ? '#c9cf80' : '#8a2a5e'); hg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = hg; x.beginPath(); x.arc(c, c, 256, 0, TAU); x.fill();
      const pg = x.createRadialGradient(c, c * 0.95, 20, c, c, rp);
      pg.addColorStop(0, '#eef3d2'); pg.addColorStop(0.7, '#dfe8b0'); pg.addColorStop(1, white ? '#d3dc92' : '#d9cf9a');
      x.fillStyle = pg; x.beginPath(); x.arc(c, c, rp, 0, TAU); x.fill();
      // cellule della polpa, allungate in senso radiale
      for (let i = 0; i < 380; i++) {
        const a = R() * TAU, d = Math.sqrt(R()) * (rp - 10); const px = c + Math.cos(a) * d, py = c + Math.sin(a) * d;
        x.strokeStyle = 'rgba(255,255,240,.28)'; x.lineWidth = 1; x.beginPath(); x.ellipse(px, py, 5 + 6 * (d / rp), 4, a, 0, TAU); x.stroke();
      }
      // fasci vascolari periferici (venature)
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
        const off = k * 9;
        x.strokeStyle = 'rgba(120,140,60,.35)'; x.lineWidth = 4;
        const path = () => { x.beginPath(); x.moveTo(c + s * (16 + k * 4), 22); x.bezierCurveTo(c + s * (170 - off), 70, c + s * (190 - off), 420, c + s * (12 + k * 3), 492); };
        path(); x.stroke(); x.strokeStyle = 'rgba(250,252,225,.9)'; x.lineWidth = 2; path(); x.stroke();
        for (let b = 0; b < 4; b++) { const t = 0.2 + b * 0.18; const by = 70 + t * 380, bx = c + s * (175 - off) * Math.sin(Math.PI * (0.15 + t * 0.7)); x.lineWidth = 1.2; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + s * 30, by + 12); x.stroke(); }
      }
    };
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; drawCut(cv.getContext('2d'));
    const cutTex = new THREE.CanvasTexture(cv); cutTex.colorSpace = THREE.SRGBColorSpace; cutTex.anisotropy = 4;
    const ringMat = std(0xffffff, { map: cutTex, roughness: 0.4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const pulpMat = phys(0xffffff, { map: cutTex, roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const planarUV = (geo) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3 + 0.5, p.getY(i) / 3 + 0.5); return geo; };
    const outer = new THREE.Mesh(new THREE.SphereGeometry(1.5, 64, 48), skin);
    const ring = new THREE.Mesh(planarUV(new THREE.RingGeometry(1.4, 1.5, 96, 1)), ringMat); ring.rotation.y = Math.PI / 2;
    const disc = new THREE.Mesh(planarUV(new THREE.CircleGeometry(1.4, 96)), pulpMat); disc.rotation.y = Math.PI / 2;
    const stylar = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0x2a1a14, { roughness: 0.9 })); stylar.position.y = -1.5;
    berry.add(tag(outer, 'buccia'), tag(ring, 'buccia'), tag(stylar, 'buccia'), tag(disc, 'polpa'));

    // Vinaccioli in sezione: corpo + becco, tegumento e albume
    const seedMat = phys(0x6e3f1d, { roughness: 0.4, clearcoat: 0.4, clippingPlanes: [plane] });
    const coatMat = std(0x5a3216, { roughness: 0.7 });
    const endoMat = std(0xefe5c6, { roughness: 0.8 });
    const embMat = std(0xd8c27a, { roughness: 0.8 });
    const prof = [[0.001, 0.42], [0.035, 0.38], [0.05, 0.3], [0.075, 0.19], [0.13, 0.1], [0.18, 0.0], [0.2, -0.1], [0.185, -0.2], [0.13, -0.27], [0.001, -0.3]];
    const shapeOf = (k = 1, dy = 0) => { const pts = prof.map(([r, y]) => new THREE.Vector2(r * k, y * k + dy)); const left = prof.slice().reverse().map(([r, y]) => new THREE.Vector2(-r * k, y * k + dy)); return new THREE.Shape(pts.concat(left)); };
    const seeds = new THREE.Group();
    const coatGeo = new THREE.ShapeGeometry(shapeOf(1), 6).rotateY(Math.PI / 2);
    const endoGeo = new THREE.ShapeGeometry(shapeOf(0.74, -0.02), 6).rotateY(Math.PI / 2);
    const seedGeo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24);
    for (const [z, y, rx] of [[0.42, -0.08, -0.35], [-0.42, -0.12, 0.38]]) {
      const sg = new THREE.Group(); sg.position.set(0, y, z); sg.rotation.x = rx;
      const body = new THREE.Mesh(seedGeo, seedMat); body.scale.x = 0.72;
      const c1 = new THREE.Mesh(coatGeo, coatMat); c1.position.x = 0.004;
      const c2 = new THREE.Mesh(endoGeo, endoMat); c2.position.x = 0.008;
      const emb = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateY(Math.PI / 2), embMat); emb.scale.set(1, 0.07, 0.03); emb.position.set(0.011, 0.24, 0);
      sg.add(body, c1, c2, emb); seeds.add(sg);
    }
    berry.add(tag(seeds, 'vinaccioli'));

    // Pennello: fasci che entrano dal pedicello
    const brushMat = std(0xf1ebc0, { roughness: 0.6 });
    const brush = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const s = (i - 3) / 3;
      brush.add(new THREE.Mesh(tubeGeo([V(0.012, 1.42, s * 0.04), V(0.012, 1.1, s * 0.12), V(0.012, 0.75 - Math.abs(s) * 0.15, s * 0.26)], 0.022, 0.008, 12, 5), brushMat));
    }
    berry.add(tag(brush, 'pennello'));

    // Pedicello con cercine (fuori dall'acino)
    const pedMat = std(0x7d8f3e, { roughness: 0.7 });
    const cushMat = std(0x8f8a45, { roughness: 0.75 });
    const ped = new THREE.Group();
    const cush = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 1.56], [0.2, 1.57], [0.23, 1.63], [0.17, 1.71], [0.1, 1.79], [0.08, 1.84]].map(([r, y]) => new THREE.Vector2(r, y)), 32), cushMat);
    ped.add(cush, new THREE.Mesh(tubeGeo([V(0, 1.82, 0), V(0.02, 2.1, 0.01), V(0.1, 2.45, 0.04)], 0.08, 0.065, 16, 10), pedMat));
    g.add(tag(ped, 'pedicello'));

    ctx.mats.buccia = [skin, ringMat]; ctx.mats.polpa = [pulpMat]; ctx.mats.vinaccioli = [seedMat, coatMat, endoMat];
    ctx.mats.pennello = [brushMat]; ctx.mats.pedicello = [pedMat, cushMat];
    ctx.label('buccia', 'Buccia', berry, V(-0.5, 0.5, 1.32));
    ctx.label('polpa', 'Polpa', berry, V(0.02, 0.35, -0.72));
    ctx.label('vinaccioli', 'Vinaccioli', berry, V(0.02, -0.2, -0.42));
    ctx.label('pennello', 'Pennello', berry, V(0.02, 1.05, 0.05));
    ctx.label('pedicello', 'Pedicello', g, V(0.06, 2.2, 0.02));
    ctx.setOption = (id, on) => {
      if (id === 'bianca') { white = on; skin.color.set(on ? 0xb9c25c : 0x3a1b4d); drawCut(cv.getContext('2d')); cutTex.needsUpdate = true; }
    };
    ctx.camera.position.set(5, 1.3, 4); ctx.target.set(0, 0.35, 0); ctx.radius = 2.05;
    return g;
  },

  // ===================== TINO DI FERMENTAZIONE =====================
  tino(ctx) {
    const g = new THREE.Group();
    const R = 1.1, H = 3, yb = -H / 2, yt = H / 2, floor = -2.35;
    const brushed = brushedTex();
    const steel = std(0xffffff, { map: brushed, metalness: 1, roughness: 0.36, side: THREE.DoubleSide });
    const steelDark = std(0x9aa3ab, { metalness: 1, roughness: 0.3 });
    const dimples = canvasTex(256, 128, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 128); for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const cx = i * 16 + (j % 2) * 8 + 4, cy = j * 16 + 8; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, 7); gr.addColorStop(0, '#d0d0d0'); gr.addColorStop(1, '#808080'); x.fillStyle = gr; x.fillRect(cx - 8, cy - 8, 16, 16); } }, { srgb: false, repeat: [10, 3] });
    const jacket = std(0xdbe7f3, { map: brushed, metalness: 1, roughness: 0.28, bumpMap: dimples, bumpScale: 4, side: THREE.DoubleSide });
    const jRingMat = std(0xa8b4c0, { metalness: 1, roughness: 0.25 });
    const wine = phys(0x5a0d22, { roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.86 });
    const capTex = canvasTex(256, 256, (x) => { const Rr = rng(9); x.fillStyle = '#3a1a1f'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const c = ['#5a2433', '#2b1216', '#6d3a2a', '#4a1e2c', '#8a6a3a'][(Rr() * 5) | 0]; x.fillStyle = c; x.beginPath(); x.ellipse(Rr() * 256, Rr() * 256, 2 + Rr() * 6, 1.5 + Rr() * 4, Rr() * 3, 0, TAU); x.fill(); } }, { repeat: [3, 1] });
    const capM = std(0xffffff, { map: capTex, roughness: 0.95 });
    const blue = std(0x2f7fd8, { roughness: 0.4 }), red = std(0xd8452f, { roughness: 0.4 });
    const pumpMat = std(0x3d6f9a, { metalness: 0.3, roughness: 0.45 });
    const black = std(0x222222, { roughness: 0.6 });
    ctx.mats.mosto = [wine]; ctx.mats.cappello = [capM]; ctx.mats.camicia = [jacket, jRingMat, blue, red]; ctx.mats.valvola = [steelDark];
    const tubeMat = std(0xd5dbe0, { metalness: 1, roughness: 0.25 });
    const doorMat = std(0xe2e7eb, { metalness: 1, roughness: 0.22 });
    const thermoMat = std(0xb8c0c8, { metalness: 1, roughness: 0.3 });
    const scaricoMat = std(0xc3cad1, { metalness: 1, roughness: 0.28 });
    ctx.mats.tubo = [tubeMat]; ctx.mats.portello = [doorMat]; ctx.mats.termometro = [thermoMat]; ctx.mats.scarico = [scaricoMat]; ctx.mats.pompa = [pumpMat];

    // Involucro: versione intera e versione in sezione (spicchio aperto verso la camera)
    const camA = 0.705, ts = camA + 0.7, tl = TAU - 1.4;
    const shell = (cut) => {
      const s = new THREE.Group(), a = cut ? ts : 0, l = cut ? tl : TAU;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true, a, l), steel);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.34, R, 0.42, 72, 1, true, a, l), steel); roof.position.y = yt + 0.21;
      const bottom = new THREE.Mesh(new THREE.CylinderGeometry(R, 0.12, 0.28, 72, 1, true, a, l), steel); bottom.position.y = yb - 0.14;
      for (const y of [yt, yb]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.05, 72, 1, true, a, l), steelDark); b.position.y = y; s.add(b); }
      s.add(body, roof, bottom);
      if (cut) for (const th of [a, a + l]) { const e = new THREE.Mesh(new THREE.PlaneGeometry(0.035, H), steelDark); e.position.set(Math.sin(th) * R, 0, Math.cos(th) * R); e.rotation.y = th + Math.PI / 2; s.add(e); }
      return s;
    };
    const jacketBands = (cut) => {
      const s = new THREE.Group(), a = cut ? ts : 0, l = cut ? tl : TAU;
      for (const [y0, y1] of [[0.3, 1.2], [-0.75, 0.0]]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.025, R + 0.025, y1 - y0, 72, 1, true, a, l), jacket); b.position.y = (y0 + y1) / 2; s.add(b);
        for (const y of [y0, y1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.035, 72, 1, true, a, l), jRingMat); r.position.y = y; s.add(r); }
      }
      return tag(s, 'camicia');
    };
    const full = new THREE.Group(); full.add(shell(false), jacketBands(false));
    const cutG = new THREE.Group(); cutG.add(shell(true), jacketBands(true));
    g.add(full, cutG);

    // Mosto e cappello di vinacce
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 2.25, 64), wine); liquid.position.y = yb + 1.125;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, 0.1, 0.26, 64), wine); cone.position.y = yb - 0.13;
    const capGeo = new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.5, 64, 4);
    { const p = capGeo.attributes.position, Rr = rng(3); for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.2) p.setY(i, y + (Rr() - 0.5) * 0.08 + 0.03 * Math.sin(p.getX(i) * 7)); else if (Math.hypot(p.getX(i), p.getZ(i)) > R - 0.05) { const k = 1 + (Rr() - 0.5) * 0.01; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } capGeo.computeVertexNormals(); }
    const capL = new THREE.Mesh(capGeo, capM); capL.position.y = 1.0;
    g.add(tag(liquid, 'mosto'), tag(cone, 'mosto'), tag(capL, 'cappello'));

    // Gambe
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2, x = Math.sin(a) * R * 0.86, z = Math.cos(a) * R * 0.86;
      g.add(cylBetween(V(x, yb + 0.05, z), V(x, floor + 0.03, z), 0.05, steelDark));
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16), steelDark); foot.position.set(x, floor + 0.015, z); g.add(foot);
    }
    // Passo d'uomo superiore + valvola di sfiato
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 40), steelDark); lid.position.y = yt + 0.45; g.add(lid);
    const vlv = new THREE.Group();
    vlv.add(cylBetween(V(0.15, yt + 0.48, 0.05), V(0.15, yt + 0.78, 0.05), 0.055, steelDark));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 12, 0, TAU, 0, Math.PI / 2), steelDark); dome.position.set(0.15, yt + 0.8, 0.05);
    const vring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 20), steelDark); vring.position.set(0.15, yt + 0.79, 0.05);
    vlv.add(dome, vring); g.add(tag(vlv, 'valvola'));
    // Camicia: ingresso (blu, in basso) e uscita (rossa, in alto) dell'acqua
    const thJ = 2.0, rad = (r, y, th = thJ) => V(Math.sin(th) * r, y, Math.cos(th) * r);
    const jp = new THREE.Group();
    for (const [y, m] of [[-0.62, blue], [-0.12, red], [0.42, blue], [1.08, red]]) {
      jp.add(cylBetween(rad(R + 0.03, y), rad(R + 0.38, y), 0.035, tubeMat));
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 14), m); orientBetween(c, rad(R + 0.2, y), rad(R + 0.26, y)); jp.add(c);
    }
    jp.add(cylBetween(rad(R + 0.38, -0.62), rad(R + 0.38, 0.42), 0.035, blue), cylBetween(rad(R + 0.47, -0.12), rad(R + 0.47, 1.08), 0.035, red));
    jp.add(cylBetween(rad(R + 0.38, -0.12), rad(R + 0.47, -0.12), 0.035, red), cylBetween(rad(R + 0.38, 1.08), rad(R + 0.47, 1.08), 0.035, red));
    g.add(tag(jp, 'camicia'));
    // Portello inferiore
    const door = new THREE.Group();
    const flange = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 10, 40), doorMat); flange.scale.set(0.27, 0.36, 0.3);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.04, 40), doorMat); plate.rotation.x = Math.PI / 2; plate.scale.set(0.25, 1, 0.34); plate.position.z = 0.02;
    const handle = pipe([V(-0.12, -0.08, 0.04), V(-0.12, -0.08, 0.12), V(0.12, -0.08, 0.12), V(0.12, -0.08, 0.04)], 0.014, doorMat);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 12), doorMat); hinge.position.set(-0.3, 0, 0.03);
    door.add(flange, plate, handle, hinge);
    const thD = -0.35; door.position.set(Math.sin(thD) * (R + 0.02), -1.12, Math.cos(thD) * (R + 0.02)); door.rotation.y = thD;
    g.add(tag(door, 'portello'));
    // Termometro a quadrante
    const thermo = new THREE.Group();
    const dialTex = canvasTex(128, 128, (x) => {
      x.fillStyle = '#f7f7f2'; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill();
      x.strokeStyle = '#222'; x.lineWidth = 2; for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + i * Math.PI * 0.15; x.beginPath(); x.moveTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46); x.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); x.stroke(); }
      x.fillStyle = '#1b5fae'; x.beginPath(); x.arc(64, 64, 52, Math.PI * 0.75, Math.PI * 1.35); x.arc(64, 64, 46, Math.PI * 1.35, Math.PI * 0.75, true); x.fill();
      x.strokeStyle = '#c0392b'; x.lineWidth = 3; const na = Math.PI * 0.75 + 4.5 * Math.PI * 0.15; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(na) * 48, 64 + Math.sin(na) * 48); x.stroke();
      x.fillStyle = '#222'; x.font = 'bold 18px sans-serif'; x.textAlign = 'center'; x.fillText('°C', 64, 98);
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 32), thermoMat); body.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.125, 32), std(0xffffff, { map: dialTex, roughness: 0.3 })); face.position.z = 0.032;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12), thermoMat); stem.rotation.x = Math.PI / 2; stem.position.z = -0.08;
    thermo.add(body, face, stem);
    const thT = -0.15; thermo.position.set(Math.sin(thT) * (R + 0.17), 0.15, Math.cos(thT) * (R + 0.17)); thermo.rotation.y = thT;
    ctx.mats.termometro.push(face.material);
    g.add(tag(thermo, 'termometro'));
    // Scarico totale con valvola a farfalla
    const sc = new THREE.Group(), thS = camA;
    const p0 = V(0, yb - 0.28, 0), p1 = V(0, yb - 0.5, 0), p2 = V(Math.sin(thS) * (R + 0.15), yb - 0.5, Math.cos(thS) * (R + 0.15));
    sc.add(pipe([p0, p1, p2], 0.06, scaricoMat));
    const vb = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 20), scaricoMat); orientBetween(vb, p1.clone().lerp(p2, 0.55), p1.clone().lerp(p2, 0.7)); sc.add(vb);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.4), red); lever.position.copy(p1.clone().lerp(p2, 0.62)).add(V(0, 0.13, 0)); lever.rotation.y = thS + 0.6; sc.add(lever);
    g.add(tag(sc, 'scarico'));
    ctx.mats.scarico.push(red);
    // Rimontaggio: uscita laterale -> pompa -> tubo fino sopra il cappello
    const thR = -1.15, rr = (r, y) => V(Math.sin(thR) * r, y, Math.cos(thR) * r);
    const rim = new THREE.Group();
    rim.add(pipe([rr(R, -1.3), rr(R + 0.55, -1.3), rr(R + 0.55, -1.95)], 0.055, tubeMat));
    rim.add(pipe([rr(R + 0.55, -1.75), rr(R + 0.55, 2.25), V(0.12 * Math.sin(thR), 2.25, 0.12 * Math.cos(thR)), V(0.12 * Math.sin(thR), 1.75, 0.12 * Math.cos(thR))], 0.055, tubeMat));
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 16, 1, true), tubeMat); nozzle.position.set(0.12 * Math.sin(thR), 1.7, 0.12 * Math.cos(thR)); rim.add(nozzle);
    g.add(tag(rim, 'tubo'));
    const pump = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 24), pumpMat); housing.rotation.z = Math.PI / 2;
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 24), pumpMat); motor.rotation.z = Math.PI / 2; motor.position.x = 0.3;
    const fins = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.1, 24), black); fins.rotation.z = Math.PI / 2; fins.position.x = 0.5;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.35), black); base.position.set(0.2, -0.2, 0);
    pump.add(housing, motor, fins, base); pump.position.copy(rr(R + 0.55, -2.05)); pump.position.y = floor + 0.23; pump.rotation.y = thR;
    g.add(tag(pump, 'pompa'));
    g.add(contactShadow(4.2, 4.2, floor + 0.005, 0.45));

    // Bolle di CO2 (InstancedMesh)
    const NB = 90;
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 8, 6), std(0xffffff, { roughness: 0.15, emissive: 0x332222 }), NB);
    const bd = Array.from({ length: NB }, () => ({ a: Math.random() * TAU, r: Math.sqrt(Math.random()) * (R - 0.12), y: yb + Math.random() * 2.2, v: 0.25 + Math.random() * 0.5, s: 0.5 + Math.random() }));
    const m4 = new THREE.Matrix4();
    const place = (dt) => bd.forEach((b, i) => { b.y += b.v * dt; if (b.y > 0.72) { b.y = yb; b.a = Math.random() * TAU; } m4.makeScale(b.s, b.s, b.s); m4.setPosition(Math.sin(b.a) * b.r, b.y, Math.cos(b.a) * b.r); bubbles.setMatrixAt(i, m4); });
    place(0); g.add(bubbles);

    const inside = new THREE.Group(); g.add(inside);
    ctx.label('cappello', 'Cappello', inside, V(Math.sin(camA) * (R - 0.02), 1.15, Math.cos(camA) * (R - 0.02)));
    ctx.label('mosto', 'Mosto', inside, V(Math.sin(camA) * (R - 0.02), -0.4, Math.cos(camA) * (R - 0.02)));
    ctx.label('camicia', 'Camicia', g, V(Math.sin(1.7) * (R + 0.03), 0.8, Math.cos(1.7) * (R + 0.03)));
    ctx.label('valvola', 'Sfiato', g, V(0.15, yt + 0.9, 0.05));
    ctx.label('tubo', 'Rimontaggio', g, rr(R + 0.55, 1.3));
    ctx.label('pompa', 'Pompa', g, rr(R + 0.65, floor + 0.45));
    ctx.label('portello', 'Portello', g, V(Math.sin(thD) * (R + 0.05), -0.82, Math.cos(thD) * (R + 0.05)));
    ctx.label('termometro', 'Termometro', g, V(Math.sin(thT) * (R + 0.2), 0.3, Math.cos(thT) * (R + 0.2)));
    ctx.label('scarico', 'Scarico', g, p2.clone().add(V(0, 0.05, 0)));

    ctx.tick = (dt) => { if (bubbles.visible && !ctx.reduceMotion) { place(dt); bubbles.instanceMatrix.needsUpdate = true; return true; } return false; };
    ctx.setOption = (id, on) => {
      if (id === 'trasparente') { full.visible = !on; cutG.visible = on; inside.visible = on; }
      if (id === 'bolle') bubbles.visible = on;
    };
    g.position.y = 0.25;
    ctx.camera.position.set(4.6, 1.8, 5.4); ctx.target.set(0, 0.1, 0); ctx.radius = 2.75;
    return g;
  },

  // ===================== BOTTE (BARRIQUE) =====================
  botte(ctx) {
    const g = new THREE.Group(), Rr = rng(17);
    const H = 2.2, Rm = 0.86, Re = 0.7, T = 0.05, N = 30;
    ctx.renderer.localClippingEnabled = true;
    const rAt = (y) => Rm - (Rm - Re) * Math.pow((2 * y) / H, 2);
    const prof = (off = 0, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const y = -H / 2 + (H * i) / n; return new THREE.Vector2(rAt(y) + off, y); });
    const plane = new THREE.Plane(V(0, 0, -1), 0);
    const clip = [];
    // Doghe distinte (geometrie unite, colore per doga)
    const wood = std(0xffffff, { map: woodTex('#b98650', '#5a3315', 17), vertexColors: true, roughness: 0.72 }); clip.push(wood);
    const staves = [];
    for (let k = 0; k < N; k++) {
      const gap = 0.007, w = TAU / N;
      const geo = new THREE.LatheGeometry(prof((Rr() - 0.5) * 0.006), 4, k * w + gap / 2, w - gap);
      const uv = geo.attributes.uv, off = Rr() * 0.75; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.25 + off);
      const c = 0.82 + Rr() * 0.3, cols = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < cols.length; i += 3) { cols[i] = c; cols[i + 1] = c * (0.96 + Rr() * 0.02); cols[i + 2] = c * 0.94; }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); staves.push(geo);
    }
    const staveGeo = mergeGeometries(staves); staves.forEach((s) => s.dispose());
    const staveMesh = new THREE.Mesh(staveGeo, wood);
    // Interno tostato
    const toastTex = canvasTex(256, 256, (x) => { const R2 = rng(5); x.fillStyle = '#3b2213'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { x.fillStyle = ['#2a160b', '#5a3520', '#6e4426', '#1c0f08'][(R2() * 4) | 0]; x.globalAlpha = 0.5; x.beginPath(); x.ellipse(R2() * 256, R2() * 256, 2 + R2() * 7, 1 + R2() * 3, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; }, { repeat: [6, 2] });
    const toast = std(0xffffff, { map: toastTex, roughness: 0.9, side: THREE.BackSide }); clip.push(toast);
    const inner = new THREE.Mesh(new THREE.LatheGeometry(prof(-T), 72), toast);
    // Bordo delle doghe (capruggine) e fondi
    const endGrain = std(0xa8774a, { roughness: 0.85, side: THREE.DoubleSide }); clip.push(endGrain);
    const rims = new THREE.Group();
    for (const s of [1, -1]) { const r = new THREE.Mesh(new THREE.RingGeometry(Re - T, Re + 0.003, 72), endGrain); r.rotation.x = -s * Math.PI / 2; r.position.y = (s * H) / 2; rims.add(r); }
    const headTex = canvasTex(512, 512, (x) => {
      const R2 = rng(8);
      for (let i = 0; i < 6; i++) { x.fillStyle = ['#b07a45', '#a87240', '#b8834d', '#a06c3b', '#b37d48', '#a9753f'][i]; x.fillRect((i * 512) / 6, 0, 512 / 6 + 1, 512); x.fillStyle = 'rgba(50,25,8,.6)'; x.fillRect((i * 512) / 6, 0, 2, 512); }
      for (let i = 0; i < 90; i++) { x.strokeStyle = 'rgba(80,45,15,.18)'; x.lineWidth = 1; const px = R2() * 512; x.beginPath(); x.moveTo(px, 0); x.lineTo(px + (R2() - 0.5) * 8, 512); x.stroke(); }
      x.strokeStyle = 'rgba(60,30,10,.5)'; x.lineWidth = 6; x.beginPath(); x.arc(256, 256, 238, 0, TAU); x.stroke();
      x.fillStyle = 'rgba(45,22,8,.78)'; x.textAlign = 'center'; x.font = 'bold 44px serif'; x.fillText('ROVERE', 256, 220); x.font = 'bold 34px serif'; x.fillText('225 L', 256, 275); x.font = '26px serif'; x.fillText('TOSTATURA MEDIA', 256, 325);
    });
    const headFace = std(0xffffff, { map: headTex, roughness: 0.75 }); clip.push(headFace);
    const headSide = std(0x8f6236, { roughness: 0.85 }); clip.push(headSide);
    const heads = new THREE.Group(); const hy = H / 2 - 0.06;
    const headTexB = headTex.clone(); headTexB.center.set(0.5, 0.5); headTexB.rotation = Math.PI; headTexB.needsUpdate = true;
    const headFaceB = std(0xffffff, { map: headTexB, roughness: 0.75 }); clip.push(headFaceB);
    for (const s of [1, -1]) { const fc = s === 1 ? headFace : headFaceB; const h = new THREE.Mesh(new THREE.CylinderGeometry(Re - T + 0.002, Re - T + 0.002, 0.035, 72), [headSide, fc, fc]); h.position.y = s * hy; heads.add(h); }
    // Cerchi in ferro
    const hoopTex = canvasTex(64, 64, (x) => { x.fillStyle = '#7a8087'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 200; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(40,40,45,.25)' : 'rgba(200,200,205,.2)'; x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2); } }, { repeat: [12, 1] });
    const hoopMat = std(0xffffff, { map: hoopTex, metalness: 0.85, roughness: 0.42 }); clip.push(hoopMat);
    const hoops = new THREE.Group();
    for (const s of [1, -1]) for (const [f, w] of [[0.025, 0.075], [0.13, 0.06], [0.3, 0.06]]) {
      const ya = s * (H / 2 - f * H), yb2 = ya - s * w; const lo = Math.min(ya, yb2), hi = Math.max(ya, yb2);
      const pts = [[rAt(lo) + 0.003, lo], [rAt(lo) + 0.013, lo], [rAt(hi) + 0.013, hi], [rAt(hi) + 0.003, hi]].map(([r, y]) => new THREE.Vector2(r, y));
      hoops.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 72), hoopMat));
    }
    // Cocchiume con tappo in silicone e alone di vino
    const bung = new THREE.Group();
    const bungMat = std(0xe9e3d3, { roughness: 0.55 });
    const plug = new THREE.Mesh(new THREE.LatheGeometry([[0.001, -0.05], [0.048, -0.05], [0.056, 0.0], [0.06, 0.03], [0.075, 0.035], [0.078, 0.05], [0.068, 0.062], [0.001, 0.064]].map(([r, y]) => new THREE.Vector2(r, y)), 28), bungMat);
    plug.rotation.z = -Math.PI / 2; plug.position.set(Rm, 0, 0);
    const stainTex = canvasTex(128, 128, (x) => { const gr = x.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(70,10,30,.85)'); gr.addColorStop(0.55, 'rgba(90,20,40,.4)'); gr.addColorStop(1, 'rgba(90,20,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); });
    const stainMat = std(0xffffff, { map: stainTex, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    const stain = new THREE.Mesh(new THREE.CircleGeometry(0.16, 32), stainMat); stain.rotation.y = Math.PI / 2; stain.position.set(Rm + 0.004, 0, 0);
    bung.add(plug, stain);
    ctx.mats.doghe = [wood, endGrain]; ctx.mats.fondo = [headFace, headSide]; ctx.mats.cerchi = [hoopMat]; ctx.mats.cocchiume = [bungMat, stainMat]; ctx.mats.tostatura = [toast];
    g.add(tag(staveMesh, 'doghe'), tag(rims, 'doghe'), tag(inner, 'tostatura'), tag(heads, 'fondo'), tag(hoops, 'cerchi'), tag(bung, 'cocchiume'));

    // Facce di taglio (visibili solo nella vista interna)
    const caps = new THREE.Group(); caps.visible = false;
    const band = (off0, off1) => { const a = prof(off0, 40), b = prof(off1, 40).reverse(); return a.concat(b); };
    const capWood = std(0xb48252, { roughness: 0.85, side: THREE.DoubleSide });
    const capToast = std(0x2e1a0e, { roughness: 0.95, side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const mk = (p0, p1, m) => { const pts = band(p0, p1).map((p) => new THREE.Vector2(s * p.x, p.y)); return new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), m); };
      caps.add(tag(mk(0, -T + 0.012, capWood), 'doghe'), tag(mk(-T + 0.012, -T, capToast), 'tostatura'));
      const hc = new THREE.Mesh(new THREE.PlaneGeometry(2 * (Re - T), 0.035), capWood); hc.position.y = s * hy; caps.add(tag(hc, 'fondo'));
    }
    g.add(caps);
    ctx.mats.doghe.push(capWood); ctx.mats.tostatura.push(capToast);

    g.rotation.z = Math.PI / 2; // botte sdraiata
    const wrap = new THREE.Group(); wrap.add(g); wrap.rotation.y = -0.6;
    // Sottobotte
    const rack = new THREE.Group(); const rackMat = std(0x5a3d26, { roughness: 0.85 });
    for (const z of [-0.42, 0.42]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), rackMat); b.position.set(0, -0.82, z); rack.add(b); }
    for (const x of [-1.0, 1.0]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 1.1), rackMat); b.position.set(x, -0.92, 0); rack.add(b); }
    wrap.add(rack, contactShadow(3.2, 2.2, -0.955, 0.5));
    wrap.updateMatrixWorld(true);
    plane.applyMatrix4(g.matrixWorld);

    const interior = new THREE.Group(); interior.visible = false; g.add(interior);
    const sideP = (y, phi, off = 0) => { const r = rAt(y) + off; return V(Math.sin(phi) * r, y, Math.cos(phi) * r); };
    ctx.label('doghe', 'Doghe', g, sideP(0.42, 0.25, 0.005));
    ctx.label('cerchi', 'Cerchi', g, sideP(-H / 2 + 0.3 * H - 0.03, 0.55, 0.015));
    ctx.label('fondo', 'Fondo', g, V(0.15, -hy - 0.02, 0.1));
    ctx.label('cocchiume', 'Cocchiume', g, V(Rm + 0.07, 0, 0));
    ctx.label('tostatura', 'Tostatura', interior, sideP(0.25, Math.PI + 0.5, -T - 0.005));
    ctx.setOption = (id, on) => {
      if (id === 'interno') {
        clip.forEach((m) => { m.clippingPlanes = on ? [plane] : []; m.needsUpdate = true; });
        caps.visible = on; interior.visible = on; plug.visible = !on; stain.visible = !on;
      }
    };
    ctx.camera.position.set(2.6, 1.6, 4.4); ctx.target.set(0, -0.1, 0); ctx.radius = 1.75;
    return wrap;
  },

  // ===================== VITE A GUYOT =====================
  vite(ctx) {
    const g = new THREE.Group(), R = rng(21);
    const yG = -1.8;
    // Terreno con bordo sfumato
    const soilTex = canvasTex(256, 256, (x) => {
      const gr = x.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(120,88,58,1)'); gr.addColorStop(0.7, 'rgba(110,80,52,.9)'); gr.addColorStop(1, 'rgba(110,80,52,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 110; x.fillStyle = ['rgba(70,50,32,.5)', 'rgba(150,120,90,.45)', 'rgba(90,110,50,.35)'][(Math.random() * 3) | 0]; x.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2, 2); }
    });
    const soil = new THREE.Mesh(new THREE.CircleGeometry(1, 48), std(0xffffff, { map: soilTex, transparent: true, roughness: 1, depthWrite: false }));
    soil.rotation.x = -Math.PI / 2; soil.scale.set(3.4, 1.5, 1); soil.position.set(0.75, yG, 0); soil.renderOrder = -2; g.add(soil);
    // Palo
    const postMat = std(0xffffff, { map: woodTex('#8a7560', '#3b2c1e', 31, 64, 256, false), roughness: 0.9 });
    const post = new THREE.Group();
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 3.8, 10), postMat); pm.position.set(-0.45, yG + 1.8, -0.1);
    const ptop = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.08, 10), postMat); ptop.position.set(-0.45, yG + 3.74, -0.1);
    post.add(pm, ptop); g.add(tag(post, 'palo'));
    // Fili: portante e coppie di fili mobili
    const wireMat = std(0xaab3bb, { metalness: 0.85, roughness: 0.3 });
    const wires = new THREE.Group();
    for (const [y, z] of [[-0.065, 0], [0.7, 0.14], [0.7, -0.14], [1.35, 0.14], [1.35, -0.14]]) wires.add(cylBetween(V(-2.0, y, z), V(2.7, y, z), 0.011, wireMat, 6));
    g.add(tag(wires, 'filo'));
    // Ceppo con corteccia
    const barkTex = canvasTex(128, 256, (x) => { x.fillStyle = '#5b4330'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 40; i++) { x.strokeStyle = i % 3 ? 'rgba(30,20,12,.6)' : 'rgba(150,120,90,.45)'; x.lineWidth = 1 + Math.random() * 3; let px = Math.random() * 128; x.beginPath(); x.moveTo(px, 0); for (let y = 0; y <= 256; y += 20) { px += (Math.random() - 0.5) * 6; x.lineTo(px, y); } x.stroke(); } }, { repeat: [2, 3] });
    const barkMat = std(0xffffff, { map: barkTex, roughness: 0.95 });
    const trunk = new THREE.Group();
    trunk.add(new THREE.Mesh(tubeGeo([V(0.05, yG - 0.05, 0), V(0.0, -1.2, 0.03), V(0.08, -0.7, -0.02), V(0.03, -0.35, 0.02), V(0.1, -0.12, 0)], 0.09, 0.062, 40, 10), barkMat));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), barkMat); head.scale.set(1.25, 0.9, 1); head.position.set(0.1, -0.1, 0); trunk.add(head);
    const cutMat = std(0xc7a77c, { roughness: 0.9 });
    for (const [a, b] of [[V(0.05, -0.1, 0.02), V(-0.02, 0.0, 0.08)], [V(0.15, -0.12, -0.02), V(0.2, -0.04, -0.09)]]) { trunk.add(cylBetween(a, b, 0.028, barkMat, 8)); const c = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), cutMat); c.position.copy(b); c.lookAt(b.clone().add(V().subVectors(b, a))); trunk.add(c); }
    g.add(tag(trunk, 'ceppo'));
    // Capo a frutto (tralcio di un anno) legato al filo
    const caneMat = std(0xffffff, { map: woodTex('#94603a', '#5a3418', 41, 64, 256, false), roughness: 0.65 });
    const caneG = tubeGeo([V(0.14, -0.08, 0), V(0.28, 0.07, 0.01), V(0.5, 0.03, 0.015), V(0.85, -0.02, 0.015), V(1.35, -0.03, 0.015), V(1.9, -0.025, 0.015)], 0.03, 0.016, 60, 8);
    const capo = new THREE.Group(); capo.add(new THREE.Mesh(caneG, caneMat));
    const caneCurve = caneG.userData.curve;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), caneMat); tip.position.copy(caneCurve.getPointAt(1)); capo.add(tip);
    const tieMat = std(0x3f7d3a, { roughness: 0.6 });
    for (const u of [0.5, 0.78, 0.97]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 16), tieMat); t.position.copy(caneCurve.getPointAt(u)).add(V(0, -0.02, 0)); t.rotation.y = Math.PI / 2; capo.add(t); }
    // Sperone (2 gemme)
    const spurG = tubeGeo([V(0.07, -0.08, 0), V(-0.04, 0.03, 0.02), V(-0.1, 0.17, 0.02)], 0.028, 0.024, 16, 8);
    const sperone = new THREE.Group(); sperone.add(new THREE.Mesh(spurG, caneMat));
    const spurEnd = new THREE.Mesh(new THREE.CircleGeometry(0.024, 10), cutMat); const spurCurve = spurG.userData.curve; const se = spurCurve.getPointAt(1);
    spurEnd.position.copy(se); spurEnd.lookAt(se.clone().add(spurCurve.getTangentAt(1))); sperone.add(spurEnd);
    // Nodi e gemme
    const budMat = std(0x6b4a2e, { roughness: 0.85 });
    const budGeo = new THREE.ConeGeometry(0.02, 0.055, 8);
    const buds = []; const nodeMeshes = new THREE.Group();
    const addNode = (curve, u, side, grp) => {
      const p = curve.getPointAt(u); const n = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), caneMat); n.position.copy(p); grp.add(n);
      const b = new THREE.Mesh(budGeo, budMat); b.position.copy(p).add(V(0, 0.035, side * 0.012)); b.rotation.x = side * 0.35; nodeMeshes.add(b); buds.push(p.clone().add(V(0, 0.04, side * 0.01)));
    };
    for (let i = 0; i < 9; i++) addNode(caneCurve, 0.16 + i * 0.095, i % 2 ? 1 : -1, capo);
    for (const u of [0.45, 0.85]) addNode(spurCurve, u, u > 0.5 ? 1 : -1, sperone);
    g.add(tag(capo, 'capo'), tag(sperone, 'sperone'), tag(nodeMeshes, 'gemme'));

    // Chioma: germogli, foglie e grappoli (nascosti nella vista invernale)
    const canopy = new THREE.Group(); g.add(canopy);
    const shootMat = std(0x6f9038, { roughness: 0.6 });
    const shootGeos = [], leafM = [], clusterM = [];
    buds.forEach((b, i) => {
      const L = 1.45 + R() * 0.4, dz = (R() - 0.5) * 0.16, dx = (R() - 0.5) * 0.2;
      const pts = [b, b.clone().add(V(dx * 0.3, 0.35, dz * 0.4)), b.clone().add(V(dx * 0.7, 0.9, dz)), b.clone().add(V(dx + (R() - 0.5) * 0.15, L, dz * 0.6 + (R() - 0.5) * 0.12))];
      const geo = tubeGeo(pts, 0.02, 0.007, 24, 6); shootGeos.push(geo); const cu = geo.userData.curve;
      [0.17, 0.31, 0.45, 0.58, 0.7, 0.81, 0.91].forEach((t, k) => {
        const p = cu.getPointAt(t), side = (k + i) % 2 ? 1 : -1;
        const dir = V((R() - 0.5) * 0.6, 0.55, side * 0.85).normalize();
        const zA = V(0, -0.3, side).normalize(); const xA = V().crossVectors(dir, zA).normalize(); zA.crossVectors(xA, dir).normalize();
        const s = (t > 0.85 ? 0.2 : 0.3 + 0.12 * Math.sin(t * Math.PI)) * (0.85 + R() * 0.3);
        const m = new THREE.Matrix4().makeBasis(xA, dir, zA).multiply(new THREE.Matrix4().makeRotationY((R() - 0.5) * 0.6)).scale(V(s, s, s)); m.setPosition(p);
        leafM.push([m, t]);
        if ((k === 0 || (k === 1 && R() > 0.45)) && i < 11) {
          const cm = new THREE.Matrix4().compose(p.clone().add(V((R() - 0.5) * 0.05, -0.03, -side * 0.07)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-side * 0.25, R() * TAU, (R() - 0.5) * 0.2)), V(1, 1, 1).multiplyScalar(0.9 + R() * 0.3));
          clusterM.push(cm);
        }
      });
    });
    const shoots = new THREE.Mesh(mergeGeometries(shootGeos), shootMat); shootGeos.forEach((s) => s.dispose());
    const leafMat = std(0xffffff, { map: leafTexture(), side: THREE.DoubleSide, roughness: 0.65 });
    const leaves = new THREE.InstancedMesh(leafGeometry(), leafMat, leafM.length);
    const col = new THREE.Color();
    leafM.forEach(([m, t], i) => { leaves.setMatrixAt(i, m); const y = Math.max(0, t - 0.7) * 2; leaves.setColorAt(i, col.setRGB(0.85 + R() * 0.2 + y * 0.3, 0.9 + R() * 0.15 + y * 0.2, 0.8 + R() * 0.1)); });
    // Grappolo semplificato (geometria unita) ripetuto con InstancedMesh
    const parts = []; const Rc = rng(5);
    parts.push(new THREE.CylinderGeometry(0.008, 0.01, 0.12, 5).translate(0, -0.06, 0));
    for (let i = 0; i < 30; i++) { const t = i / 30, y = -0.1 - t * 0.3, r = 0.075 * (1 - t) + 0.02; const a = i * 2.4; const s = 0.034 + Rc() * 0.006; parts.push(new THREE.SphereGeometry(s, 8, 6).translate(Math.cos(a) * r * (0.6 + Rc() * 0.4), y, Math.sin(a) * r * (0.6 + Rc() * 0.4))); }
    const cgeo = mergeGeometries(parts); parts.forEach((p) => p.dispose());
    const clusterMat = bloom(0x40204f);
    const clusters = new THREE.InstancedMesh(cgeo, clusterMat, clusterM.length); clusterM.forEach((m, i) => clusters.setMatrixAt(i, m));
    canopy.add(tag(shoots, 'germogli'), tag(leaves, 'foglie'), tag(clusters, 'grappoli'));
    g.add(contactShadow(2.2, 1.2, yG + 0.005, 0.35));

    ctx.mats.ceppo = [barkMat]; ctx.mats.capo = [caneMat]; ctx.mats.sperone = [caneMat, cutMat]; ctx.mats.gemme = [budMat];
    ctx.mats.germogli = [shootMat]; ctx.mats.foglie = [leafMat]; ctx.mats.grappoli = [clusterMat]; ctx.mats.filo = [wireMat]; ctx.mats.palo = [postMat];
    ctx.label('ceppo', 'Ceppo', g, V(0.06, -1.0, 0.05));
    ctx.label('capo', 'Capo a frutto', g, caneCurve.getPointAt(0.62));
    ctx.label('sperone', 'Sperone', g, se.clone().add(V(0, 0.02, 0)));
    ctx.label('gemme', 'Gemme', g, buds[8]);
    ctx.label('palo', 'Palo', g, V(-0.45, 1.75, -0.04));
    ctx.label('filo', 'Fili', g, V(2.45, 0.7, 0.14));
    const lm = new THREE.Vector3().setFromMatrixPosition(leafM[5 * 7 + 4][0]);
    ctx.label('foglie', 'Foglie', canopy, lm.add(V(0, 0.15, 0.1)));
    ctx.label('germogli', 'Germogli', canopy, buds[3].clone().add(V(0.02, 1.05, 0)));
    if (clusterM.length) ctx.label('grappoli', 'Grappoli', canopy, new THREE.Vector3().setFromMatrixPosition(clusterM[Math.min(6, clusterM.length - 1)]).add(V(0, -0.2, 0.05)));
    ctx.tick = (dt, t) => { if (ctx.reduceMotion || !canopy.visible) return false; canopy.rotation.x = 0.018 * Math.sin(t * 1.1); canopy.rotation.z = 0.006 * Math.sin(t * 0.7); return true; };
    ctx.setOption = (id, on) => { if (id === 'inverno') canopy.visible = !on; };
    g.position.x = -0.7;
    ctx.camera.position.set(2.4, 0.9, 6.2); ctx.target.set(0, 0.0, 0); ctx.radius = 2.45;
    return g;
  },

  // ===================== PRESSA PNEUMATICA A MEMBRANA =====================
  torchio(ctx) {
    const g = new THREE.Group();
    ctx.renderer.localClippingEnabled = true;
    const L = 3.0, Rd = 0.82, cy = 0.35, yG = -1.25;
    const plane = new THREE.Plane(V(1, 0, 0), 0);
    const clip = [];
    const brushed = brushedTex();
    const drumMat = std(0xffffff, { map: brushed, metalness: 1, roughness: 0.34, side: THREE.DoubleSide }); clip.push(drumMat);
    const ringMat = std(0xb5bec6, { metalness: 1, roughness: 0.28 }); clip.push(ringMat);
    const drum = new THREE.Group();
    const shellGeo = new THREE.CylinderGeometry(Rd, Rd, L, 72, 1, true).rotateZ(Math.PI / 2);
    const shellM = new THREE.Mesh(shellGeo, drumMat); shellM.position.y = cy; drum.add(shellM);
    const dish = new THREE.LatheGeometry([[0.001, 0.17], [0.3, 0.155], [0.55, 0.11], [0.74, 0.045], [Rd, 0.0]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
    for (const s of [1, -1]) {
      const d = new THREE.Mesh(dish.clone().rotateZ(-s * Math.PI / 2), drumMat); d.position.set((s * L) / 2, cy, 0); drum.add(d);
      for (const x of [s * 1.45, s * 0.75]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(Rd + 0.018, Rd + 0.018, 0.06, 72, 1, true).rotateZ(Math.PI / 2), ringMat); r.position.set(x, cy, 0); drum.add(r); }
    }
    dish.dispose();
    const capRing = new THREE.Mesh(new THREE.RingGeometry(Rd - 0.028, Rd + 0.002, 72), std(0x8c959e, { metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }));
    capRing.rotation.y = -Math.PI / 2; capRing.position.set(-0.001, cy, 0);
    // Portello di carico
    const doorMat = std(0xe8edf1, { metalness: 1, roughness: 0.2, side: THREE.DoubleSide });
    const door = new THREE.Group();
    const dp = new THREE.Mesh(new THREE.CylinderGeometry(Rd + 0.015, Rd + 0.015, 0.8, 16, 1, true, 1.5 * Math.PI - 0.34, 0.68).rotateZ(-Math.PI / 2), doorMat); dp.position.set(0.75, cy, 0);
    door.add(dp);
    for (const z of [-0.2, 0.2]) door.add(pipe([V(0.55, cy + Rd + 0.01, z), V(0.55, cy + Rd + 0.08, z), V(0.95, cy + Rd + 0.08, z), V(0.95, cy + Rd + 0.01, z)], 0.014, doorMat, 8));
    drum.add(tag(door, 'portello'));
    g.add(tag(drum, 'tamburo'));

    // Membrana (superficie aggiornata a ogni fotogramma) e vinacce in sezione
    const NS = 32, NX = 12;
    const memGeo = new THREE.BufferGeometry();
    const memPos = new Float32Array((NS + 1) * (NX + 1) * 3); const idx = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    memGeo.setAttribute('position', new THREE.BufferAttribute(memPos, 3)); memGeo.setIndex(idx);
    const memMat = phys(0xd4dde6, { roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide }); clip.push(memMat);
    const membrane = new THREE.Mesh(memGeo, memMat);
    const edgeGeo = new THREE.BufferGeometry(); const edgePos = new Float32Array((NS + 1) * 2 * 3); const eIdx = [];
    for (let j = 0; j < NS; j++) { const a = j * 2; eIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3)); edgeGeo.setIndex(eIdx);
    const memEdgeMat = std(0x9fb0c2, { roughness: 0.5, side: THREE.DoubleSide });
    const memEdge = new THREE.Mesh(edgeGeo, memEdgeMat);
    const pomTex = canvasTex(256, 256, (x) => { const Rr = rng(12); x.fillStyle = '#9a9a45'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1100; i++) { x.fillStyle = ['#b7b25a', '#7e7a32', '#c9c26e', '#6a5a2a', '#a49040'][(Rr() * 5) | 0]; x.beginPath(); x.ellipse(Rr() * 256, Rr() * 256, 2 + Rr() * 6, 1 + Rr() * 3, Rr() * 3, 0, TAU); x.fill(); } for (let i = 0; i < 90; i++) { x.fillStyle = '#5a3a1a'; x.beginPath(); x.ellipse(Rr() * 256, Rr() * 256, 2.5, 3.5, Rr() * 3, 0, TAU); x.fill(); } });
    const pomGeo = new THREE.BufferGeometry(); const pomPos = new Float32Array((NS + 1) * 2 * 3), pomUV = new Float32Array((NS + 1) * 2 * 2);
    pomGeo.setAttribute('position', new THREE.BufferAttribute(pomPos, 3)); pomGeo.setAttribute('uv', new THREE.BufferAttribute(pomUV, 2)); pomGeo.setIndex(eIdx.slice());
    const pomMat = std(0xffffff, { map: pomTex, roughness: 0.9, side: THREE.DoubleSide });
    const pomace = new THREE.Mesh(pomGeo, pomMat);
    const memAt = (s, k) => { const a = Math.PI * s, sn = Math.sin(a); return [cy + Rd * 0.985 * sn * (1 - 1.72 * k), Rd * 0.985 * Math.cos(a) * (1 - 0.05 * k * sn)]; };
    const setK = (k) => {
      for (let i = 0; i <= NX; i++) { const x = -L / 2 + 0.03 + ((L - 0.06) * i) / NX; for (let j = 0; j <= NS; j++) { const [y, z] = memAt(j / NS, k * (1 - Math.pow(Math.abs(x) / (L / 2), 6))); const o = (i * (NS + 1) + j) * 3; memPos[o] = x; memPos[o + 1] = y; memPos[o + 2] = z; } }
      for (let j = 0; j <= NS; j++) {
        const s = j / NS, [y, z] = memAt(s, k), a = Math.PI * s;
        const ly = cy - (Rd - 0.07) * Math.sin(a), lz = (Rd - 0.07) * Math.cos(a);
        edgePos.set([-0.002, y, z, -0.002, y + 0.03, z], j * 6);
        const py = Math.min(y - 0.008, cy), pz = z * 0.97;
        pomPos.set([-0.003, py, pz, -0.003, ly, lz], j * 6);
        pomUV.set([pz / 2 + 0.5, (py - cy) / 2 + 0.5, lz / 2 + 0.5, (ly - cy) / 2 + 0.5], j * 4);
      }
      memGeo.attributes.position.needsUpdate = true; memGeo.computeVertexNormals(); memGeo.computeBoundingSphere();
      edgeGeo.attributes.position.needsUpdate = true; edgeGeo.computeVertexNormals(); edgeGeo.computeBoundingSphere();
      pomGeo.attributes.position.needsUpdate = true; pomGeo.attributes.uv.needsUpdate = true; pomGeo.computeVertexNormals(); pomGeo.computeBoundingSphere();
      memAnchor.position.set(0, memAt(0.5, k)[0] + 0.03, 0.05);
      pomAnchor.position.set(0, (memAt(0.5, k)[0] + cy - Rd) / 2 - 0.02, -0.15);
    };
    // Canali di sgrondo
    const chanTex = canvasTex(256, 32, (x) => { x.fillStyle = '#b9c1c8'; x.fillRect(0, 0, 256, 32); x.fillStyle = '#2a2f33'; for (let i = 0; i < 40; i++) x.fillRect(i * 6.4 + 1, 12, 3, 8); }, { repeat: [6, 1] });
    const chanMat = std(0xffffff, { map: chanTex, metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide }); clip.push(chanMat);
    const channels = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const psi = i * 0.33, r = Rd - 0.035;
      const c = new THREE.Mesh(new THREE.BoxGeometry(L - 0.1, 0.04, 0.08), chanMat); c.position.set(0, cy - r * Math.cos(psi), r * Math.sin(psi)); c.rotation.x = -psi; channels.add(c);
    }
    const cutOnly = new THREE.Group(); // visibile solo in sezione
    cutOnly.add(capRing, tag(memEdge, 'membrana'), tag(pomace, 'vinacce'));
    g.add(tag(membrane, 'membrana'), tag(channels, 'canali'), cutOnly);
    capRing.userData.part = 'tamburo';

    // Telaio, vasca, mosto, aria compressa
    const frameMat = std(0x50585f, { metalness: 0.5, roughness: 0.5 });
    const frame = new THREE.Group();
    const boxBetween = (a, b, w, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, w), mat); m.scale.y = orientBetween(m, a, b); return m; };
    for (const s of [1, -1]) {
      const x = s * 1.95;
      frame.add(boxBetween(V(x, yG + 0.1, 0.6), V(x, cy, 0.05), 0.1, frameMat), boxBetween(V(x, yG + 0.1, -0.6), V(x, cy, -0.05), 0.1, frameMat));
      const bear = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 24).rotateZ(Math.PI / 2), frameMat); bear.position.set(x, cy, 0); frame.add(bear);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 16).rotateZ(Math.PI / 2), ringMat); axle.position.set(s * 1.8, cy, 0); frame.add(axle);
    }
    for (const z of [0.62, -0.62]) { const r = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 0.12), frameMat); r.position.set(0.35, yG + 0.06, z); frame.add(r); }
    for (const x of [-1.2, 1.2]) for (const z of [0.5, -0.5]) frame.add(boxBetween(V(x, yG + 0.12, z), V(x, -0.96, z), 0.06, frameMat));
    g.add(tag(frame, 'telaio'));
    const trayMat = std(0xffffff, { map: brushed, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
    const tray = new THREE.Group();
    const tb = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.03, 1.24), trayMat); tb.position.set(0, -0.96, 0); tray.add(tb);
    for (const [w, d, x, z] of [[2.9, 0.03, 0, 0.62], [2.9, 0.03, 0, -0.62], [0.03, 1.24, 1.45, 0], [0.03, 1.24, -1.45, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, d), trayMat); m.position.set(x, -0.81, z); tray.add(m); }
    tray.add(pipe([V(1.45, -0.9, 0), V(1.62, -0.9, 0), V(1.62, -1.1, 0)], 0.045, trayMat));
    g.add(tag(tray, 'vasca'));
    const mustMat = phys(0xd8c25a, { roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.88 });
    const must = new THREE.Mesh(new THREE.BoxGeometry(2.84, 0.1, 1.18), mustMat); must.position.set(0, -0.9, 0);
    const ND = 36;
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), mustMat, ND);
    const dd = Array.from({ length: ND }, () => ({ x: (Math.random() - 0.5) * 2.6, z: (Math.random() - 0.5) * 0.4, y: -0.85 + Math.random() * (cy - Rd + 0.83), v: 1.2 + Math.random() * 0.8 }));
    const m4 = new THREE.Matrix4(), dq = new THREE.Quaternion(), dsc = V(1, 1.8, 1), dpos = V();
    const placeDrops = (dt) => dd.forEach((d, i) => { d.y -= d.v * dt; if (d.y < -0.85) { d.y = cy - Rd - 0.02; d.x = (Math.random() - 0.5) * 2.6; } m4.compose(dpos.set(d.x, d.y, d.z), dq, dsc); drops.setMatrixAt(i, m4); });
    placeDrops(0);
    g.add(tag(must, 'mosto'), tag(drops, 'mosto'));
    const airMat = std(0x2b3a55, { roughness: 0.55 });
    const air = new THREE.Group();
    const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 16).rotateZ(Math.PI / 2), std(0xc8a040, { metalness: 0.8, roughness: 0.3 })); joint.position.set(2.1, cy, 0);
    air.add(joint, new THREE.Mesh(tubeGeo([V(2.18, cy, 0), V(2.4, cy - 0.05, 0.05), V(2.5, -0.3, 0.12), V(2.45, yG + 0.62, 0.15)], 0.035, 0.035, 30, 8), airMat));
    const comp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.7), std(0x3d6f9a, { metalness: 0.3, roughness: 0.45 })); comp.position.set(2.45, yG + 0.37, 0.1);
    air.add(comp); g.add(tag(air, 'aria'));
    ctx.mats.aria = [airMat, joint.material, comp.material];
    // Quadro comandi (decorativo)
    const panelTex = canvasTex(128, 128, (x) => { x.fillStyle = '#e8ecef'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#1d2a36'; x.fillRect(16, 14, 96, 40); x.fillStyle = '#5cd17a'; x.font = 'bold 16px monospace'; x.fillText('1,2 bar', 26, 40); [['#2ecc71', 36], ['#e74c3c', 64], ['#f1c40f', 92]].forEach(([c, px]) => { x.fillStyle = c; x.beginPath(); x.arc(px, 86, 10, 0, TAU); x.fill(); }); });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.45), [std(0xd0d5da), std(0xffffff, { map: panelTex }), std(0xd0d5da), std(0xd0d5da), std(0xd0d5da), std(0xd0d5da)]);
    panel.position.set(2.55, 0.55, -0.45); g.add(panel, cylBetween(V(2.6, yG + 0.12, -0.45), V(2.6, 0.3, -0.45), 0.03, frameMat));
    g.add(contactShadow(6, 2.6, yG + 0.004, 0.45));

    const memAnchor = new THREE.Object3D(), pomAnchor = new THREE.Object3D(); cutOnly.add(memAnchor, pomAnchor);
    setK(0.55);
    ctx.mats.tamburo = [drumMat, ringMat, capRing.material]; ctx.mats.membrana = [memMat, memEdgeMat]; ctx.mats.vinacce = [pomMat]; ctx.mats.canali = [chanMat];
    ctx.mats.portello = [doorMat]; ctx.mats.telaio = [frameMat]; ctx.mats.vasca = [trayMat]; ctx.mats.mosto = [mustMat];
    ctx.label('tamburo', 'Tamburo', g, V(1.25, cy + Rd * 0.72, Rd * 0.72));
    ctx.label('membrana', 'Membrana', memAnchor, V());
    ctx.label('vinacce', 'Vinacce', pomAnchor, V());
    ctx.label('canali', 'Canali di sgrondo', cutOnly, V(0, cy - Rd + 0.06, 0.38));
    ctx.label('portello', 'Portello', g, V(0.75, cy + Rd + 0.1, 0));
    ctx.label('mosto', 'Mosto', g, V(-0.6, -0.85, 0.3));
    ctx.label('vasca', 'Vasca', g, V(-1.1, -0.68, 0.62));
    ctx.label('telaio', 'Telaio', g, V(-1.95, -0.6, 0.4));
    ctx.label('aria', 'Aria compressa', g, V(2.48, -0.2, 0.13));
    let running = true, time = 0;
    ctx.tick = (dt) => {
      if (ctx.reduceMotion || !running) return false;
      time += dt; const k = 0.3 + 0.5 * (0.5 - 0.5 * Math.cos((time * TAU) / 7));
      setK(k); placeDrops(dt); drops.instanceMatrix.needsUpdate = true; return true;
    };
    ctx.setOption = (id, on) => {
      if (id === 'sezione') { clip.forEach((m) => { m.clippingPlanes = on ? [plane] : []; m.needsUpdate = true; }); cutOnly.visible = on; }
      if (id === 'ciclo') running = on;
    };
    ctx.camera.position.set(-4.4, 1.9, 3.6); ctx.target.set(0.35, -0.15, 0); ctx.radius = 2.9;
    return g;
  },

  // ===================== BOTTIGLIA DI SPUMANTE =====================
  bottiglia(ctx) {
    const g = new THREE.Group();
    ctx.renderer.localClippingEnabled = true;
    const plane = new THREE.Plane(V(0, 0, -1), 0);
    const v2 = (a) => a.map(([r, y]) => new THREE.Vector2(r, y));
    const outerUp = new THREE.SplineCurve(v2([[0.001, 0.4], [0.12, 0.37], [0.26, 0.26], [0.38, 0.12], [0.47, 0.025], [0.53, 0.0], [0.585, 0.02], [0.613, 0.09], [0.62, 0.22], [0.62, 1.2], [0.62, 2.15], [0.61, 2.4], [0.56, 2.65], [0.45, 2.92], [0.33, 3.18], [0.245, 3.42], [0.21, 3.65], [0.205, 3.98], [0.212, 4.02], [0.25, 4.05], [0.258, 4.12], [0.252, 4.19], [0.232, 4.235], [0.205, 4.25]])).getPoints(140);
    const innerDown = new THREE.SplineCurve(v2([[0.152, 4.25], [0.152, 4.2], [0.152, 3.95], [0.158, 3.65], [0.19, 3.4], [0.28, 3.16], [0.4, 2.9], [0.51, 2.64], [0.56, 2.4], [0.568, 2.15], [0.568, 1.2], [0.568, 0.3], [0.555, 0.17], [0.5, 0.115], [0.42, 0.15], [0.3, 0.28], [0.15, 0.42], [0.001, 0.47]])).getPoints(120);
    const split = 0.5;
    const oi = outerUp.findIndex((p) => p.y >= split), ii = innerDown.findIndex((p) => p.y < split);
    const body = [new THREE.Vector2(0.62, split), ...outerUp.slice(oi), ...innerDown.slice(0, ii), new THREE.Vector2(0.568, split)];
    const base = [...outerUp.slice(0, oi), new THREE.Vector2(0.62, split), new THREE.Vector2(0.568, split), ...innerDown.slice(ii)];
    const innerUp = innerDown.slice().reverse();
    const rIn = (y) => { for (let i = innerUp.length - 1; i > 0; i--) { const a = innerUp[i - 1], b = innerUp[i]; if (a.y <= y && b.y >= y && a.y > 0.3) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1); } return 0.15; };
    const level = 3.3, corkBot = 3.6;
    const upTo = (y0, y1, k = 0.996) => { const pts = []; for (const p of innerUp) { if (p.y > y1 && pts.length && pts[pts.length - 1].y >= 0.3) break; if (p.y >= y0 || pts.length || p.x < 0.01) pts.push(new THREE.Vector2(p.x * k, p.y)); } return pts; };
    // Vetro
    const glassMat = phys(0x2f6b3a, { roughness: 0.06, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05 });
    const baseMat = glassMat.clone(); baseMat.clippingPlanes = [plane]; glassMat.clippingPlanes = [plane];
    const glass = new THREE.Mesh(new THREE.LatheGeometry(body.concat([body[0]]), 64), glassMat); glass.renderOrder = 3;
    const punt = new THREE.Mesh(new THREE.LatheGeometry(base.concat([base[0]]), 64), baseMat); punt.renderOrder = 3;
    const capMat = phys(0x2a5e33, { roughness: 0.1, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
    const capBaseMat = capMat.clone();
    const mirrorShapes = (pts) => [new THREE.Shape(pts), new THREE.Shape(pts.map((p) => new THREE.Vector2(-p.x, p.y)))];
    const glassCap = new THREE.Mesh(new THREE.ShapeGeometry(mirrorShapes(body)), capMat); glassCap.renderOrder = 4;
    const baseCap = new THREE.Mesh(new THREE.ShapeGeometry(mirrorShapes(base)), capBaseMat); baseCap.renderOrder = 4;
    // Vino (trasparente) e spazio di testa
    const winePts = upTo(0, level).filter((p) => p.y <= level); winePts.push(new THREE.Vector2(rIn(level) * 0.996, level), new THREE.Vector2(0.001, level));
    const wineMat = phys(0xf2d77a, { roughness: 0.08, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: [plane] });
    const wine = new THREE.Mesh(new THREE.LatheGeometry(winePts, 64), wineMat); wine.renderOrder = 1;
    const fullW = winePts.concat(winePts.slice().reverse().map((p) => new THREE.Vector2(-p.x, p.y)));
    const wineCapMat = phys(0xf5dc85, { roughness: 0.1, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
    const wineCap = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(fullW)), wineCapMat); wineCap.renderOrder = 2;
    const hs = [new THREE.Vector2(0.001, level), new THREE.Vector2(rIn(level) * 0.996, level)];
    for (let y = level + 0.03; y < corkBot; y += 0.03) hs.push(new THREE.Vector2(rIn(y) * 0.996, y));
    hs.push(new THREE.Vector2(rIn(corkBot) * 0.996, corkBot), new THREE.Vector2(0.001, corkBot));
    const gasMat = std(0xdfeaf5, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, clippingPlanes: [plane] });
    const gas = new THREE.Mesh(new THREE.LatheGeometry(hs, 48), gasMat); gas.renderOrder = 1;
    // Tappo a fungo: agglomerato + due rondelle di sughero naturale
    const corkProf = [new THREE.Vector2(0.001, corkBot)];
    for (let y = corkBot; y <= 4.25; y += 0.05) corkProf.push(new THREE.Vector2(rIn(y) * 1.0, y));
    corkProf.push(...v2([[0.152, 4.25], [0.215, 4.258], [0.235, 4.3], [0.238, 4.45], [0.232, 4.56], [0.2, 4.61], [0.12, 4.63], [0.001, 4.635]]));
    const granTex = (w, h, discs) => canvasTex(w, h, (x) => {
      const Rr = rng(77); x.fillStyle = '#c08b55'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < w * h / 18; i++) { x.fillStyle = ['#a8743f', '#d2a06a', '#8a5a2c', '#c99660', '#b07d48'][(Rr() * 5) | 0]; x.beginPath(); x.ellipse(Rr() * w, Rr() * h, 1 + Rr() * 2.5, 1 + Rr() * 2, Rr() * 3, 0, TAU); x.fill(); }
      if (discs) { const v = (y) => h * (1 - (y - 3.58) / 1.08); for (const [y0, y1] of [[3.6, 3.72], [3.72, 3.84]]) { x.fillStyle = '#d7b07c'; x.fillRect(0, v(y1), w, v(y0) - v(y1)); for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(110,70,35,.6)'; x.fillRect(Rr() * w, v(y1) + Rr() * (v(y0) - v(y1)), 3, 1.2); } x.fillStyle = 'rgba(90,55,25,.7)'; x.fillRect(0, v(y1) - 1, w, 2); } }
    });
    const corkMat = std(0xffffff, { map: granTex(128, 128, false), roughness: 0.9, clippingPlanes: [plane] });
    corkMat.map.wrapS = corkMat.map.wrapT = THREE.RepeatWrapping; corkMat.map.repeat.set(3, 2);
    const cork = new THREE.Mesh(new THREE.LatheGeometry(corkProf, 48), corkMat);
    const corkFull = corkProf.concat(corkProf.slice().reverse().map((p) => new THREE.Vector2(-p.x, p.y)));
    const corkCapGeo = new THREE.ShapeGeometry(new THREE.Shape(corkFull));
    { const p = corkCapGeo.attributes.position, uv = corkCapGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.25) / 0.5, (p.getY(i) - 3.58) / 1.08); }
    const corkCapMat = std(0xffffff, { map: granTex(128, 280, true), roughness: 0.9, side: THREE.DoubleSide });
    const corkCap = new THREE.Mesh(corkCapGeo, corkCapMat); corkCap.position.z = 0.001;
    // Placchetta e gabbietta (muselet)
    const plateTex = canvasTex(128, 128, (x) => { x.fillStyle = '#c9a24a'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#8a6a22'; x.lineWidth = 3; for (const r of [58, 44]) { x.beginPath(); x.arc(64, 64, r, 0, TAU); x.stroke(); } x.fillStyle = '#7a5a1a'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.fillText('MC', 64, 75); });
    const plateMat = std(0xffffff, { map: plateTex, metalness: 0.85, roughness: 0.3 });
    const plateSide = std(0xc9a24a, { metalness: 0.9, roughness: 0.3 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.016, 40), [plateSide, plateMat, plateSide]); plate.position.y = 4.645;
    const wireMat = std(0xd0d3d8, { metalness: 0.9, roughness: 0.28 });
    const cage = new THREE.Group();
    const legPath = [[0.15, 4.652], [0.222, 4.615], [0.244, 4.5], [0.246, 4.32], [0.272, 4.2], [0.274, 4.1], [0.255, 4.0], [0.217, 3.975]];
    for (let k = 0; k < 4; k++) for (const d of [-0.07, 0.07]) {
      const a = Math.PI / 4 + (k * Math.PI) / 2 + d * (1 - 0.5);
      cage.add(new THREE.Mesh(tubeGeo(legPath.map(([r, y], i) => { const aa = a - d * (i / (legPath.length - 1)) * 0.8; return V(Math.cos(aa) * r, y, Math.sin(aa) * r); }), 0.0075, 0.0075, 24, 5), wireMat));
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.217, 0.009, 6, 48), wireMat); collar.rotation.x = Math.PI / 2; collar.position.y = 3.975; cage.add(collar);
    cage.add(new THREE.Mesh(tubeGeo([V(0.21, 3.975, 0.06), V(0.3, 3.95, 0.07), V(0.37, 3.9, 0.04), V(0.4, 3.85, 0), V(0.37, 3.8, -0.04), V(0.3, 3.85, -0.05), V(0.21, 3.975, -0.06)], 0.009, 0.009, 30, 5), wireMat));
    // Perlage (bollicine) che sale dal fondo
    const NB = 70, bubMat = std(0xffffff, { roughness: 0.1, emissive: 0x444444, clippingPlanes: [plane] });
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.016, 8, 6), bubMat, NB);
    const streams = [[0.02, -0.05], [0.25, -0.2], [-0.3, -0.12], [0.1, -0.38], [-0.15, -0.3], [0.38, -0.05], [-0.42, -0.25]];
    const bd = Array.from({ length: NB }, (_, i) => ({ s: streams[i % streams.length], y: 0.5 + Math.random() * (level - 0.6), v: 0.35 + Math.random() * 0.25 }));
    const m4 = new THREE.Matrix4(), bq = new THREE.Quaternion(), bs = V(), bp = V();
    const placeB = (dt) => bd.forEach((b, i) => { b.y += b.v * dt; if (b.y > level - 0.03) b.y = 0.5; const sc = 0.6 + (b.y / level) * 0.9; m4.compose(bp.set(b.s[0] + Math.sin(b.y * 9 + i) * 0.01, b.y, b.s[1]), bq, bs.set(sc, sc, sc)); bubbles.setMatrixAt(i, m4); });
    placeB(0);

    const caps = new THREE.Group(); caps.add(tag(glassCap, 'vetro'), tag(baseCap, 'fondo'), tag(wineCap, 'vino'), tag(corkCap, 'tappo'));
    g.add(tag(glass, 'vetro'), tag(punt, 'fondo'), tag(wine, 'vino'), tag(gas, 'spazio'), tag(cork, 'tappo'), tag(plate, 'placchetta'), tag(cage, 'gabbietta'), tag(bubbles, 'perlage'), caps);
    g.add(contactShadow(2.0, 2.0, 0.003, 0.5));
    ctx.mats.vetro = [glassMat, capMat]; ctx.mats.fondo = [baseMat, capBaseMat]; ctx.mats.vino = [wineMat, wineCapMat]; ctx.mats.spazio = [gasMat];
    ctx.mats.tappo = [corkMat, corkCapMat]; ctx.mats.placchetta = [plateMat, plateSide]; ctx.mats.gabbietta = [wireMat]; ctx.mats.perlage = [bubMat];
    const clip = [glassMat, baseMat, wineMat, gasMat, corkMat, bubMat];
    ctx.label('vetro', 'Vetro spesso', g, V(0.5, 2.75, 0));
    ctx.label('fondo', 'Fondo concavo', g, V(0.0, 0.43, 0));
    ctx.label('vino', 'Vino', g, V(-0.3, 1.5, 0));
    ctx.label('perlage', 'Perlage', g, V(0.25, 2.2, -0.2));
    ctx.label('spazio', 'Spazio di testa', g, V(0, 3.45, 0));
    ctx.label('tappo', 'Tappo', g, V(0.0, 4.0, 0));
    ctx.label('placchetta', 'Placchetta', g, V(0, 4.66, 0));
    ctx.label('gabbietta', 'Gabbietta', g, V(0.39, 3.84, 0.02));
    ctx.tick = (dt) => { if (ctx.reduceMotion || !bubbles.visible) return false; placeB(dt); bubbles.instanceMatrix.needsUpdate = true; return true; };
    ctx.setOption = (id, on) => {
      if (id === 'sezione') { clip.forEach((m) => { m.clippingPlanes = on ? [plane] : []; m.needsUpdate = true; }); caps.visible = on; }
      if (id === 'perlage') bubbles.visible = on;
    };
    g.position.y = -2.3;
    ctx.camera.position.set(2.0, 1.0, 6.4); ctx.target.set(0, 0.05, 0); ctx.radius = 2.4;
    return g;
  },
};

// ---------- Etichette (HTML sopra il canvas, nessuna dipendenza) ----------
function makeLabels(host, onPick) {
  const items = []; let layer = null, on = false, sel = null;
  const v = V();
  const style = (L) => {
    const s = L.part === sel;
    L.pill.style.background = s ? '#ffd27a' : 'rgba(255,255,255,.93)';
    L.pill.style.borderColor = s ? '#b36b00' : 'rgba(0,0,0,.18)';
  };
  const build = () => {
    layer = document.createElement('div'); layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1;';
    for (const L of items) {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;will-change:transform;';
      const pill = document.createElement('div'); pill.textContent = L.text;
      pill.style.cssText = 'font:600 12px/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:0;color:#1d1d1f;padding:3px 9px;border-radius:999px;border:1.5px solid rgba(0,0,0,.18);box-shadow:0 1px 4px rgba(0,0,0,.28);white-space:nowrap;pointer-events:auto;cursor:pointer;user-select:none;-webkit-user-select:none;';
      pill.addEventListener('click', (e) => { e.stopPropagation(); onPick && onPick(L.part); });
      const stick = document.createElement('div'); stick.style.cssText = 'width:2px;height:14px;background:rgba(255,255,255,.95);box-shadow:0 0 2px rgba(0,0,0,.5);';
      const dot = document.createElement('div'); dot.style.cssText = 'width:7px;height:7px;border-radius:50%;background:#fff;border:2px solid #1d1d1f;margin-top:-1px;';
      el.append(pill, stick, dot); L.el = el; L.pill = pill; style(L); layer.appendChild(el);
    }
    host.appendChild(layer);
  };
  return {
    add(part, text, parent, pos) { const a = new THREE.Object3D(); a.position.copy(pos); parent.add(a); items.push({ part, text, a }); return a; },
    set(v2) { on = !!v2; if (on && !layer && items.length) build(); if (layer) layer.style.display = on ? '' : 'none'; },
    select(p) { sel = p; if (layer) items.forEach(style); },
    update(camera) {
      if (!on || !layer) return;
      const w = host.clientWidth, h = host.clientHeight;
      for (const L of items) {
        let vis = true; for (let o = L.a; o; o = o.parent) if (!o.visible) { vis = false; break; }
        if (vis) { L.a.getWorldPosition(v); v.project(camera); vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2; }
        if (!vis) { L.el.style.display = 'none'; continue; }
        L.el.style.display = 'flex';
        L.el.style.zIndex = String(Math.round((1 - v.z) * 1e4));
        L.el.style.transform = `translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px) translate(-50%,calc(-100% + 4px))`;
      }
    },
    dispose() { if (layer) layer.remove(); layer = null; },
  };
}

// ---------- Montaggio nella pagina ----------
export function mountModel(id, host, opts = {}) {
  const build = BUILDERS[id];
  if (!build) throw new Error('Modello sconosciuto: ' + id);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  // Luce ambiente da una stanza procedurale (riflessi realistici su metallo, vetro, acini)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  room.dispose(); pmrem.dispose();
  scene.environment = envRT.texture; scene.environmentIntensity = 0.75;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a48, 0.7));
  const sun = new THREE.DirectionalLight(0xfff4e6, 2.0); sun.position.set(3, 5, 4); scene.add(sun);
  const back = new THREE.DirectionalLight(0xdfe8ff, 0.8); back.position.set(-4, 2, -3); scene.add(back);

  const labels = makeLabels(host, (p) => opts.onPick && opts.onPick(p));
  const ctx = {
    renderer, camera, target: new THREE.Vector3(), mats: {}, tick: null, setOption: null, radius: 2.5,
    reduceMotion: !!opts.reduceMotion,
    label: (part, text, parent, pos) => labels.add(part, text, parent, pos),
  };
  const model = build(ctx);
  scene.add(model);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !ctx.reduceMotion; controls.enablePan = false;
  controls.autoRotateSpeed = 1.6; controls.autoRotate = !!opts.autoRotate && !ctx.reduceMotion;
  const homeDir = camera.position.clone().sub(ctx.target).normalize();
  let moved = false, dirty = true;
  const invalidate = () => { dirty = true; };
  controls.addEventListener('change', invalidate);
  controls.addEventListener('start', () => { moved = true; });
  const fit = () => {
    const vf = (camera.fov * Math.PI) / 180, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
    const d = (ctx.radius / Math.sin(Math.min(vf, hf) / 2)) * 1.04;
    camera.position.copy(ctx.target).addScaledVector(homeDir, d);
    controls.target.copy(ctx.target); controls.minDistance = Math.min(2.5, d * 0.4); controls.maxDistance = Math.max(14, d * 1.8);
    controls.update(); invalidate();
  };
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, true); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!moved) fit(); invalidate();
  };
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  // Evidenziazione della parte scelta
  let selected = null; const t0 = performance.now();
  const setEmissive = (part, v) => (ctx.mats[part] || []).forEach((m) => { if (m.emissive) m.emissive.setRGB(v * 0.9, v * 0.55, v * 0.1); });
  const select = (part) => { if (selected) setEmissive(selected, 0); selected = part || null; if (selected) setEmissive(selected, 0.35); labels.select(selected); invalidate(); };

  // Click sul modello (ignora le parti tagliate o nascoste)
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let down = null;
  const el = renderer.domElement;
  const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const notClipped = (h) => { const m = [].concat(h.object.material)[0]; const pl = m && m.clippingPlanes; return !pl || !pl.length || pl.every((p) => p.distanceToPoint(h.point) >= -1e-3); };
  const onDown = (e) => { down = [e.clientX, e.clientY]; };
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = el.getBoundingClientRect(); mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObject(model, true).find((h) => h.object.userData.part && visible(h.object) && notClipped(h));
    if (hit && opts.onPick) opts.onPick(hit.object.userData.part);
  };
  el.addEventListener('pointerdown', onDown); el.addEventListener('pointerup', onUp);

  let raf = 0, last = performance.now(), alive = true;
  const loop = (now) => {
    if (!alive) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (selected && !ctx.reduceMotion) { setEmissive(selected, 0.25 + 0.15 * Math.sin((now - t0) / 220)); dirty = true; }
    if (ctx.tick && ctx.tick(dt, (now - t0) / 1000)) dirty = true;
    controls.update();
    if (dirty) { dirty = false; renderer.render(scene, camera); labels.update(camera); }
  };
  raf = requestAnimationFrame(loop);
  const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && alive) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', onVis);

  return {
    select,
    setAutoRotate: (on) => { controls.autoRotate = on && !ctx.reduceMotion; invalidate(); },
    setOption: (k, v) => { if (k === 'etichette') labels.set(v); if (ctx.setOption) ctx.setOption(k, v); invalidate(); },
    reset: () => { moved = false; fit(); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointerup', onUp);
      const seen = new Set();
      const dm = (m) => { if (seen.has(m)) return; seen.add(m); for (const k in m) { const v = m[k]; if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); } } m.dispose(); };
      scene.traverse((o) => {
        if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
        if (o.material) [].concat(o.material).forEach(dm);
        if (o.isInstancedMesh) o.dispose();
      });
      envRT.dispose(); labels.dispose();
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    },
  };
}
