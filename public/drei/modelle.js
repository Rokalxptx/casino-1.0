// 3D-Modelle, alle aus Grundkörpern gebaut. Benutzt von den Spielen und von werkstatt/ für die Bilder.
import * as T from './three.js';
import { KESSEL, ROT, WHEEL } from '../odds.js';
import { FONT, zeichneKarte, zeichneRuecken } from '../karten.js';
export { FONT };

const TAU = Math.PI * 2;

/* ---------- Material ---------- */
export const mat = (color, rough = 0.4, metal = 0, extra = {}) => new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const lack = (color, rough = 0.35, extra = {}) => mat(color, rough, 0, { clearcoat: 1, clearcoatRoughness: 0.08, ...extra });
export const gold = (r = 0.24) => mat('#e0a94a', r, 1);
export const chrom = (r = 0.14) => mat('#dfe3ea', r, 1);
export const stahl = (r = 0.4) => mat('#4a4d55', r, 1);
export const glas = (color, extra = {}) => mat(color, 0.04, 0, { clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, ...extra });

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const gruppe = (...k) => { const g = new T.Group(); g.add(...k); return g; };
const lathe = (pts, m, seg = 96) => mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), m);

export function leinwand(w, h, zeichne) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  zeichne(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Studio aus Softboxen auf Schwarz: gibt Metall und Lack ihre Reflexe. */
export function studio(renderer, staerke = 1) {
  const s = new T.Scene();
  s.background = new T.Color('#050506');
  const box = (w, h, x, y, z, i, c = '#ffffff') => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i * staerke), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(9, 5, 0, 9, 2, 9); box(2.2, 9, -9, 2, 3, 7, '#eef3ff'); box(2.2, 9, 9, 3, 1, 6, '#fff2e2');
  box(12, 1.2, 0, 3, -10, 6); box(7, 2, 0, -1, 11, 1.4); box(1, 6, -5, 4, 9, 4);
  box(24, 11, 0, 4, 15, 1.9); box(5, 1.2, 5, 3, 11, 5, '#eaf0ff');
  const p = new T.PMREMGenerator(renderer), e = p.fromScene(s, 0.02).texture;
  p.dispose();
  return e;
}

/* ---------- Formen ---------- */
export function rundbox(w, h, d, r = 0.1, m = lack('#222'), seg = 5) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, TAU);
  const b = Math.min(r, d / 2 - 0.001);
  // Kante als Fase, damit sie Licht fängt; die Form wird um die Fase kleiner angesetzt.
  const k = new T.Shape(), x2 = w / 2 - b, y2 = h / 2 - b, r2 = Math.max(r - b, 0.001);
  k.absarc(x2 - r2, y2 - r2, r2, 0, Math.PI / 2); k.absarc(-x2 + r2, y2 - r2, r2, Math.PI / 2, Math.PI); k.absarc(-x2 + r2, -y2 + r2, r2, Math.PI, 1.5 * Math.PI); k.absarc(x2 - r2, -y2 + r2, r2, 1.5 * Math.PI, TAU);
  const g = new T.ExtrudeGeometry(k, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 10 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return mesh(g, m);
}
/** Extrudiert eine Form aus SVG-ähnlichen Punkten: [x, y] Linie, [cx, cy, x, y] Kurve. */
export function platte(punkte, tiefe, m, { fase = 0.06, loecher = [] } = {}) {
  const pfad = (ziel, p) => { ziel.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) q.length === 2 ? ziel.lineTo(...q) : ziel.quadraticCurveTo(...q); ziel.closePath(); return ziel; };
  const s = pfad(new T.Shape(), punkte);
  for (const l of loecher) s.holes.push(Array.isArray(l[0]) ? pfad(new T.Path(), l) : new T.Path().absellipse(l[0], l[1], l[2], l[3] ?? l[2], 0, TAU));
  const g = new T.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -tiefe / 2);
  return mesh(g, m);
}

/* ---------- Roulette ---------- */
export function roulette() {
  const holz = (c) => lack(c, 0.42, { map: maserung(c), color: '#ffffff' });
  const schale = lathe([[5.55, -0.5], [5.6, 0.75], [5.45, 0.98], [5.1, 1.02], [4.92, 0.92], [4.88, 0.72], [4.72, 0.58], [4.5, 0.6], [4.36, 0.56], [3.62, 0.1], [3.6, -0.5]], holz('#3a1a0e'), 160);
  const ring = mesh(new T.TorusGeometry(4.95, 0.035, 12, 160), chrom(), 0, 0.98); ring.rotation.x = Math.PI / 2;
  const ring2 = mesh(new T.TorusGeometry(3.62, 0.03, 12, 160), chrom(), 0, 0.11); ring2.rotation.x = Math.PI / 2;
  const rauten = Array.from({ length: 8 }, (_, i) => {
    const d = mesh(new T.OctahedronGeometry(0.16), chrom(0.1)), a = (i / 8) * TAU;
    d.scale.set(0.45, 0.5, i % 2 ? 1.6 : 1); d.position.set(Math.sin(a) * 4.12, 0.44, Math.cos(a) * 4.12); d.rotation.set(0, a + (i % 2 ? Math.PI / 2 : 0), 0);
    return d;
  });
  const rotor = new T.Group();
  const band = leinwand(4096, 256, (c, w, h) => {
    KESSEL.forEach((n, i) => {
      const x = (i / 37) * w, b = w / 37;
      c.fillStyle = n === 0 ? '#0b8a4c' : ROT.has(n) ? '#b3111f' : '#0a0a0c'; c.fillRect(x, 0, b + 1, h);
      c.fillStyle = '#d9b777'; c.fillRect(x - 2.5, 0, 5, h);
      c.save(); c.translate(x + b / 2, h * 0.5); c.scale(1, 1); c.fillStyle = '#fff'; c.font = `600 104px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 6); c.restore();
    });
  });
  // Zahlenkranz als Kegelring; Textur läuft einmal herum, Fach i liegt bei Winkel i/37.
  const kranz = (r1, y1, r2, y2, m) => {
    const g = new T.BufferGeometry(), p = [], uv = [], ix = [], N = 222;
    for (let i = 0; i <= N; i++) { const a = Math.PI / 37 - (i / N) * TAU; p.push(Math.sin(a) * r1, y1, Math.cos(a) * r1, Math.sin(a) * r2, y2, Math.cos(a) * r2); uv.push(i / N, 1, i / N, 0); if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    m.side = T.DoubleSide;
    return mesh(g, m);
  };
  const farben = leinwand(2048, 8, (c, w, h) => KESSEL.forEach((n, i) => { c.fillStyle = n === 0 ? '#0a7a44' : ROT.has(n) ? '#980f1b' : '#08080a'; c.fillRect((i / 37) * w, 0, w / 37 + 1, h); }));
  rotor.add(kranz(3.56, 0.1, 2.96, 0.0, lack('#fff', 0.3, { map: band })));
  rotor.add(kranz(2.96, 0.0, 2.9, -0.26, lack('#fff', 0.4, { map: farben })), kranz(2.9, -0.26, 2.3, -0.24, lack('#fff', 0.45, { map: farben })), kranz(2.3, -0.24, 2.26, 0.06, lack('#fff', 0.4, { map: farben })));
  for (let i = 0; i < 37; i++) {
    const a = ((i + 0.5) / 37) * TAU, s = mesh(new T.BoxGeometry(0.03, 0.24, 0.72), chrom(0.2)); s.position.set(Math.sin(a) * 2.62, -0.12, Math.cos(a) * 2.62); s.rotation.y = a; rotor.add(s);
  }
  for (const [r, y] of [[2.96, 0.01], [2.26, 0.07]]) { const t = mesh(new T.TorusGeometry(r, 0.028, 10, 160), gold(0.18), 0, y); t.rotation.x = Math.PI / 2; rotor.add(t); }
  rotor.add(lathe([[2.26, 0.05], [1.9, 0.2], [1.1, 0.42], [0.72, 0.55], [0.7, 0.6]], holz('#4a2312'), 120));
  rotor.add(lathe([[0.72, 0.55], [0.6, 0.66], [0.3, 0.72], [0.2, 0.95], [0.26, 1.12], [0.17, 1.25], [0.13, 1.5], [0.24, 1.62], [0.24, 1.72], [0.1, 1.86], [0, 1.9]], gold(0.16), 64));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, arm = mesh(new T.CylinderGeometry(0.055, 0.075, 1.05, 20), gold(0.16)); arm.rotation.z = Math.PI / 2;
    const k = mesh(new T.SphereGeometry(0.15, 28, 20), gold(0.12), 0.98), g = gruppe(arm, k); arm.position.x = 0.5; g.position.y = 1.18; g.rotation.y = a; rotor.add(g);
  }
  const kugel = mesh(new T.SphereGeometry(0.135, 32, 24), lack('#fbfaf5', 0.12));
  const g = gruppe(schale, ring, ring2, ...rauten, rotor, kugel);
  kugel.position.set(0, 0.74, 4.62);
  return Object.assign(g, { rotor, kugel });
}
function maserung(farbe) {
  const t = leinwand(1024, 256, (c, w, h) => {
    c.fillStyle = farbe; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = Math.random() * h; c.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '190,110,60'},${0.03 + Math.random() * 0.09})`; c.lineWidth = 0.5 + Math.random() * 2.4; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 64) c.lineTo(x, y + Math.sin(x / 130 + i) * 5); c.stroke(); }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 1);
  return t;
}

/* ---------- Glücksrad ---------- */
const JUWEL = ['#7d0f26', '#0c4a6e', '#0b5c40', '#43207a'];
export function gluecksrad() {
  const n = WHEEL.length, s = 2048;
  const tex = leinwand(s, s, (c) => {
    c.translate(s / 2, s / 2);
    WHEEL.forEach((v, i) => {
      const a0 = ((i - 0.5) / n) * TAU - Math.PI / 2, a1 = a0 + TAU / n, top = v === 100000, zweit = v === 50000, g = c.createRadialGradient(0, 0, 120, 0, 0, 1010);
      const f = top ? ['#fff1c2', '#d99a2b'] : v === 0 ? ['#26262a', '#050506'] : zweit ? ['#f4f4f6', '#9b9ba6'] : [JUWEL[i % 4], new T.Color(JUWEL[i % 4]).multiplyScalar(2.1).getStyle()];
      g.addColorStop(0, f[0]); g.addColorStop(1, f[1]); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1016, a0, a1); c.fill();
      c.save(); c.rotate((i / n) * TAU); c.translate(0, -640); c.rotate(Math.PI / 2);
      c.fillStyle = top || zweit ? '#141008' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${top ? 178 : 158}px ${FONT}`; c.letterSpacing = '-5px';
      c.fillText(v ? v.toLocaleString('de-DE') : 'Niete', 0, 6, 560); c.restore();
      c.save(); c.rotate(((i + 0.5) / n) * TAU); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-2, -1016, 4, 840); c.restore();
    });
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; for (const r of [960, 300]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  });
  const scheibe = new T.Group();
  const flaeche = mesh(new T.CircleGeometry(4.6, 128), lack('#fff', 0.42, { map: tex, clearcoat: 0.35, envMapIntensity: 0.45 }), 0, 0, 0.2);
  const koerper = mesh(new T.CylinderGeometry(4.62, 4.62, 0.36, 128), lack('#0a0a0c')); koerper.rotation.x = Math.PI / 2;
  const reif = mesh(new T.TorusGeometry(4.78, 0.24, 28, 160), gold(0.2), 0, 0, 0.1);
  scheibe.add(koerper, flaeche, reif, mesh(new T.TorusGeometry(4.5, 0.03, 10, 160), chrom(), 0, 0, 0.22));
  const licht = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU, stift = mesh(new T.CylinderGeometry(0.06, 0.06, 0.5, 16), chrom(0.1), Math.sin(a) * 4.72, Math.cos(a) * 4.72, 0.46); stift.rotation.x = Math.PI / 2;
    const b = mesh(new T.SphereGeometry(0.085, 18, 12), new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff0cf', emissiveIntensity: 1.6 }), Math.sin(a + TAU / n / 2) * 4.78, Math.cos(a + TAU / n / 2) * 4.78, 0.33); b.castShadow = false;
    licht.push(b); scheibe.add(stift, b);
  }
  const nabe = lathe([[1.05, 0], [1.02, 0.12], [0.8, 0.2], [0.78, 0.26], [0.55, 0.42], [0.2, 0.5], [0, 0.51]], gold(0.18), 80); nabe.rotation.x = Math.PI / 2; nabe.position.z = 0.2;
  const null0 = mesh(new T.TorusGeometry(0.2, 0.055, 16, 48), lack('#0a0a0c'), 0, 0, 0.66); null0.scale.y = 1.45;
  scheibe.add(nabe, null0);
  // Zunge: Drehpunkt oben, Spitze zeigt nach unten zwischen die Stifte.
  const zunge = gruppe(platte([[-0.2, 0.25], [0.2, 0.25], [0.24, -0.1], [0.03, -1.02], [-0.03, -1.02], [-0.24, -0.1]], 0.1, lack('#f6f6f8', 0.2), { fase: 0.03 }), (() => { const m = mesh(new T.CylinderGeometry(0.13, 0.13, 0.26, 28), chrom(), 0, 0.08, 0.04); m.rotation.x = Math.PI / 2; return m; })());
  zunge.position.set(0, 5.32, 0.5);
  return Object.assign(gruppe(scheibe, zunge), { scheibe, zunge, licht });
}

/* ---------- Karten ---------- */
export function karte3d(k, h = 2.8) {
  const w = (h * 5) / 7, m = (z) => lack('#fff', 0.42, { clearcoat: 0.5, map: leinwand(500, 700, z) }), rund = () => { const s = new T.Shape(), r = 0.13, x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, TAU); const g = new T.ShapeGeometry(s, 10), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
  const v = mesh(rund(), m((c) => zeichneKarte(c, k)), 0, 0, 0.012), z = mesh(rund(), m(zeichneRuecken), 0, 0, -0.012); z.rotation.y = Math.PI;
  return gruppe(v, z);
}

/* ---------- Chips, Würfel, Münze ---------- */
export function chip(farbe, wert = '') {
  const streif = leinwand(1024, 64, (c, w, h) => { c.fillStyle = farbe; c.fillRect(0, 0, w, h); c.fillStyle = '#f7f7f9'; for (let i = 0; i < 8; i++) c.fillRect((i / 8) * w + 20, 0, w / 17, h); });
  const top = leinwand(512, 512, (c) => {
    c.translate(256, 256); c.fillStyle = farbe; c.beginPath(); c.arc(0, 0, 256, 0, TAU); c.fill(); c.fillStyle = '#f7f7f9';
    for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU + 0.24); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, -0.185, 0.185); c.fill(); c.restore(); }
    c.fillStyle = farbe; c.beginPath(); c.arc(0, 0, 190, 0, TAU); c.fill(); c.strokeStyle = '#f7f7f9'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 172, 0, TAU); c.stroke(); c.setLineDash([12, 12]); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke();
    c.fillStyle = '#f7f7f9'; c.font = `700 ${wert.length > 3 ? 92 : 122}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-4px'; c.fillText(wert, 0, 8);
  });
  const d = lack('#fff', 0.45, { map: top, clearcoat: 0.4 });
  return mesh(new T.CylinderGeometry(1, 1, 0.24, 80), [lack('#fff', 0.45, { map: streif, clearcoat: 0.4 }), d, d]);
}
export function wuerfel(farbe = '#f5f5f2', auge = '#0a0a0c', durchsichtig = false) {
  const m = durchsichtig ? glas(farbe, { roughness: 0.05, transparent: true, opacity: 0.93 }) : lack(farbe, 0.2), g = gruppe(rundbox(2, 2, 2, 0.3, m, 6)), a = mat(auge, 0.35), s = new T.SphereGeometry(0.2, 24, 14);
  const o = 0.52, P = { 1: [[0, 0]], 2: [[-o, o], [o, -o]], 3: [[-o, o], [0, 0], [o, -o]], 4: [[-o, o], [o, o], [-o, -o], [o, -o]], 5: [[-o, o], [o, o], [0, 0], [-o, -o], [o, -o]], 6: [[-o, o], [o, o], [-o, 0], [o, 0], [-o, -o], [o, -o]] };
  // Oben 1, unten 6, vorne 2, hinten 5, rechts 3, links 4
  const S = [[1, (x, y) => [x, 1, y], 'y'], [6, (x, y) => [x, -1, y], 'y'], [2, (x, y) => [x, y, 1], 'z'], [5, (x, y) => [x, y, -1], 'z'], [3, (x, y) => [1, x, y], 'x'], [4, (x, y) => [-1, x, y], 'x']];
  for (const [n, ort, achse] of S) for (const [x, y] of P[n]) { const p = mesh(s, a, ...ort(x, y)); p.scale[achse] = 0.16; p.castShadow = false; g.add(p); }
  return g;
}
/** Drehung, bei der die Augenzahl n oben liegt. */
export const wuerfelLage = (n) => new T.Quaternion().setFromEuler(new T.Euler(...{ 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[n]));
export function muenze() {
  const relief = (zeichne) => { const t = leinwand(1024, 1024, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.strokeStyle = '#fff'; c.lineWidth = 34; c.beginPath(); c.arc(0, 0, 482, 0, TAU); c.stroke(); c.fillStyle = '#ddd'; for (let i = 0; i < 72; i++) { c.save(); c.rotate((i / 72) * TAU); c.beginPath(); c.arc(0, -436, 9, 0, TAU); c.fill(); c.restore(); } c.filter = 'blur(2px)'; zeichne(c); }); t.colorSpace = T.NoColorSpace; return t; };
  const kopf = relief((c) => { c.fillStyle = '#fff'; c.scale(3.3, 3.3); c.fill(new Path2D('M-62 34L-78-46l38 28L0-72l40 54 38-28-16 80z')); c.fillStyle = '#555'; c.fillRect(-60, 40, 120, 7); c.fillStyle = '#fff'; c.fillRect(-62, 52, 124, 18); for (const [x, y] of [[-78, -56], [0, -82], [78, -56]]) { c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); } c.fillStyle = '#666'; for (const x of [-34, 0, 34]) { c.beginPath(); c.arc(x, 12, 9, 0, TAU); c.fill(); } });
  const zahl = relief((c) => { c.strokeStyle = '#fff'; c.lineWidth = 92; c.beginPath(); c.ellipse(0, 0, 130, 205, 0, 0, TAU); c.stroke(); c.lineWidth = 9; c.strokeStyle = '#bbb'; c.beginPath(); c.arc(0, 0, 350, 0, TAU); c.stroke(); });
  const kopie = (b) => { const m = mat('#eba63c', 0.38, 0.72); m.envMapIntensity = 0.8; m.bumpMap = b; m.bumpScale = 9; return m; };
  const g = new T.CylinderGeometry(2, 2, 0.26, 180, 1), rand = gold(0.28);
  const p = g.attributes.position; for (let i = 0; i < 362; i++) if (i % 2) { p.setX(i, p.getX(i) * 0.985); p.setZ(i, p.getZ(i) * 0.985); }
  const a = mesh(new T.CircleGeometry(1.985, 128), kopie(kopf), 0, 0, 0.133), b = mesh(new T.CircleGeometry(1.985, 128), kopie(zahl), 0, 0, -0.133), k = mesh(g, rand);
  k.rotation.x = Math.PI / 2; b.rotation.set(0, Math.PI, Math.PI); // Rückseite steht aufrecht, wenn die Münze um die X-Achse kippt
  return gruppe(a, b, k);
}

/* ---------- Walzensymbole ---------- */
const blatt = (f = '#2f9e4f') => platte([[0, 0], [0.15, 0.55, 0.75, 0.62], [1.25, 0.6, 1.5, 0.2], [0.8, -0.28, 0, 0]], 0.05, lack(f, 0.3), { fase: 0.05 });
const stiel = (pts, r = 0.05, f = '#5c7a2c') => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 40, r, 12), lack(f, 0.4));
export function diamant(farbe = '#2fb4ff') {
  // Brillantschliff: Tafel, Kronenfacetten, Rundiste, Pavillon. Jede Facette bekommt eine eigene Helligkeit.
  const ringe = [[0, 0.95, 0], [0.92, 0.95, 0], [1.38, 0.68, 0.5], [1.62, 0.34, 0], [1.62, 0.26, 0.5], [0.86, -0.62, 0], [0, -1.5, 0]], N = 8, p = [], c = [], F = new T.Color(farbe), W = new T.Color('#ffffff');
  const pkt = ([r, y, v], i) => [Math.sin(((i + v) / N) * TAU) * r, y, Math.cos(((i + v) / N) * TAU) * r];
  let z = 5; const tri = (...d) => { z = (z * 16807) % 2147483647; const h = z / 2147483647, k = F.clone().lerp(W, h > 0.72 ? 0.75 : h * 0.35).multiplyScalar(0.35 + h * 0.8); for (const q of d) { p.push(...q); c.push(k.r, k.g, k.b); } };
  for (let k = 0; k < ringe.length - 1; k++) for (let i = 0; i < N; i++) { const A = ringe[k], B = ringe[k + 1], j = B[2] > A[2] ? 0 : 1; if (B[0]) tri(pkt(A, i), pkt(B, i), pkt(B, i + 1)); if (A[0]) tri(pkt(A, i), pkt(B, i + (A[2] > B[2] ? 1 : A[2] < B[2] ? 0 : 1)), pkt(A, i + 1)); if (A[2] > B[2]) tri(pkt(A, i), pkt(B, i), pkt(B, i + 1)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  return mesh(g, mat('#fff', 0.03, 0.15, { vertexColors: true, flatShading: true, side: T.DoubleSide, clearcoat: 1, envMapIntensity: 1.7, emissive: farbe, emissiveIntensity: 0.1 }));
}
export const SYMBOL = {
  sieben() {
    const p = [[-1.2, 1.5], [1.25, 1.5], [1.25, 0.95], [0.2, -0.1, 0.25, -1.55], [-0.62, -1.55], [-0.6, -0.15, 0.3, 0.72], [-0.7, 0.72], [-0.72, 0.42], [-1.2, 0.42]];
    const g = gruppe(platte(p, 0.35, gold(0.2), { fase: 0.2 })), v = platte(p, 0.35, lack('#d3122b', 0.18), { fase: 0.07 }); v.position.z = 0.2; g.add(v); return g;
  },
  bar() {
    const g = new T.Group(), t = leinwand(1024, 384, (c, w, h) => { c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `800 280px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '10px'; c.fillText('BAR', w / 2, h / 2 + 14); });
    g.add(rundbox(3.6, 1.6, 0.5, 0.24, chrom(0.12))); const f = rundbox(3.3, 1.3, 0.5, 0.16, lack('#0a0a0c', 0.2)); f.position.z = 0.1; const s = mesh(new T.PlaneGeometry(3.05, 1.14), lack('#fff', 0.25, { map: t }), 0, 0, 0.356); g.add(f, s); return g;
  },
  glocke() {
    const g = gruppe(lathe([[0, 1.35], [0.35, 1.32], [0.62, 1.05], [0.72, 0.5], [0.85, -0.1], [1.15, -0.62], [1.42, -0.88], [1.45, -1.02], [1.3, -1.08], [0, -0.95]].reverse(), gold(0.24)), mesh(new T.SphereGeometry(0.34, 32, 24), gold(0.3), 0, -1.22), mesh(new T.TorusGeometry(0.22, 0.08, 16, 40), gold(0.2), 0, 1.5));
    const b = mesh(new T.TorusGeometry(1.2, 0.05, 12, 80), lack('#d3122b'), 0, -0.68); b.rotation.x = Math.PI / 2; g.add(b); return g;
  },
  pflaume() {
    const g = new T.SphereGeometry(1.35, 72, 56), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 - 0.09 * Math.exp(-(a * a) * 45); p.setXYZ(i, x * k, p.getY(i) * 1.1, z * k); } g.computeVertexNormals();
    const b = blatt(); b.position.set(0.05, 1.42, 0); b.rotation.z = 0.2; const q = gruppe(mesh(g, lack('#5a1b8a', 0.32, { sheen: 1, sheenColor: '#b9a0ff', sheenRoughness: 0.4 })), stiel([[0, 1.4, 0], [0.02, 1.7, 0], [-0.12, 1.95, 0]], 0.07, '#6b4a24'), b); q.children[0].rotation.y = -0.5; return q;
  },
  zitrone() {
    const g = lathe([[0, 1.72], [0.12, 1.68], [0.2, 1.5], [0.55, 1.28], [0.95, 0.8], [1.12, 0.1], [1.0, -0.65], [0.62, -1.2], [0.25, -1.42], [0.16, -1.6], [0, -1.66]], lack('#ffd21f', 0.36, { bumpMap: narbe(), bumpScale: 2 })); g.rotation.z = 0.95;
    const b = blatt(); b.position.set(-1.3, 1.0, 0); b.rotation.z = 0.5; b.scale.setScalar(0.85); return gruppe(g, b);
  },
  kirsche() {
    const m = lack('#c90d25', 0.1), k = (x, y) => { const g = new T.SphereGeometry(0.88, 56, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (p.getY(i) > 0) p.setY(i, p.getY(i) - 0.28 * Math.exp(-r * r * 9)); } g.computeVertexNormals(); return mesh(g, m, x, y, 0); };
    const b = blatt(); b.position.set(0.35, 1.72, 0); b.rotation.z = -0.25;
    return gruppe(k(-0.95, -0.75), k(0.85, -0.95), stiel([[-0.95, -0.2, 0], [-0.7, 0.8, 0], [0.35, 1.72, 0]]), stiel([[0.85, -0.4, 0], [0.8, 0.8, 0], [0.35, 1.72, 0]]), b);
  },
  zero() {
    const s = (a, b) => { const p = new T.Shape().absellipse(0, 0, a, b, 0, TAU); return p; }, ring = (a, b, i, d, f, m) => { const q = s(a, b); q.holes.push(new T.Path().absellipse(0, 0, a - i, b - i, 0, TAU)); const g = new T.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelThickness: f, bevelSize: f, bevelSegments: 5, curveSegments: 72 }); g.translate(0, 0, -d / 2); return mesh(g, m); };
    const a = ring(1.25, 1.6, 0.62, 0.35, 0.16, chrom(0.12)), b = ring(1.22, 1.57, 0.56, 0.35, 0.05, lack('#0fae62', 0.15)); b.position.z = 0.18; return gruppe(a, b);
  },
  diamant: () => { const d = diamant(); d.rotation.set(0.32, 0.2, 0); return gruppe(d); },
};
const narbe = () => { const t = leinwand(512, 512, (c) => { c.fillStyle = '#888'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { c.fillStyle = Math.random() < 0.5 ? '#6e6e6e' : '#a5a5a5'; c.beginPath(); c.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2.5, 0, TAU); c.fill(); } }); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 2); return t; };

/* ---------- Weitere Objekte ---------- */
export function bombe() {
  const g = gruppe(mesh(new T.SphereGeometry(1.4, 64, 48), lack('#101014', 0.22)), (() => { const m = mesh(new T.CylinderGeometry(0.42, 0.5, 0.45, 40), stahl(0.3), 0, 1.45); return m; })(), stiel([[0, 1.6, 0], [0.1, 2.1, 0], [0.6, 2.35, 0.1], [1, 2.1, 0.2]], 0.09, '#b99a6a'));
  const f = mesh(new T.IcosahedronGeometry(0.2, 1), new T.MeshBasicMaterial({ color: '#ffd27a' }), 1, 2.1, 0.2), f2 = mesh(new T.IcosahedronGeometry(0.36, 1), new T.MeshBasicMaterial({ color: '#ff7a1f', transparent: true, opacity: 0.5 }), 1, 2.1, 0.2); f.castShadow = f2.castShadow = false; g.add(f, f2); return g;
}
export function rakete() {
  const g = gruppe(lathe([[0, 2.5], [0.25, 2.2], [0.55, 1.6], [0.72, 0.8]], lack('#d3122b', 0.15)), lathe([[0.72, 0.8], [0.78, 0.2], [0.74, -0.8], [0.56, -1.4], [0.5, -1.42], [0, -1.42]], lack('#f4f5f8', 0.18)), lathe([[0.3, -1.4], [0.5, -1.85], [0.44, -1.85], [0.25, -1.4]], stahl(0.25)));
  const r = mesh(new T.TorusGeometry(0.33, 0.07, 18, 48), chrom(), 0, 0.35, 0.72), f = mesh(new T.CircleGeometry(0.31, 40), glas('#123a5c'), 0, 0.35, 0.74); g.add(r, f);
  for (let i = 0; i < 3; i++) { const a = platte([[0, 0], [0.75, -0.55, 0.8, -1.45], [0.4, -1.15, 0, -1.1]], 0.05, lack('#d3122b', 0.15), { fase: 0.04 }), q = gruppe(a); a.position.set(0.62, -0.25, 0); q.rotation.y = (i / 3) * TAU; g.add(q); }
  const b = mesh(new T.TorusGeometry(0.775, 0.03, 10, 80), chrom(), 0, 0.02); b.rotation.x = Math.PI / 2; g.add(b); return g;
}
export function kiste(farbe, licht) {
  const g = new T.Group(), m = lack(farbe, 0.45), s = stahl(0.32), rippe = new T.Color(farbe).multiplyScalar(0.62);
  const korpus = rundbox(4, 1.9, 2.6, 0.14, m); korpus.position.y = -0.45;
  const deckel = rundbox(4.12, 0.72, 2.72, 0.16, m); deckel.position.y = 0.92;
  const spalt = mesh(new T.BoxGeometry(3.9, 0.1, 2.52), new T.MeshBasicMaterial({ color: licht }), 0, 0.53); spalt.castShadow = false;
  g.add(korpus, deckel, spalt);
  for (const x of [-1.35, 1.35]) { const a = rundbox(0.42, 2.02, 2.76, 0.06, s); a.position.set(x, -0.44, 0); const b = rundbox(0.42, 0.84, 2.88, 0.06, s); b.position.set(x, 0.93, 0); g.add(a, b); for (const y of [-1.15, -0.65, -0.1, 0.95]) { const n = mesh(new T.CylinderGeometry(0.055, 0.055, 0.06, 16), chrom(), x, y, y > 0 ? 1.46 : 1.4); n.rotation.x = Math.PI / 2; g.add(n); } }
  for (let i = -2; i <= 2; i++) { const r = rundbox(0.1, 1.2, 0.08, 0.03, lack(rippe, 0.5)); r.position.set(i * 0.33, -0.55, 1.31); g.add(r); }
  const schloss = rundbox(0.74, 0.86, 0.26, 0.1, chrom(0.2)); schloss.position.set(0, 0.42, 1.44); const l = rundbox(0.44, 0.13, 0.1, 0.04, new T.MeshBasicMaterial({ color: licht })); l.position.set(0, 0.55, 1.57); g.add(schloss, l);
  for (const x of [-2.1, 2.1]) { const q = mesh(new T.TorusGeometry(0.42, 0.06, 14, 40, Math.PI), s, x, -0.3, 0); q.rotation.set(0, Math.PI / 2, Math.PI); g.add(q); }
  return g;
}
export function hufeisen() {
  const p = [], A = 1.5, B = 0.92; for (let i = 0; i <= 40; i++) { const a = -0.95 + (i / 40) * (Math.PI + 1.9); p.push([Math.cos(a) * A, Math.sin(a) * A * 1.12]); } for (let i = 40; i >= 0; i--) { const a = -0.95 + (i / 40) * (Math.PI + 1.9); p.push([Math.cos(a) * B, Math.sin(a) * B * 1.15]); }
  const l = []; for (let i = 0; i < 8; i++) { const a = -0.55 + (i / 7) * (Math.PI + 1.1); l.push([Math.cos(a) * 1.21, Math.sin(a) * 1.36, 0.07, 0.1]); } return platte(p, 0.22, gold(0.22), { fase: 0.09, loecher: l });
}
export function zahlenkugel(n, farbe) {
  return mesh(new T.SphereGeometry(1, 64, 48), lack('#fff', 0.12, { map: leinwand(1024, 512, (c, w, h) => { c.fillStyle = farbe; c.fillRect(0, 0, w, h); for (const x of [w * 0.25, w * 0.75]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, h / 2, 92, 92, 0, 0, TAU); c.fill(); c.fillStyle = '#0a0a0c'; c.font = `700 112px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-5px'; c.fillText(n, x, h / 2 + 8); } }) }));
}
export function bus() {
  const g = new T.Group(), rot = lack('#c8102e', 0.16), k = rundbox(5.4, 2.75, 1.7, 0.32, rot, 6); k.position.y = 0.35; g.add(k);
  for (const y of [1.02, -0.12]) { const f = rundbox(y > 0 ? 5.0 : 3.9, 0.66, 1.74, 0.1, glas('#0b1016')); f.position.set(y > 0 ? 0 : -0.45, y, 0); g.add(f); for (let i = 0; i < (y > 0 ? 6 : 4); i++) { const s = rundbox(0.07, 0.7, 1.78, 0.02, rot); s.position.set(-1.9 + i * 0.83, y, 0); g.add(s); } }
  const st = rundbox(5.44, 0.1, 1.74, 0.03, lack('#f7f7f9')); st.position.y = 0.46; g.add(st); const t = rundbox(0.62, 1.15, 1.75, 0.06, glas('#0b1016')); t.position.set(2.08, -0.35, 0); g.add(t);
  for (const x of [-1.7, 1.45]) for (const z of [-0.72, 0.72]) { const r = mesh(new T.CylinderGeometry(0.52, 0.52, 0.34, 48), mat('#0c0c0e', 0.7), x, -1.05, z), f = mesh(new T.CylinderGeometry(0.28, 0.28, 0.37, 32), chrom(), x, -1.05, z); r.rotation.x = f.rotation.x = Math.PI / 2; g.add(r, f); }
  for (const z of [-0.55, 0.55]) { const l = mesh(new T.SphereGeometry(0.13, 24, 16), new T.MeshBasicMaterial({ color: '#fff3d0' }), 2.68, -0.62, z); g.add(l); } return g;
}

/* ---------- Vulkan: geschliffene Steine, Maske, Vulkan ---------- */
const UMRISS = {
  oval: (n) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU) * 1.5, Math.cos((i / n) * TAU) * 1.2]),
  achteck: () => [[-0.75, 1.4], [0.75, 1.4], [1.25, 0.9], [1.25, -0.9], [0.75, -1.4], [-0.75, -1.4], [-1.25, -0.9], [-1.25, 0.9]],
  sechseck: () => Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * 1.45, Math.cos((i / 6) * TAU) * 1.45]),
  dreieck: () => Array.from({ length: 12 }, (_, i) => { const w = (i / 12) * TAU, r = 1.22 + 0.26 * Math.cos(3 * w); return [Math.sin(w) * r * 1.12, Math.cos(w) * r * 1.12 - 0.15]; }),
  tropfen: () => Array.from({ length: 14 }, (_, i) => { const w = (i / 14) * TAU; return [Math.sin(w) * (1.15 - 0.3 * Math.cos(w)) * (i === 0 ? 0 : 1), Math.cos(w) * 1.15 + (i === 0 ? 0.6 : 0) - 0.15]; }),
};
export function stein(form, farbe) {
  const u = UMRISS[form](14), n = u.length, p = [], c = [], F = new T.Color(farbe), W = new T.Color('#fff'); let z = 11;
  const rand = () => (z = (z * 16807) % 2147483647) / 2147483647, ring = (s, h, v = 0) => u.map(([x, y], i) => { const [a, b] = u[(i + 1) % n]; return [(x + (a - x) * v) * s, (y + (b - y) * v) * s, h]; });
  const tri = (...d) => { const h = rand(), k = F.clone().lerp(W, h > 0.86 ? 0.55 : h * 0.14).multiplyScalar(0.35 + h * 0.9); for (const q of d) { p.push(...q); c.push(k.r, k.g, k.b); } };
  const tafel = ring(0.5, 0.52), krone = ring(0.8, 0.34, 0.5), rund = ring(1, 0.05), unten = ring(1, -0.06), spitze = [0, 0, -0.9];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri([0, 0, 0.52], tafel[j], tafel[i]); tri(tafel[i], tafel[j], krone[i]); tri(tafel[j], krone[j], krone[i]); tri(krone[i], krone[j], rund[j]); tri(krone[i], rund[j], rund[i]); tri(rund[i], rund[j], unten[j]); tri(rund[i], unten[j], unten[i]); tri(unten[i], unten[j], spitze); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const s = mesh(g, mat('#fff', 0.03, 0.2, { vertexColors: true, flatShading: true, side: T.DoubleSide, clearcoat: 1, envMapIntensity: 1.5, emissive: farbe, emissiveIntensity: 0.16 }));
  const fassung = new T.Shape(u.map(([x, y]) => new T.Vector2(x * 1.14, y * 1.14))); fassung.holes.push(new T.Path(u.map(([x, y]) => new T.Vector2(x * 0.99, y * 0.99))));
  const r = mesh(new T.ExtrudeGeometry(fassung, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 }), gold(0.2), 0, 0, -0.14); return gruppe(s, r);
}
Object.assign(SYMBOL, {
  topas: () => stein('oval', '#ffb014'), smaragd: () => stein('achteck', '#12c46a'), saphir: () => stein('sechseck', '#1f7dff'), amethyst: () => stein('dreieck', '#a23bff'), rubin: () => stein('tropfen', '#ff1f44'),
  maske() {
    const G = gold(0.26), r = lack('#c01226', 0.2), t = lack('#0fae9a', 0.2), gl = new T.MeshStandardMaterial({ color: '#201000', emissive: '#ffb01e', emissiveIntensity: 1.1 }), g = new T.Group(), pl = (p, d, m, z, o) => { const q = platte(p, d, m, o); q.position.z = z; g.add(q); };
    for (let i = -3; i <= 3; i++) { const w = i * 0.27, q = gruppe(platte([[-0.2, 0], [0.2, 0], [0.28, 0.75], [0, 1.15], [-0.28, 0.75]], 0.12, i % 2 ? r : t, { fase: 0.05 })); q.position.set(Math.sin(w) * 1.1, 0.35 + Math.cos(w) * 0.75, -0.2); q.rotation.z = -w; g.add(q); }
    pl([[-1.15, 1.05], [1.15, 1.05], [1.3, 0.3], [1.05, -0.8], [0.5, -1.65], [-0.5, -1.65], [-1.05, -0.8], [-1.3, 0.3]], 0.3, G, 0, { fase: 0.16 }); pl([[-1.05, 0.9], [-0.1, 0.62], [0.1, 0.62], [1.05, 0.9], [0.95, 0.6], [0.2, 0.32], [-0.2, 0.32], [-0.95, 0.6]], 0.2, r, 0.28, { fase: 0.05 });
    for (const s of [-1, 1]) { pl([[s * 0.25, 0.22], [s * 0.9, 0.42], [s * 0.85, 0.05], [s * 0.35, 0.0]], 0.08, gl, 0.32, { fase: 0.03 }); pl([[s * 0.95, -0.1], [s * 1.1, -0.15], [s * 0.7, -1.0], [s * 0.55, -0.9]], 0.12, t, 0.3, { fase: 0.03 }); const o = mesh(new T.TorusGeometry(0.2, 0.07, 14, 36), G, s * 1.42, -0.35, 0); g.add(o); }
    pl([[-0.15, 0.35], [0.15, 0.35], [0.32, -0.5], [-0.32, -0.5]], 0.32, G, 0.36, { fase: 0.09 }); pl([[-0.55, -0.72], [0.55, -0.72], [0.4, -1.2], [-0.4, -1.2]], 0.1, lack('#1a0508'), 0.32, { fase: 0.03 }); for (let i = 0; i < 4; i++) pl([[-0.42 + i * 0.22, -0.76], [-0.24 + i * 0.22, -0.76], [-0.26 + i * 0.22, -1.0], [-0.4 + i * 0.22, -1.0]], 0.12, lack('#fff6e0', 0.2), 0.36, { fase: 0.02 }); return g;
  },
  vulkan() {
    const g = new T.Group(), n = 40, m = 14, k = new T.CylinderGeometry(0.55, 1.75, 2.1, n, m, true), p = k.attributes.position, f = [], A = new T.Color('#2a1f24'), L = new T.Color('#ff5a10'), Y = new T.Color('#ffd24a');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = Math.atan2(x, z), t = (y + 1.05) / 2.1, r = Math.hypot(x, z) * (1 + 0.09 * Math.sin(w * 7 + y * 2) + 0.05 * Math.sin(w * 13 - y * 5)) * (1 - 0.18 * Math.sin(t * Math.PI)); p.setXYZ(i, Math.sin(w) * r, y + 0.07 * Math.sin(w * 5), Math.cos(w) * r); const lava = Math.max(0, Math.sin(w * 3.5 + Math.sin(y * 4) * 0.5) - 0.72 + t * 0.25) * 4, q = A.clone().lerp(L, Math.min(1, lava)).lerp(Y, Math.max(0, lava - 1) * 0.8); f.push(q.r, q.g, q.b); }
    k.setAttribute('color', new T.Float32BufferAttribute(f, 3)); k.computeVertexNormals(); const M = mat('#fff', 0.7, 0.05, { vertexColors: true }); M.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * smoothstep(0.35, 0.9, vColor.r) * 0.8;'); }; g.add(mesh(k, M, 0, -0.55));
    const gl = (c, i) => new T.MeshStandardMaterial({ color: '#200400', emissive: c, emissiveIntensity: i * 0.62, roughness: 0.6, envMapIntensity: 0.2 }); const see = mesh(new T.CylinderGeometry(0.55, 0.55, 0.06, 32), gl('#ffb02a', 2), 0, 0.46); g.add(see);
    [[0, 1.15, 0.42], [-0.28, 1.0, 0.3], [0.3, 1.05, 0.32], [0.05, 1.62, 0.3], [-0.42, 1.55, 0.2], [0.5, 1.6, 0.21], [-0.75, 1.2, 0.13], [0.85, 1.25, 0.14], [0.2, 2.0, 0.17], [-0.2, 1.95, 0.12], [0.75, 1.9, 0.09], [-0.7, 1.8, 0.09]].forEach(([x, y, r], i) => { const o = mesh(new T.IcosahedronGeometry(r, 3), gl(['#ffe27a', '#ff9a1e', '#ff5a10'][i % 3], 1.6), x, y, 0.05); o.scale.y = 1.3; g.add(o); }); return g;
  },
});

/* ---------- Hühnerstraße ---------- */
export function huhn() {
  const W = mat('#ffffff', 0.55, 0, { sheen: 1, sheenColor: '#fff4e0', sheenRoughness: 0.5 }), R = lack('#e8172f', 0.3), O = lack('#ff9a1a', 0.35), S = lack('#0a0a0c', 0.1), kugel = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = mesh(new T.SphereGeometry(r, 40, 28), m, x, y, z); q.scale.set(sx, sy, sz); return q; };
  const rumpf = gruppe(kugel(0.62, W, 0, 0.78, 0, 0.92, 0.88, 1.12), kugel(0.4, W, 0, 1.12, 0.36, 0.95, 1.1, 0.95)), kopf = gruppe(kugel(0.37, W, 0, 0.2, 0.05), kugel(0.055, S, -0.29, 0.28, 0.22, 0.6, 1.25, 1), kugel(0.055, S, 0.29, 0.28, 0.22, 0.6, 1.25, 1));
  for (const s of [-1, 1]) kopf.add(kugel(0.018, mat('#fff', 0.2), s * 0.32, 0.31, 0.25));
  const schnabel = mesh(new T.ConeGeometry(0.13, 0.32, 28), O, 0, 0.16, 0.5); schnabel.rotation.x = Math.PI / 2; schnabel.scale.x = 1.15; kopf.add(schnabel); for (const [y, z, r] of [[0.58, 0.18, 0.12], [0.62, 0, 0.14], [0.54, -0.17, 0.11]]) kopf.add(kugel(r, R, 0, y, z, 0.55, 1.15, 1)); for (const s of [-1, 1]) kopf.add(kugel(0.075, R, s * 0.06, -0.05, 0.42, 0.7, 1.5, 0.7)); kopf.position.set(0, 1.42, 0.42);
  const fluegel = [-1, 1].map((s) => { const f = new T.Group(); for (const [z, y, r] of [[0, 0, 0.32], [-0.22, -0.1, 0.24], [-0.4, -0.18, 0.16]]) f.add(kugel(r, W, s * 0.03, y - 0.1, z, 0.3, 0.85, 1.05)); f.position.set(s * 0.56, 0.95, 0.06); return f; });
  const schwanz = new T.Group(); for (let i = -2; i <= 2; i++) { const q = kugel(0.26, W, i * 0.09, 0.1, 0, 0.35, 1.3, 0.55); q.rotation.set(-0.7, 0, -i * 0.28); schwanz.add(q); } schwanz.position.set(0, 1.08, -0.66);
  const beine = [-1, 1].map((s) => { const b = gruppe(mesh(new T.CylinderGeometry(0.05, 0.045, 0.34, 16), O, 0, -0.14, 0)); for (const w of [-0.5, 0, 0.5]) { const z = mesh(new T.CapsuleGeometry(0.04, 0.2, 6, 12), O, Math.sin(w) * 0.12, -0.31, 0.1); z.rotation.set(Math.PI / 2, 0, -w); b.add(z); } b.position.set(s * 0.2, 0.36, 0); return b; });
  return Object.assign(gruppe(rumpf, kopf, ...fluegel, schwanz, ...beine), { kopf, fluegel, beine, schwanz });
}
/** Fahrzeuge, 1 Einheit = etwa ein Huhn. Front zeigt nach +x. */
export function auto(art, farbe = '#2a6bff') {
  const g = new T.Group(), L = lack(farbe, 0.2), S = mat('#17181c', 0.5, 0.3), F = glas('#0c1a26'), W = new T.MeshStandardMaterial({ color: '#fff', emissive: '#fff2c8', emissiveIntensity: 3 }), Ro = new T.MeshStandardMaterial({ color: '#f01', emissive: '#ff1a2a', emissiveIntensity: 2.4 }), lang = { laster: 5.2, bus: 5.6 }[art] || 3.3, B = 1.55;
  const b = (w, h, d, r, m, x, y, z = 0) => { const q = rundbox(w, h, d, r, m, 4); q.position.set(x, y, z); g.add(q); return q; };
  const raeder = (xs, r = 0.36) => { for (const x of xs) for (const z of [-B / 2 + 0.08, B / 2 - 0.08]) { const w = mesh(new T.CylinderGeometry(r, r, 0.26, 32), S, x, r, z); w.rotation.x = Math.PI / 2; const f = mesh(new T.CylinderGeometry(r * 0.58, r * 0.58, 0.28, 24), chrom(0.2), x, r, z); f.rotation.x = Math.PI / 2; g.add(w, f); } };
  const licht = (x, y) => { for (const z of [-0.52, 0.52]) { const a = mesh(new T.SphereGeometry(0.12, 20, 14), W, x, y, z), c = mesh(new T.BoxGeometry(0.06, 0.12, 0.28), Ro, -x, y, z); a.scale.x = 0.5; a.castShadow = c.castShadow = false; g.add(a, c); } };
  if (art === 'laster') { b(1.4, 1.75, B, 0.2, L, 1.85, 1.35); b(0.5, 0.62, B * 0.92, 0.1, F, 2.35, 1.72); b(3.6, 1.95, B * 1.04, 0.1, lack('#eef0f4', 0.3), -0.75, 1.55); const t = leinwand(1024, 512, (c) => { c.fillStyle = '#eef0f4'; c.fillRect(0, 0, 1024, 512); c.fillStyle = farbe; c.font = `900 170px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-8px'; c.fillText('Grillhuhn', 512, 215); c.font = `600 62px ${FONT}`; c.letterSpacing = '0px'; c.fillText('ganz frisch von der Straße', 512, 360); }); for (const s of [-1, 1]) { const p = mesh(new T.PlaneGeometry(3.3, 1.6), lack('#fff', 0.35, { map: t }), -0.75, 1.55, s * (B * 0.52 + 0.012)); if (s < 0) p.rotation.y = Math.PI; g.add(p); } b(5, 0.22, B * 0.9, 0.05, S, 0, 0.5); raeder([-2, -1.2, 1.9], 0.42); licht(2.58, 0.85); }
  else { const b1 = b(lang, 0.62, B, 0.2, L, 0, 0.62); void b1; b(lang * 0.56, 0.62, B * 0.86, 0.24, F, -0.12, 1.12); b(lang * 0.44, 0.1, B * 0.8, 0.05, L, -0.14, 1.42); for (const x of [-0.12]) b(0.12, 0.6, B * 0.875, 0.03, L, x, 1.12); b(lang * 0.98, 0.14, B * 1.02, 0.06, S, 0, 0.36); b(0.1, 0.2, 0.8, 0.03, S, lang / 2, 0.62); raeder([-lang * 0.31, lang * 0.31]); licht(lang / 2, 0.72);
    if (art === 'taxi') { const t = mesh(new T.BoxGeometry(0.28, 0.2, 0.6), new T.MeshStandardMaterial({ color: '#ffe14d', emissive: '#ffcf2a', emissiveIntensity: 1.5 }), -0.14, 1.58, 0); g.add(t); }
    if (art === 'polizei') { b(lang * 0.4, 0.3, B * 1.015, 0.05, lack('#f4f6fa'), -0.1, 0.72); const bl = [['#1a5aff', -0.3], ['#ff2030', 0.3]].map(([c, z]) => { const q = mesh(new T.BoxGeometry(0.24, 0.16, 0.42), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 2 }), -0.14, 1.56, z); g.add(q); return q; }); g.blau = bl; }
    if (art === 'sport') { b(0.12, 0.08, B * 0.98, 0.03, L, -lang * 0.45, 1.16); for (const z of [-0.5, 0.5]) b(0.08, 0.26, 0.06, 0.02, S, -lang * 0.45, 1.0, z); for (const z of [-0.18, 0.18]) b(lang * 0.98, 0.02, 0.16, 0.008, lack('#fff'), 0, 0.94, z); } }
  return Object.assign(g, { lang });
}

/* ---------- Mega-Rad und Pfand ---------- */
export const MEGAFARBE = { 2: ['#1f7dff', '#0b2f8a'], 4: ['#12c46a', '#065a30'], 6: ['#ff8a1e', '#9a3d00'], 12: ['#b04aff', '#48108a'], 24: ['#ff2f5a', '#7d0420'], 48: ['#ffd84a', '#c07a08'], x2: ['#ffffff', '#9aa0b0'], x3: ['#ffffff', '#c8a04a'] };
export function megarad(felder) {
  const n = felder.length, s = 2048;
  const tex = leinwand(s, s, (c) => {
    c.translate(s / 2, s / 2);
    felder.forEach((v, i) => {
      const a0 = ((i - 0.5) / n) * TAU - Math.PI / 2, a1 = a0 + TAU / n, [f1, f2] = MEGAFARBE[v], g = c.createRadialGradient(0, 0, 500, 0, 0, 1016), hell = v === 48 || typeof v === 'string';
      g.addColorStop(0, f2); g.addColorStop(1, f1); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1016, a0, a1); c.arc(0, 0, 560, a1, a0, true); c.fill();
      c.save(); c.rotate((i / n) * TAU); c.fillStyle = hell ? '#171003' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${v > 9 ? 82 : 100}px ${FONT}`; c.letterSpacing = '-5px'; c.shadowColor = hell ? 'transparent' : 'rgba(0,0,0,.6)'; c.shadowBlur = 12; c.fillText(typeof v === 'string' ? '×' + v[1] : v, -2, -905); c.restore();
      c.save(); c.rotate(((i + 0.5) / n) * TAU); c.fillStyle = 'rgba(255,220,150,.75)'; c.fillRect(-2.5, -1016, 5, 456); c.restore();
    });
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 560); g.addColorStop(0, '#3a1060'); g.addColorStop(0.6, '#160426'); g.addColorStop(1, '#05010a'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 560, 0, TAU); c.fill();
    for (let i = 0; i < 24; i++) { c.save(); c.rotate((i / 24) * TAU); const v = c.createLinearGradient(0, -540, 0, -150); v.addColorStop(0, i % 2 ? '#ffcf5a' : '#8a4aff'); v.addColorStop(1, '#0000'); c.fillStyle = v; c.beginPath(); c.moveTo(0, -100); c.lineTo(-22, -545); c.lineTo(22, -545); c.fill(); c.restore(); }
    c.strokeStyle = '#ffd98a'; c.lineWidth = 9; for (const r of [556, 1010]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
  });
  const scheibe = new T.Group(), k = mesh(new T.CylinderGeometry(4.62, 4.62, 0.4, 160), lack('#0a0a0c')); k.rotation.x = Math.PI / 2;
  scheibe.add(k, mesh(new T.CircleGeometry(4.6, 160), lack('#fff', 0.4, { map: tex, clearcoat: 0.4, envMapIntensity: 0.45 }), 0, 0, 0.21), mesh(new T.TorusGeometry(4.78, 0.24, 28, 200), gold(0.18), 0, 0, 0.1), mesh(new T.TorusGeometry(2.52, 0.07, 16, 160), gold(0.2), 0, 0, 0.24));
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, st = mesh(new T.CylinderGeometry(0.045, 0.045, 0.46, 14), chrom(0.1), Math.sin(a) * 4.7, Math.cos(a) * 4.7, 0.46); st.rotation.x = Math.PI / 2; scheibe.add(st); }
  const nabe = lathe([[1.25, 0], [1.22, 0.14], [0.95, 0.24], [0.92, 0.3], [0.6, 0.5], [0.2, 0.6], [0, 0.61]], gold(0.18), 80); nabe.rotation.x = Math.PI / 2; nabe.position.z = 0.2; const e = SYMBOL.zero(); e.scale.setScalar(0.32); e.position.z = 0.9; scheibe.add(nabe, e);
  const licht = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * TAU, l = mesh(new T.SphereGeometry(0.1, 16, 12), new T.MeshStandardMaterial({ color: '#fff', emissive: i % 2 ? '#ff5ad2' : '#ffcf5a', emissiveIntensity: 2 }), Math.sin(a) * 5.32, Math.cos(a) * 5.32, 0.2); l.castShadow = false; return l; });
  const rahmen = gruppe(mesh(new T.TorusGeometry(5.32, 0.3, 24, 200), lack('#1a0630', 0.2), 0, 0, -0.08), ...licht);
  const zunge = gruppe(platte([[-0.24, 0.3], [0.24, 0.3], [0.28, -0.1], [0.03, -1.15], [-0.03, -1.15], [-0.28, -0.1]], 0.12, gold(0.2), { fase: 0.04 })); zunge.position.set(0, 5.42, 0.62);
  return Object.assign(gruppe(rahmen, scheibe, zunge), { scheibe, zunge, licht });
}
export function flasche(farbe = '#1d6b2c') {
  const t = leinwand(1024, 512, (c) => { c.fillStyle = '#f4efe0'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#c8202f'; c.fillRect(0, 60, 1024, 90); c.fillRect(0, 380, 1024, 50); for (const x of [256, 768]) { c.fillStyle = '#16181c'; c.font = `900 190px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-8px'; c.fillText('0,0', x, 270); } });
  const g = lathe([[0, -2], [0.62, -2], [0.72, -1.9], [0.74, 0.3], [0.68, 0.7], [0.36, 1.25], [0.28, 1.6], [0.28, 2.1], [0.32, 2.14], [0.32, 2.26], [0.27, 2.3]], glas(farbe, { emissive: farbe, emissiveIntensity: 0.25 })), e = mesh(new T.CylinderGeometry(0.75, 0.75, 1.3, 64, 1, true), lack('#fff', 0.45, { map: t }), 0, -0.75), k = mesh(new T.CylinderGeometry(0.36, 0.38, 0.24, 28), gold(0.25), 0, 2.34); e.rotation.y = -Math.PI / 2; return gruppe(g, e, k);
}

/* ---------- Elfmeter ---------- */
export function fussball(r = 0.5) {
  const g = (1 + Math.sqrt(5)) / 2, p = [], n = (x, y, z, w) => { const l = Math.hypot(x, y, z); p.push([x / l, y / l, z / l, w]); };
  for (const a of [-1, 1]) for (const b of [-g, g]) { n(0, a, b, -0.036); n(a, b, 0, -0.036); n(b, 0, a, -0.036); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) n(a, b, c, 0); n(a / g, 0, b * g, 0); n(0, a * g, b / g, 0); n(a * g, b / g, 0, 0); }
  // Jeder Punkt gehört zum nächsten der 32 Flicken, an den Grenzen liegt die Naht.
  const t = leinwand(768, 384, (c) => { const im = c.createImageData(768, 384); for (let y = 0; y < 384; y++) for (let x = 0; x < 768; x++) { const u = (x / 768) * TAU, v = (y / 384) * Math.PI, X = -Math.cos(u) * Math.sin(v), Y = Math.cos(v), Z = Math.sin(u) * Math.sin(v); let a = -9, b = -9, k = 0; p.forEach((q, i) => { const s = X * q[0] + Y * q[1] + Z * q[2] + q[3]; if (s > a) { b = a; a = s; k = i; } else if (s > b) b = s; }); const f = a - b < 0.016 ? 120 : k < 12 ? 18 : 250, i = (y * 768 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = f; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); });
  return gruppe(mesh(new T.SphereGeometry(r, 48, 32), mat('#ffffff', 0.35, 0, { map: t, clearcoat: 0.6 })));
}
export function tor(w = 7.3, h = 2.45, tief = 1.9) {
  const m = mat('#f6f8ff', 0.25, 0.1, { emissive: '#ffffff', emissiveIntensity: 0.12 }), g = new T.Group(), rohr = (l, x, y, z, rz = 0, rx = 0, r = 0.07) => { const q = mesh(new T.CylinderGeometry(r, r, l, 20), m, x, y, z); q.rotation.set(rx, 0, rz); g.add(q); };
  for (const s of [-1, 1]) { rohr(h, s * w / 2, h / 2, 0); rohr(tief, s * w / 2, 0.05, -tief / 2, 0, Math.PI / 2, 0.035); }
  rohr(w + 0.14, 0, h, 0, Math.PI / 2); rohr(w, 0, 0.05, -tief, Math.PI / 2, 0, 0.035);
  const netz = (b, l, sx) => { const t = leinwand(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5; c.strokeRect(0, 0, 128, 128); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(b / 0.17, l / 0.17); return new T.Mesh(new T.PlaneGeometry(b, l, sx, 16), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false })); };
  // Netz: hinten schräg von der Latte zum Boden, dazu die Seiten
  const lang = Math.hypot(h, tief * 0.62), hinten = netz(w, lang, 40), ruhe = hinten.geometry.attributes.position.array.slice(); hinten.position.set(0, h / 2, -tief * 0.69); hinten.rotation.x = Math.atan2(tief * 0.62, h); g.add(hinten); const dach = netz(w, tief * 0.38, 40); dach.rotation.x = -Math.PI / 2; dach.position.set(0, h, -tief * 0.19); g.add(dach);
  for (const s of [-1, 1]) { const q = netz(tief, h, 12); q.rotation.y = Math.PI / 2; q.position.set(s * w / 2, h / 2, -tief / 2); g.add(q); }
  /** Beult das Netz um (x, y) aus, k = Stärke. */
  g.beule = (x, y, k) => { const p = hinten.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const d = (ruhe[i * 3] - x) ** 2 + (ruhe[i * 3 + 1] - (y - h / 2) * (lang / h)) ** 2; p.array[i * 3 + 2] = -k * Math.exp(-d * 1.1); } p.needsUpdate = true; };
  return g;
}
export function torwart(farbe = '#c6ff2e') {
  const tr = mat(farbe, 0.55, 0, { emissive: farbe, emissiveIntensity: 0.12 }), ho = mat('#15171d', 0.6), ha = mat('#e2a67c', 0.55), haar = mat('#2b1a10', 0.8), hs = lack('#ff5a1e', 0.35), k = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = mesh(new T.SphereGeometry(r, 28, 20), m, x, y, z); q.scale.set(sx, sy, sz); return q; }, kap = (r, l, m, x, y, z) => mesh(new T.CapsuleGeometry(r, l, 8, 18), m, x, y, z);
  const g = new T.Group(), rumpf = rundbox(0.52, 0.66, 0.3, 0.13, tr, 5), hose = rundbox(0.5, 0.28, 0.31, 0.1, ho, 4); rumpf.position.y = 1.2; hose.position.y = 0.84; g.add(rumpf, hose);
  const kopf = gruppe(k(0.165, ha, 0, 0, 0, 0.92, 1.08, 0.95), k(0.17, haar, 0, 0.05, -0.025, 0.97, 0.98, 0.95), k(0.02, ho, -0.06, 0.02, 0.15), k(0.02, ho, 0.06, 0.02, 0.15), k(0.03, ha, 0, -0.03, 0.165)); kopf.position.set(0, 1.72, 0.02); g.add(kopf);
  const nr = leinwand(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#10130a'; c.font = `900 118px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', 64, 70); }), num = new T.Mesh(new T.PlaneGeometry(0.3, 0.3), new T.MeshBasicMaterial({ map: nr, transparent: true })); num.position.set(0, 1.24, 0.156); g.add(num);
  const glied = (s, y, teile) => { const q = new T.Group(); q.add(...teile); q.position.set(s, y, 0); g.add(q); return q; };
  const arme = [-1, 1].map((s) => glied(s * 0.31, 1.45, [kap(0.075, 0.26, tr, 0, -0.17, 0), kap(0.055, 0.22, ha, 0, -0.42, 0), k(0.12, hs, 0, -0.64, 0, 0.85, 1.2, 0.6)])), beine = [-1, 1].map((s) => glied(s * 0.14, 0.76, [kap(0.095, 0.24, ho, 0, -0.13, 0), kap(0.075, 0.26, tr, 0, -0.45, 0), k(0.1, hs, 0, -0.68, 0.05, 0.85, 0.65, 1.5)]));
  return Object.assign(g, { kopf, arme, beine });
}

/** Schwert, Klinge nach oben, für das Duell. */
export function schwert(farbe = '#c8102e') {
  const klinge = platte([[-0.24, 0], [0.24, 0], [0.2, 3.7], [0, 4.4], [-0.2, 3.7]], 0.05, mat('#c9d2e0', 0.3, 0.45, { clearcoat: 1, clearcoatRoughness: 0.1 }), { fase: 0.12 });
  const rinne = mesh(new T.BoxGeometry(0.06, 3, 0.3), mat('#8b95a6', 0.35, 0.5), 0, 1.7, 0.02);
  const parier = platte([[-1, 0.05], [0, -0.18, 1, 0.05], [1.05, 0.34], [0, 0.08, -1.05, 0.34]], 0.2, gold(), { fase: 0.06 }), griff = mesh(new T.CylinderGeometry(0.15, 0.17, 1.15, 40), lack(farbe, 0.5), 0, -0.68, 0);
  const g = gruppe(klinge, rinne, parier, griff, mesh(new T.SphereGeometry(0.27, 40, 28), gold(), 0, -1.38, 0), mesh(new T.SphereGeometry(0.15, 32, 24), glas(farbe), 0, 0.12, 0.2));
  for (let i = 0; i < 6; i++) { const r = mesh(new T.TorusGeometry(0.17, 0.028, 12, 40), gold(), 0, -0.25 - i * 0.17, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  return g;
}
