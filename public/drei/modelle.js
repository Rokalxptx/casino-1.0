// 3D-Modelle, alle aus Grundkörpern gebaut. Benutzt von den Spielen und von werkstatt/ für die Bilder.
import * as T from './three.js';
import { knete, kugelstab, weich } from './knete.js';
import { KESSEL, ROT, WHEEL } from '../odds.js';
import { FONT, zeichneKarte, zeichneRuecken } from '../karten.js';
export { FONT };
export { auto, huhn, strasse } from './strasse.js';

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
  // Einlegearbeit im Rand und Fächer aus zwei Hölzern auf dem Kegel
  const intarsie = leinwand(4096, 128, (c, w, h) => { c.fillStyle = '#1d0a05'; c.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { const x = ((i + 0.5) / 32) * w; for (const [f, bx, by] of [['#e9b45c', 50, 44], ['#5a1010', 34, 29], ['#ffe3a6', 13, 11]]) { c.fillStyle = f; c.beginPath(); c.moveTo(x - bx, h / 2); c.lineTo(x, h / 2 - by); c.lineTo(x + bx, h / 2); c.lineTo(x, h / 2 + by); c.fill(); } c.fillStyle = '#e9b45c'; c.beginPath(); c.arc(x + w / 64, h / 2, 9, 0, TAU); c.fill(); } c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); });
  const faecher = leinwand(2048, 256, (c, w, h) => { for (let i = 0; i < 32; i++) { const x = (i / 32) * w, b = w / 32; c.fillStyle = i % 2 ? '#6e3517' : '#3a180b'; c.fillRect(x, 0, b + 1, h); for (let k = 0; k < 9; k++) { c.fillStyle = `rgba(${k % 2 ? '0,0,0' : '230,150,80'},.1)`; c.fillRect(x + Math.random() * b, 0, 1 + Math.random() * 3, h); } c.fillStyle = '#d9a24c'; c.fillRect(x - 2, 0, 4, h); } });
  const ring = mesh(new T.TorusGeometry(4.95, 0.035, 12, 160), chrom(), 0, 0.98); ring.rotation.x = Math.PI / 2;
  const ring2 = mesh(new T.TorusGeometry(3.62, 0.03, 12, 160), chrom(), 0, 0.11); ring2.rotation.x = Math.PI / 2;
  const rauten = Array.from({ length: 8 }, (_, i) => {
    const d = mesh(new T.OctahedronGeometry(0.24), chrom(0.08)), a = (i / 8) * TAU;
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
  rotor.add(lathe([[2.26, 0.05], [1.9, 0.2], [1.1, 0.42], [0.72, 0.55], [0.7, 0.6]], lack('#ffffff', 0.3, { map: faecher }), 120));
  for (const [r, y] of [[1.9, 0.205], [1.1, 0.425]]) { const t = mesh(new T.TorusGeometry(r, 0.022, 10, 120), gold(0.18), 0, y); t.rotation.x = Math.PI / 2; rotor.add(t); }
  rotor.add(lathe([[0.72, 0.55], [0.6, 0.66], [0.3, 0.72], [0.2, 0.95], [0.26, 1.12], [0.17, 1.25], [0.13, 1.5], [0.24, 1.62], [0.24, 1.72], [0.1, 1.86], [0, 1.9]], gold(0.16), 64));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU, arm = mesh(new T.CylinderGeometry(0.055, 0.075, 1.05, 20), gold(0.16)); arm.rotation.z = Math.PI / 2;
    const k = mesh(new T.SphereGeometry(0.15, 28, 20), gold(0.12), 0.98), g = gruppe(arm, k); arm.position.x = 0.5; g.position.y = 1.18; g.rotation.y = a; rotor.add(g);
  }
  const kugel = mesh(new T.SphereGeometry(0.135, 32, 24), lack('#fbfaf5', 0.12));
  const einlage = kranz(5.42, 0.995, 5.02, 1.0, lack('#fff', 0.28, { map: intarsie })); einlage.position.y = 0.022;
  const g = gruppe(schale, einlage, ring, ring2, ...rauten, rotor, kugel);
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
let praegung; // Beide Seiten nur einmal malen, manche Szenen legen Dutzende Münzen aus
export function muenze() {
  const relief = (zeichne) => { const t = leinwand(1024, 1024, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); c.strokeStyle = '#fff'; c.lineWidth = 34; c.beginPath(); c.arc(0, 0, 482, 0, TAU); c.stroke(); c.fillStyle = '#ddd'; for (let i = 0; i < 72; i++) { c.save(); c.rotate((i / 72) * TAU); c.beginPath(); c.arc(0, -436, 9, 0, TAU); c.fill(); c.restore(); } c.filter = 'blur(2px)'; zeichne(c); }); t.colorSpace = T.NoColorSpace; return t; };
  if (!praegung) {
  const rundum = (c, t, r, gr) => { c.save(); c.fillStyle = '#fff'; c.font = `800 ${gr}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = [...t]; l.forEach((z, i) => { c.save(); c.rotate((i / l.length) * TAU); c.fillText(z, 0, -r); c.restore(); }); c.restore(); };
  // Zwei Lorbeerzweige, jedes Blatt mit Mittelrippe
  const lorbeer = (c) => { for (const s of [-1, 1]) for (let i = 0; i < 13; i++) for (const q of [-1, 1]) { const w = Math.PI - s * (0.16 + i * 0.165); c.save(); c.rotate(w); c.translate(0, -300); c.rotate(-s * (Math.PI / 2) + q * 0.55 * s); c.fillStyle = q > 0 ? '#e8e8e8' : '#cfcfcf'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(17, -30, 0, -62); c.quadraticCurveTo(-17, -30, 0, 0); c.fill(); c.strokeStyle = '#8c8c8c'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -6); c.lineTo(0, -52); c.stroke(); c.restore(); } };
  const kopf = relief((c) => {
    rundum(c, 'CASINO ZERO • IN PECH WE TRUST • ', 384, 54); lorbeer(c); c.translate(0, 6);
    // Krone mit Bügeln, Reif und Steinen
    const v = c.createLinearGradient(0, -170, 0, 60); v.addColorStop(0, '#fff'); v.addColorStop(1, '#c4c4c4'); c.fillStyle = v; c.beginPath(); c.moveTo(-150, 76); c.lineTo(-186, -96); c.lineTo(-92, -28); c.lineTo(0, -166); c.lineTo(92, -28); c.lineTo(186, -96); c.lineTo(150, 76); c.closePath(); c.fill();
    c.strokeStyle = '#969696'; c.lineWidth = 7; c.beginPath(); c.moveTo(-128, 58); c.lineTo(-152, -46); c.lineTo(-86, 4); c.lineTo(0, -122); c.lineTo(86, 4); c.lineTo(152, -46); c.lineTo(128, 58); c.closePath(); c.stroke();
    for (const [x, y, r] of [[-190, -112, 24], [0, -188, 30], [190, -112, 24], [-92, -44, 14], [92, -44, 14]]) { const k = c.createRadialGradient(x, y, 2, x, y, r); k.addColorStop(0, '#fff'); k.addColorStop(1, '#9a9a9a'); c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillStyle = '#5a5a5a'; for (const [x, y, w] of [[0, 14, 24], [-68, 34, 15], [68, 34, 15]]) { c.beginPath(); c.moveTo(x, y - w * 1.6); c.lineTo(x + w, y); c.lineTo(x, y + w * 1.6); c.lineTo(x - w, y); c.fill(); }
    c.fillStyle = '#f2f2f2'; c.beginPath(); c.roundRect(-160, 92, 320, 58, 14); c.fill(); c.fillStyle = '#707070'; for (let i = -4; i <= 4; i++) { c.beginPath(); i % 2 ? c.arc(i * 33, 121, 9, 0, TAU) : c.ellipse(i * 33, 121, 17, 12, 0, 0, TAU); c.fill(); }
  });
  const zahl = relief((c) => {
    rundum(c, 'EIN ZERO • NIX WERT • VIEL SPASS • ', 384, 54);
    for (let i = 0; i < 48; i++) { c.save(); c.rotate((i / 48) * TAU); c.fillStyle = i % 2 ? '#a2a2a2' : '#8a8a8a'; c.beginPath(); c.moveTo(-5, -190); c.lineTo(0, i % 2 ? -335 : -300); c.lineTo(5, -190); c.fill(); c.restore(); }
    c.fillStyle = '#777'; c.beginPath(); c.ellipse(0, 0, 196, 268, 0, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 88; c.beginPath(); c.ellipse(0, 0, 122, 194, 0, 0, TAU); c.stroke(); c.strokeStyle = '#b4b4b4'; c.lineWidth = 7; for (const [x, y] of [[146, 218], [98, 170]]) { c.beginPath(); c.ellipse(0, 0, x, y, 0, 0, TAU); c.stroke(); } c.fillStyle = '#ddd'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 16 : 40, w = (i / 10) * TAU; c.lineTo(Math.sin(w) * r, -Math.cos(w) * r); } c.fill();
  });
  praegung = [kopf, zahl];
  }
  const [kopf, zahl] = praegung;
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
/** Oberflächen der teuren Kisten: Samt, Marmor, Lava, Sternenhimmel. */
const EDEL = {
  samt: (c, z) => { for (let y = 0; y < 9; y++) for (let x = 0; x < 17; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 64, v = c.createRadialGradient(X, Y, 2, X, Y, 40); v.addColorStop(0, 'rgba(0,0,0,.55)'); v.addColorStop(0.4, 'rgba(255,90,110,.16)'); v.addColorStop(1, 'rgba(0,0,0,.2)'); c.fillStyle = v; c.fillRect(X - 40, Y - 40, 80, 80); c.fillStyle = '#e8b45a'; c.beginPath(); c.arc(X, Y, 5, 0, TAU); c.fill(); } },
  marmor: (c, z) => { for (let i = 0; i < 26; i++) { let x = z() * 1024, y = z() * 512, w = z() * TAU; c.strokeStyle = i % 4 ? `rgba(110,106,120,${0.12 + z() * 0.3})` : '#c8963c'; c.lineWidth = i % 4 ? 1 + z() * 5 : 1.5 + z() * 2; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 40; k++) { w += (z() - 0.5) * 0.9; x += Math.cos(w) * 16; y += Math.sin(w) * 16; c.lineTo(x, y); } c.stroke(); } },
  lava: (c, z) => { c.shadowColor = '#ff5a14'; c.shadowBlur = 22; c.lineCap = 'round'; for (let i = 0; i < 24; i++) { let x = z() * 1024, y = z() * 512, w = z() * TAU; for (let k = 0; k < 16; k++) { w += (z() - 0.5) * 1.5; const X = x + Math.cos(w) * 26, Y = y + Math.sin(w) * 26; for (const [f, d] of [['#ff3c0a', 7], ['#ffd27a', 2.5]]) { c.strokeStyle = f; c.lineWidth = d * (1 - k / 20); c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); } x = X; y = Y; } } },
  sterne: (c, z) => { for (const [f, n] of [['90,60,255', 9], ['255,60,190', 6], ['40,200,255', 7]]) for (let i = 0; i < n; i++) { const x = z() * 1024, y = z() * 512, q = 60 + z() * 170, v = c.createRadialGradient(x, y, 0, x, y, q); v.addColorStop(0, `rgba(${f},.6)`); v.addColorStop(1, `rgba(${f},0)`); c.fillStyle = v; c.fillRect(x - q, y - q, q * 2, q * 2); } for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + z() * 0.7})`; c.beginPath(); c.arc(z() * 1024, z() * 512, 0.6 + z() ** 6 * 5, 0, TAU); c.fill(); } },
};
function edelkiste(farbe, licht, stoff) {
  let k = 77; const z = () => (k = (k * 16807) % 2147483647) / 2147483647, haut = leinwand(1024, 512, (c) => { c.fillStyle = farbe; c.fillRect(0, 0, 1024, 512); EDEL[stoff](c, z); });
  haut.wrapS = haut.wrapT = T.RepeatWrapping; haut.repeat.set(0.25, 0.4); haut.offset.set(0.5, 0.45);
  const g = new T.Group(), hell = stoff === 'lava' || stoff === 'sterne', m = lack('#fff', stoff === 'samt' ? 0.6 : 0.16, { map: haut, ...(hell ? { emissive: '#fff', emissiveMap: haut, emissiveIntensity: 0.75 } : {}) }), G = gold(0.16), L = new T.MeshBasicMaterial({ color: licht });
  const matt = m.clone(); Object.assign(matt, { roughness: 0.95, clearcoat: 0, envMapIntensity: 0.3 }); matt.color.setScalar(0.62); // der Deckel spiegelt sonst nur den hellen Himmel
  const setze = (o, x, y, t) => { o.position.set(x, y, t); g.add(o); return o; };
  setze(rundbox(4, 1.9, 2.6, 0.14, m), 0, -0.45, 0); setze(rundbox(4.12, 0.72, 2.72, 0.2, m), 0, 0.92, 0); setze(rundbox(3.66, 0.14, 2.36, 0.07, G), 0, 1.3, 0); setze(rundbox(3.36, 0.2, 2.06, 0.08, matt), 0, 1.32, 0); setze(mesh(new T.BoxGeometry(3.9, 0.1, 2.52), L, 0, 0), 0, 0.53, 0).castShadow = false;
  for (const y of [-1.34, 0.42, 0.64, 1.2]) setze(rundbox(4.2, 0.12, 2.82, 0.05, G), 0, y, 0);
  for (const x of [-2, 2]) for (const t of [-1.3, 1.3]) { setze(rundbox(0.34, 2.06, 0.34, 0.09, G), x, -0.42, t); setze(rundbox(0.38, 0.8, 0.38, 0.1, G), x, 0.92, t); setze(mesh(new T.SphereGeometry(0.27, 40, 28), G, 0, 0), x, -1.62, t); setze(mesh(new T.SphereGeometry(0.17, 32, 24), G, 0, 0), x, 1.44, t); }
  for (const x of [-1.12, 1.12]) { setze(rundbox(0.26, 1.7, 2.74, 0.06, G), x, -0.45, 0); setze(rundbox(0.26, 0.78, 2.86, 0.07, G), x, 0.92, 0); for (const y of [-1, -0.45, 0.1]) { const d = diamant(licht); d.scale.setScalar(0.1); d.rotation.x = Math.PI / 2; setze(d, x, y, 1.42); } }
  const ring = setze(mesh(new T.TorusGeometry(0.5, 0.11, 24, 64), G, 0, 0), 0, 0.4, 1.46), stein = diamant(licht); stein.scale.setScalar(0.36); stein.rotation.x = Math.PI / 2; setze(stein, 0, 0.4, 1.5); setze(mesh(new T.CylinderGeometry(0.5, 0.5, 0.2, 48), G, 0, 0), 0, 0.4, 1.36).rotation.x = Math.PI / 2; ring.castShadow = false;
  const kr = krone(), b = new T.Box3().setFromObject(kr), h = b.getSize(new T.Vector3()); kr.scale.setScalar(1.25 / h.x); setze(kr, 0, 1.42 - (b.min.y * 1.25) / h.x, 0);
  for (const x of [-2.16, 2.16]) { const q = setze(mesh(new T.TorusGeometry(0.42, 0.075, 18, 48, Math.PI), G, 0, 0), x, -0.3, 0); q.rotation.set(0, Math.PI / 2, Math.PI); }
  return g;
}
export function kiste(farbe, licht, stoff) {
  if (stoff) return edelkiste(farbe, licht, stoff);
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
export function zahlenkugel(n, farbe, breit = 1024) {
  const fein = breit > 512;
  return mesh(new T.SphereGeometry(1, fein ? 64 : 28, fein ? 48 : 20), lack('#fff', 0.12, { map: leinwand(breit, breit / 2, (c) => { const w = 1024, h = 512; c.scale(breit / w, breit / w); c.fillStyle = farbe; c.fillRect(0, 0, w, h); for (const x of [w * 0.25, w * 0.75]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, h / 2, 92, 92, 0, 0, TAU); c.fill(); c.fillStyle = '#0a0a0c'; c.font = `700 112px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '-5px'; c.fillText(n, x, h / 2 + 8); } }) }));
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
/** Torwart aus weichen Formen: Trikot mit Falten, Gesicht, Handschuhe mit Fingern. Arme und Beine hängen in eigenen Gruppen. */
export function torwart(farbe = '#c6ff2e') {
  const g = new T.Group(), S = kugelstab, w = (k, ...f) => (x, y, z) => f.reduce((a, q) => (a === null ? q(x, y, z) : weich(a, q(x, y, z), k)), null);
  const stoff = (r) => mat(r, 0.62, 0, { sheen: 0.6, sheenRoughness: 0.5 }), trikot = mat(farbe, 0.55, 0, { emissive: farbe, emissiveIntensity: 0.07 }), dunkel = stoff('#14161c'), haut = mat('#d99a73', 0.5, 0, { clearcoat: 0.25, clearcoatRoughness: 0.5 }), haare = mat('#24150c', 0.7), orange = lack('#ff5a1e', 0.4), weiss = mat('#f4f5f7', 0.45), sohle = lack('#16181f', 0.4);
  const teil = (f, box, m, s = 0.02) => { const q = mesh(knete(f, box, s), m); return q; }, falten = (f, a = 0.006) => (x, y, z) => f(x, y, z) + a * Math.sin(y * 46 + Math.sin(x * 17 + z * 9) * 2.4) * Math.sin(x * 21 + z * 14 + 1);
  // Rumpf: breite Schultern, schmale Taille
  const platt = (f, k) => (x, y, z) => f(x, y, z / k) * k, rumpf = platt(w(0.12, S([-0.15, 1.44, 0], [0.15, 1.44, 0], 0.125), S([0, 1.32, 0.01], [0, 1.02, 0], 0.235, 0.19), S([-0.12, 1.32, 0.03], [0.12, 1.32, 0.03], 0.14), S([-0.08, 0.98, 0], [0.08, 0.98, 0], 0.13), S([-0.24, 1.43, 0], [0.24, 1.43, 0], 0.085)), 0.74);
  g.add(teil(falten(rumpf), [-0.42, 0.82, -0.26, 0.42, 1.62, 0.26], trikot)); const kragen = mesh(new T.TorusGeometry(0.082, 0.017, 12, 40), dunkel, 0, 1.545, 0.005); kragen.rotation.x = Math.PI / 2 + 0.12; g.add(kragen);
  g.add(teil(falten(platt(w(0.08, S([-0.09, 0.9, 0], [0.09, 0.9, 0], 0.145, 0.145), S([-0.12, 0.8, 0], [0.12, 0.8, 0], 0.125, 0.125)), 0.86), 0.004), [-0.34, 0.62, -0.24, 0.34, 1.08, 0.24], dunkel));
  // Kopf
  const K = (x, y, z) => [x, y, z], schaedel = w(0.07, (x, y, z) => (Math.hypot(x / 0.115, (y - 0.035) / 0.135, (z + 0.01) / 0.132) - 1) * 0.115, S(K(0, -0.055, 0.035), K(0, -0.085, 0.06), 0.068, 0.044)), gesicht = w(0.022, schaedel, S(K(0, 0.025, 0.12), K(0, -0.022, 0.145), 0.011, 0.019), S(K(-0.05, 0.045, 0.106), K(0.05, 0.045, 0.106), 0.02), S(K(-0.115, 0.02, 0), K(-0.12, -0.015, 0), 0.022, 0.014), S(K(0.115, 0.02, 0), K(0.12, -0.015, 0), 0.022, 0.014), S(K(0, -0.08, -0.02), K(0, -0.19, -0.015), 0.064, 0.072));
  const auge = (s) => gruppe(mesh(new T.SphereGeometry(0.0165, 20, 14), weiss, s * 0.043, 0.02, 0.1), mesh(new T.SphereGeometry(0.0088, 16, 12), mat('#1a120c', 0.15), s * 0.041, 0.02, 0.1125)), braue = (s) => { const q = mesh(new T.CapsuleGeometry(0.0062, 0.032, 6, 10), haare, s * 0.044, 0.052, 0.12); q.rotation.z = Math.PI / 2 + s * 0.16; return q; }, mund = mesh(new T.CapsuleGeometry(0.0048, 0.034, 6, 10), mat('#8f4a3c', 0.6), 0, -0.056, 0.1005); mund.rotation.z = Math.PI / 2;
  const schopf = (x, y, z) => Math.max((Math.hypot(x / 0.124, (y - 0.047) / 0.139, (z + 0.018) / 0.14) - 1) * 0.12 + 0.003 * Math.sin(x * 160 + z * 60), 0.055 - y + z * 0.62 - Math.max(0, -z) * 0.75);
  const kopf = gruppe(teil(gesicht, [-0.16, -0.24, -0.17, 0.16, 0.2, 0.19], haut, 0.009), teil(schopf, [-0.15, -0.1, -0.18, 0.15, 0.21, 0.16], haare, 0.009), auge(-1), auge(1), braue(-1), braue(1), mund); kopf.position.set(0, 1.735, 0.015); kopf.scale.setScalar(1.06); g.add(kopf);
  const nr = leinwand(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.fillStyle = '#10130a'; c.font = `900 190px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', 128, 136); }), num = new T.Mesh(new T.PlaneGeometry(0.27, 0.27), new T.MeshBasicMaterial({ map: nr, transparent: true })); num.position.set(0, 1.27, 0.19); g.add(num);
  const glied = (x, y, teile) => { const q = new T.Group(); q.add(...teile); q.position.set(x, y, 0); g.add(q); return q; };
  const arme = [-1, 1].map((s) => {
    const aermel = falten(w(0.05, S([-s * 0.05, 0.0, 0], [0, -0.06, 0], 0.085, 0.082), S([0, -0.05, 0], [0, -0.27, -0.012], 0.08, 0.06), S([0, -0.27, -0.012], [0, -0.5, 0.045], 0.062, 0.043)), 0.004);
    const hand = w(0.02, S([0, -0.57, 0.055], [0, -0.64, 0.07], 0.056, 0.058), ...[-1.5, -0.5, 0.5, 1.5].map((i) => S([i * 0.03, -0.67, 0.075], [i * 0.043, -0.775 + Math.abs(i) * 0.012, 0.095], 0.022, 0.019)), S([-s * 0.05, -0.6, 0.07], [-s * 0.105, -0.67, 0.1], 0.023, 0.019)), bund = mesh(new T.CylinderGeometry(0.053, 0.05, 0.065, 28), weiss, 0, -0.525, 0.05); bund.rotation.x = -0.25;
    return glied(s * 0.265, 1.45, [teil(aermel, [-0.16, -0.58, -0.13, 0.16, 0.13, 0.14], trikot, 0.018), teil((x, y, z) => hand(x, y, z / 0.8) * 0.8, [-0.16, -0.84, -0.03, 0.16, -0.48, 0.18], orange, 0.011), bund]);
  });
  const beine = [-1, 1].map((s) => glied(s * 0.115, 0.8, [
    teil(falten(S([0, -0.0, 0], [s * 0.012, -0.2, 0.012], 0.1, 0.108), 0.005), [-0.17, -0.36, -0.16, 0.17, 0.15, 0.18], dunkel), teil(w(0.03, S([0, -0.2, 0.01], [0, -0.38, 0.02], 0.084, 0.058), S([0, -0.385, 0.035], [0, -0.41, 0.035], 0.044)), [-0.12, -0.5, -0.11, 0.12, -0.1, 0.13], haut, 0.018),
    teil(w(0.05, S([0, -0.43, 0.012], [0, -0.7, -0.01], 0.058, 0.04), S([0, -0.5, -0.02], [0, -0.55, -0.02], 0.05)), [-0.1, -0.78, -0.11, 0.1, -0.36, 0.1], trikot, 0.016), mesh(new T.TorusGeometry(0.056, 0.011, 10, 30).rotateX(Math.PI / 2), dunkel, 0, -0.44, 0.012),
    teil((x, y, z) => w(0.05, S([0, -0.715, -0.03], [0, -0.735, 0.03], 0.05, 0.048), S([0, -0.745, 0.05], [s * 0.012, -0.76, 0.15], 0.046, 0.034))(x, y, z), [-0.09, -0.84, -0.1, 0.09, -0.65, 0.2], orange, 0.012), mesh(rundeSohle(), sohle, 0, -0.792, 0.045)]));
  return Object.assign(g, { kopf, arme, beine });
}
const rundeSohle = () => new T.CapsuleGeometry(0.04, 0.15, 6, 18).rotateX(Math.PI / 2).scale(1, 0.32, 1);

/** Schwert, Klinge nach oben, für das Duell. */
export function schwert(farbe = '#c8102e') {
  const klinge = platte([[-0.24, 0], [0.24, 0], [0.2, 3.7], [0, 4.4], [-0.2, 3.7]], 0.05, mat('#c9d2e0', 0.3, 0.45, { clearcoat: 1, clearcoatRoughness: 0.1 }), { fase: 0.12 });
  const rinne = mesh(new T.BoxGeometry(0.06, 3, 0.3), mat('#8b95a6', 0.35, 0.5), 0, 1.7, 0.02);
  const parier = platte([[-1, 0.05], [0, -0.18, 1, 0.05], [1.05, 0.34], [0, 0.08, -1.05, 0.34]], 0.2, gold(), { fase: 0.06 }), griff = mesh(new T.CylinderGeometry(0.15, 0.17, 1.15, 40), lack(farbe, 0.5), 0, -0.68, 0);
  const g = gruppe(klinge, rinne, parier, griff, mesh(new T.SphereGeometry(0.27, 40, 28), gold(), 0, -1.38, 0), mesh(new T.SphereGeometry(0.15, 32, 24), glas(farbe), 0, 0.12, 0.2));
  for (let i = 0; i < 6; i++) { const r = mesh(new T.TorusGeometry(0.17, 0.028, 12, 40), gold(), 0, -0.25 - i * 0.17, 0); r.rotation.x = Math.PI / 2; g.add(r); }
  return g;
}

/* ---------- Darts ---------- */
export const DARTFOLGE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
/** Scheibe mit Radius 2 bis zum Doppelring, Blick nach +z. */
export function dartscheibe() {
  const R = 2, Q = 1024, k = 452 / R, tx = leinwand(Q, Q, (c) => {
    c.fillStyle = '#0b0b0d'; c.fillRect(0, 0, Q, Q); c.translate(512, 512);
    const ring = (a, b, f) => { for (let i = 0; i < 20; i++) { const w = ((i - 5) / 20) * TAU - TAU / 40; c.fillStyle = f[i % 2]; c.beginPath(); c.arc(0, 0, b * k, w, w + TAU / 20); c.arc(0, 0, a * k, w + TAU / 20, w, true); c.fill(); } };
    ring(0.19, 1.165, ['#141416', '#ecdcb4']); ring(1.165, 1.26, ['#d3122b', '#0f8a45']); ring(1.26, 1.9, ['#141416', '#ecdcb4']); ring(1.9, 2, ['#d3122b', '#0f8a45']);
    c.fillStyle = '#0f8a45'; c.beginPath(); c.arc(0, 0, 0.19 * k, 0, TAU); c.fill(); c.fillStyle = '#d3122b'; c.beginPath(); c.arc(0, 0, 0.08 * k, 0, TAU); c.fill();
    for (let i = 0; i < 26000; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 452; c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.11)' : 'rgba(255,255,255,.055)'; c.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2); }
  });
  const g = gruppe(mesh(new T.CylinderGeometry(2.62, 2.62, 0.36, 128), mat('#101012', 0.75), 0, 0, -0.2), mesh(new T.CircleGeometry(512 / k, 128), mat('#fff', 0.82, 0, { map: tx }), 0, 0, 0)); g.children[0].rotation.x = Math.PI / 2;
  const d = chrom(0.2); for (const r of [0.08, 0.19, 1.165, 1.26, 1.9, 2]) g.add(mesh(new T.TorusGeometry(r, 0.009, 8, 160), d, 0, 0, 0.008));
  for (let i = 0; i < 20; i++) { const w = ((i + 0.5) / 20) * TAU, s = mesh(new T.CylinderGeometry(0.008, 0.008, 1.81, 6), d, Math.sin(w) * 1.095, Math.cos(w) * 1.095, 0.008); s.rotation.z = -w; g.add(s); }
  const zahlen = leinwand(1024, 1024, (c) => { c.clearRect(0, 0, 1024, 1024); c.fillStyle = '#f2f4f8'; c.font = `700 74px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; DARTFOLGE.forEach((n, i) => { const w = (i / 20) * TAU; c.fillText(n, 512 + Math.sin(w) * 452, 516 - Math.cos(w) * 452); }); });
  const z = new T.Mesh(new T.PlaneGeometry(5.24, 5.24), new T.MeshBasicMaterial({ map: zahlen, transparent: true })); z.position.z = 0.02; g.add(z);
  g.add(mesh(new T.TorusGeometry(2.6, 0.05, 16, 160), chrom(0.25), 0, 0, 0)); return g;
}
/** Pfeil, Spitze im Ursprung, Flug nach +z. */
export function dart(farbe = '#ff3b52') {
  const l = (pts, m) => { const q = lathe(pts, m, 40); q.rotation.x = Math.PI / 2; return q; };
  const g = gruppe(l([[0, 0], [0.018, 0.12], [0.022, 0.42]], chrom(0.12)), l([[0.022, 0.42], [0.06, 0.5], [0.072, 0.7], [0.07, 1.1], [0.045, 1.28]], mat('#c9ced8', 0.28, 0.85)), l([[0.03, 1.28], [0.026, 1.95]], lack('#101014', 0.3)));
  for (let i = 0; i < 8; i++) { const r = mesh(new T.TorusGeometry(0.071, 0.008, 8, 32), stahl(0.3), 0, 0, 0.68 + i * 0.055); g.add(r); }
  const fl = lack(farbe, 0.3, { side: T.DoubleSide, emissive: farbe, emissiveIntensity: 0.25 }); for (let i = 0; i < 4; i++) { const f = platte([[0, 0], [0.24, 0.16], [0.24, 0.42], [0, 0.55]], 0.006, fl, { fase: 0.004 }), q = new T.Group(); f.rotation.x = Math.PI / 2; q.add(f); q.rotation.z = (i / 4) * TAU + 0.78; q.position.z = 1.5; g.add(q); }
  return g;
}

/* ---------- Fische und was sonst im See liegt ---------- */
/** Fisch, Kopf nach +x. l Länge, h Höhe, b Breite, f [Rücken, Seite, Bauch, Flossen], m Muster, x Besonderheiten. */
let schuppen;
const schuppenbild = () => (schuppen ||= (() => { const t = leinwand(256, 256, (c) => { c.fillStyle = '#555'; c.fillRect(0, 0, 256, 256); for (let y = -1; y < 9; y++) for (let x = -1; x < 9; x++) { const u = x * 32 + (y % 2 ? 16 : 0), v = y * 32, q = c.createRadialGradient(u + 16, v + 4, 3, u + 16, v + 12, 22); q.addColorStop(0, '#fff'); q.addColorStop(0.75, '#999'); q.addColorStop(1, '#222'); c.fillStyle = q; c.beginPath(); c.arc(u + 16, v + 10, 19, 0, TAU); c.fill(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(18, 9); t.colorSpace = T.NoColorSpace; return t; })());
export function fisch({ l = 2, h = 0.6, b = 0.34, f, m = () => null, schwanz = 0.8, ruecken = 0.5, metall = 0, maul = 0, x }) {
  const g = new T.SphereGeometry(1, 72, 48), p = g.attributes.position, col = new Float32Array(p.count * 3), [R, S, B] = f.map((q) => new T.Color(q)), c = new T.Color(), W = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i), y = p.getY(i), z = p.getZ(i), eng = 0.16 + 0.84 * Math.min(1, Math.max(0, (t + 1.02) / 1.05)) ** 0.8, spitz = t > 0.45 ? 1 - maul * ((t - 0.45) / 0.55) ** 1.4 : 1;
    const q = Math.sqrt(Math.max(0, 1 - t * t)) || 1e-3, hoch = y / q; p.setXYZ(i, t * l, y * h * eng * spitz * (1 + 0.1 * (1 - Math.abs(t))), z * b * eng * spitz);
    c.copy(S); if (hoch > 0) c.lerp(R, Math.min(1, hoch * 1.5)); else c.lerp(B, Math.min(1, -hoch * 1.7));
    const mu = m(t, hoch, z); if (mu) c.lerp(W.set(mu[0]), mu[1]);
    // Kiemendeckel
    if (Math.abs(t - 0.56 + hoch * hoch * 0.1) < 0.018 && Math.abs(hoch) < 0.75) c.multiplyScalar(0.45);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const haut = mat('#fff', metall ? 0.22 : 0.3, metall, { vertexColors: true, bumpMap: schuppenbild(), bumpScale: 1.6, clearcoat: 0.7, clearcoatRoughness: 0.2, iridescence: metall ? 0 : 0.35, iridescenceIOR: 1.4 }), fl = mat(f[3], 0.4, metall * 0.8, { side: T.DoubleSide, clearcoat: 0.6 });
  const o = gruppe(mesh(g, haut)), flosse = (pts, x, y, z = 0, rx = 0, ry = 0, rz = 0) => { const q = platte(pts, 0.02, fl, { fase: 0.015 }); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); o.add(q); return q; }, s = schwanz;
  const hinten = new T.Group(); const sw = platte([[0.14, 0.05], [-0.25 * s, 0.35 * s, -0.95 * s, 0.85 * s], [-0.62 * s, 0, -0.95 * s, -0.85 * s], [-0.25 * s, -0.35 * s, 0.14, -0.05]], 0.02, fl, { fase: 0.015 }); hinten.add(sw); hinten.position.x = -l * 0.98; o.add(hinten);
  if (ruecken) { const r = ruecken; flosse([[0.5, 0], [0.32, r, -0.05, r * 1.05], [-0.5, r * 0.55, -0.8, 0]], -l * 0.05, h * 0.86); flosse([[0.25, 0], [0.05, -r * 0.7, -0.3, -r * 0.75], [-0.28, -0.1, -0.35, 0]], -l * 0.42, -h * 0.55); }
  for (const q of [-1, 1]) { flosse([[0.12, 0.05], [-0.1, 0.1, -0.6, -0.2], [-0.4, -0.34, 0, -0.1]], l * 0.36, -h * 0.28, q * b * 0.9, q * 0.28, q * -0.35, 0.35); const a = mesh(new T.SphereGeometry(1, 28, 20), lack('#f6f2df', 0.15), l * 0.74, h * 0.2 * (1 - maul * 0.5), q * b * 0.52 * (1 - maul * 0.4)); a.scale.set(0.105, 0.105, 0.05); const n = mesh(new T.SphereGeometry(1, 20, 14), lack('#08080a', 0.05), l * 0.755, h * 0.2 * (1 - maul * 0.5), q * (b * 0.52 * (1 - maul * 0.4) + 0.036)); n.scale.set(0.062, 0.062, 0.03); o.add(a, n); }
  { const e = l * (1 - maul * 0.03), mu = mesh(new T.TorusGeometry(0.17, 0.02, 10, 30, 1.7), lack(new T.Color(f[0]).multiplyScalar(0.35), 0.4), e - 0.2, -h * 0.02, 0); mu.scale.set(1, 0.7, 1); for (const q of [-1, 1]) { const k = mu.clone(); k.position.z = q * b * 0.23 * (1 - maul * 0.55); k.rotation.set(0, q * -0.75, -1.9); o.add(k); } }
  x?.(o, flosse, { l, h, b, fl, haut }); o.hinten = hinten; return o;
}
const streif = (n, w, farbe, k = 0.8) => (t, y) => (Math.sin(t * n) > w && y > -0.45 && t < 0.5 ? [farbe, k] : null), tupf = (farbe, d = 0.13, k = 0.85) => (t, y, z) => { const a = Math.sin(t * 41 + Math.sin(y * 9) * 2) * Math.sin(y * 13 + t * 7) * Math.sin(z * 11 + t * 17 + 1); return y > -0.35 && a > 1 - d * 5 ? [farbe, k] : null; };
const barteln = (n, farbe, len = 0.6) => (o, _, { l, h, b }) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) o.add(stiel([[l * 0.95, -h * 0.15, s * b * 0.25], [l * 1.02 + i * 0.05, -h * 0.4 - len * 0.3, s * (b * 0.6 + i * 0.12)], [l * 0.86 + i * 0.12, -h * 0.5 - len, s * (b * 0.8 + i * 0.2)]], 0.025, farbe)); };
const gummi = () => mat('#1c1d22', 0.75);
/** Alle zwanzig Fänge in der Reihenfolge aus fische.js, jeder ungefähr vier Einheiten groß. */
export const FANG = [
  () => { const L = lack('#5a3a22', 0.6), g = gruppe(platte([[-0.75, 1.9], [0.45, 1.9], [0.5, 0.1], [1.0, -0.45, 1.85, -0.55], [2.15, -0.75, 2.1, -1.25], [-0.75, -1.25]], 0.72, L, { fase: 0.2 })), sohle = platte([[-0.85, -1.3], [2.2, -1.3], [2.2, -1.58], [0.45, -1.58], [0.4, -1.45], [-0.05, -1.45], [-0.1, -1.72], [-0.85, -1.72]], 0.85, gummi(), { fase: 0.08 }); g.add(sohle); const rand = rundbox(1.55, 0.3, 1.22, 0.12, lack('#3b2412', 0.7)); rand.position.set(-0.15, 1.95, 0); g.add(rand); const loch = mesh(new T.CylinderGeometry(0.5, 0.5, 0.1, 40), new T.MeshBasicMaterial({ color: '#050403' }), -0.15, 2.08); g.add(loch); for (let i = 0; i < 4; i++) { const s = mesh(new T.CapsuleGeometry(0.05, 0.75, 6, 12), lack('#d9c9a0', 0.6), 0.5 + (i > 2 ? 0.25 : 0), 1.35 - i * 0.45, 0); s.rotation.x = Math.PI / 2; g.add(s); } g.add(stiel([[-0.5, 2.0, 0.3], [-0.9, 2.5, 0.5], [-1.2, 1.7, 0.7], [-1.1, 0.9, 0.75]], 0.07, '#2f8a3c')); return g; },
  () => { const g = gruppe(lathe([[0, -1.5], [1.15, -1.5], [1.22, -1.42], [1.15, -1.34], [1.15, 1.34], [1.22, 1.42], [1.15, 1.5], [0, 1.5]], chrom(0.22))); const e = leinwand(1024, 512, (c) => { c.fillStyle = '#c21f2e'; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#f7e9c8'; c.fillRect(0, 60, 1024, 26); c.fillRect(0, 426, 1024, 26); c.font = `900 150px ${FONT}`; c.textAlign = 'center'; c.fillText('BOHNEN', 256, 300); c.fillText('BOHNEN', 768, 300); c.fillStyle = 'rgba(90,50,10,.5)'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 512, Math.random() * 22, 0, 7); c.fill(); } }), et = mesh(new T.CylinderGeometry(1.17, 1.17, 2.3, 96, 1, true), mat('#fff', 0.55, 0, { map: e })); et.rotation.y = 1.4; g.add(et); const d = mesh(new T.CylinderGeometry(1.12, 1.12, 0.05, 64), chrom(0.25), 0.55, 2.35, 0); d.rotation.z = 1.15; const d2 = mesh(new T.CylinderGeometry(1.08, 1.08, 0.05, 64), new T.MeshBasicMaterial({ color: '#0a0705' }), 0, 1.49, 0); g.add(d, d2); g.rotation.z = 0.35; return g; },
  () => { const g = gruppe(mesh(new T.TorusGeometry(1.75, 0.26, 24, 120), gummi()), mesh(new T.TorusGeometry(1.45, 0.09, 16, 120), chrom(0.25)), mesh(new T.CylinderGeometry(0.18, 0.18, 0.5, 32), chrom())); g.children[2].rotation.x = Math.PI / 2; for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, n = mesh(new T.BoxGeometry(0.1, 0.12, 0.5), gummi(), Math.cos(a) * 2, Math.sin(a) * 2, 0); n.rotation.z = a; g.add(n); } for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, sp = mesh(new T.CylinderGeometry(0.015, 0.015, 1.4, 6), chrom(), Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0); sp.rotation.z = a + Math.PI / 2; g.add(sp); } g.add(stiel([[1.2, -1.6, 0.3], [0.9, -2.3, 0.35], [1.3, -2.7, 0.2]], 0.07, '#2f8a3c')); return g; },
  () => { const s = leinwand(512, 1024, (c) => { const v = c.createLinearGradient(0, 0, 512, 1024); v.addColorStop(0, '#0e2a6b'); v.addColorStop(1, '#5a1a8a'); c.fillStyle = v; c.fillRect(0, 0, 512, 1024); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `700 150px ${FONT}`; c.fillText('03:17', 256, 300); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.roundRect(36, 420, 440, 190, 34); c.fill(); c.fillStyle = '#111'; c.font = `700 46px ${FONT}`; c.fillText('Mama', 256, 495); c.font = `500 40px ${FONT}`; c.fillText('27 verpasste Anrufe', 256, 560); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(90, 1024); c.lineTo(190, 800); c.lineTo(130, 660); c.moveTo(190, 800); c.lineTo(400, 700); c.moveTo(190, 800); c.lineTo(330, 940); c.stroke(); }); const g = gruppe(rundbox(1.9, 3.8, 0.26, 0.28, mat('#22252d', 0.25, 0.8))); g.add(mesh(new T.PlaneGeometry(1.72, 3.6), mat('#fff', 0.1, 0, { map: s, emissiveMap: s, emissive: '#fff', emissiveIntensity: 0.55, clearcoat: 1 }), 0, 0, 0.14), stiel([[-0.9, 0.6, 0.2], [-0.2, 0.2, 0.32], [0.5, -0.4, 0.28], [1.1, -0.9, 0.1]], 0.06, '#2f8a3c')); return g; },
  () => fisch({ l: 1.9, h: 0.68, b: 0.34, f: ['#4d6572', '#c9d6dc', '#f4f1e6', '#d8452a'] }),
  () => fisch({ l: 1.8, h: 0.72, b: 0.4, f: ['#3c4a1c', '#a7a93e', '#f2ecc8', '#e0561e'], m: streif(13, 0.55, '#232c0e'), ruecken: 0.7 }),
  () => fisch({ l: 1.9, h: 0.86, b: 0.5, f: ['#4a3512', '#a87b2c', '#e8c67a', '#7a4a1e'], m: (t, y) => (Math.sin(t * 44) * Math.sin(y * 15) > 0.62 && t < 0.5 ? ['#5a3d12', 0.55] : null), x: barteln(1, '#a87b2c', 0.3) }),
  () => { const k = new T.CatmullRomCurve3([[-2.2, -0.5, 0], [-1.5, 0.45, 0.3], [-0.5, 0.2, -0.3], [0.3, -0.55, 0.1], [1.2, -0.1, 0.35], [1.9, 0.55, 0]].map((q) => new T.Vector3(...q))), t = new T.TubeGeometry(k, 160, 0.27, 28), p = t.attributes.position; for (let i = 0; i <= 160; i++) { const c = k.getPointAt(i / 160), s = Math.min(1, (i / 160) * 3 + 0.12) * (i > 150 ? 1 - ((i - 150) / 10) ** 2 * 0.85 : 1); for (let j = 0; j <= 28; j++) { const q = i * 29 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * s, c.y + (p.getY(q) - c.y) * s, c.z + (p.getZ(q) - c.z) * s); } } t.computeVertexNormals(); const g = gruppe(mesh(t, lack('#4a4f2a', 0.18))); for (const s of [-1, 1]) g.add(mesh(new T.SphereGeometry(0.085, 20, 14), lack('#f4e6a0', 0.1), 1.6, 0.42, s * 0.235), mesh(new T.SphereGeometry(0.05, 16, 12), lack('#080808', 0.05), 1.63, 0.44, s * 0.295)); return g; },
  () => fisch({ l: 2.3, h: 0.46, b: 0.32, f: ['#33431c', '#7c8c3e', '#ecebc6', '#a35a22'], m: tupf('#dfe08a', 0.16, 0.7), maul: 0.55, ruecken: 0.42 }),
  () => fisch({ l: 2.2, h: 0.5, b: 0.33, f: ['#4a5236', '#98a082', '#f0f0e2', '#7f8560'], m: streif(17, 0.6, '#363d26', 0.6), maul: 0.35, ruecken: 0.72 }),
  () => fisch({ l: 2.15, h: 0.56, b: 0.36, f: ['#2c4560', '#b9c6d2', '#f7f7f5', '#5a6b7c'], m: tupf('#1b2738', 0.12), maul: 0.3 }),
  () => fisch({ l: 1.95, h: 0.58, b: 0.36, f: ['#3f6a4a', '#b8c9b4', '#f5f2ea', '#c27a52'], m: (t, y, z) => (Math.abs(y - 0.02) < 0.2 ? ['#ff5a86', 0.72] : tupf('#1c2a1e', 0.13)(t, y, z)) }),
  () => fisch({ l: 2.3, h: 0.6, b: 0.62, f: ['#2a2c26', '#5a5c4a', '#cfc9b0', '#3a3c32'], m: tupf('#1a1b16', 0.18, 0.6), ruecken: 0.22, schwanz: 0.7, x: barteln(2, '#6a6a55', 0.9) }),
  () => fisch({ l: 2.4, h: 0.46, b: 0.36, f: ['#3a4048', '#7a828c', '#e6e4dc', '#59616b'], maul: 0.75, ruecken: 0.4, x: (o, fl, d) => { for (let i = 0; i < 9; i++) { const k = mesh(new T.ConeGeometry(0.12, 0.2, 4), lack('#dfe3e6', 0.3), 1.1 - i * 0.32, d.h * (0.98 - Math.abs(i - 3) * 0.05), 0); k.scale.z = 0.5; o.add(k); } barteln(2, '#c9c4b4', 0.25)(o, fl, d); } }),
  () => fisch({ l: 2.4, h: 0.62, b: 0.5, f: ['#39434f', '#6d7a88', '#f3f5f7', '#4a5562'], maul: 0.55, ruecken: 0, schwanz: 1.05, x: (o, fl, { l, h, b }) => { fl([[0.45, 0], [0.05, 0.5, -0.35, 1.05], [-0.28, 0.4, -0.4, 0]], 0.1, h * 0.86); for (const s of [-1, 1]) { fl([[0.3, 0], [-0.1, 0.1, -0.95, 0.95], [-0.5, 0.15, -0.3, 0]], 0.75, -h * 0.35, s * b * 0.75, s * 2.0, 0, 0); for (let i = 0; i < 4; i++) { const k = mesh(new T.CapsuleGeometry(0.018, 0.3, 4, 8), lack('#20262e', 0.4), l * 0.42 - i * 0.12, 0, s * b * (0.88 - i * 0.0)); o.add(k); } } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = mesh(new T.ConeGeometry(0.045, 0.14, 8), lack('#fff', 0.1), l * 0.86 - i * 0.05, -h * 0.13 - i * 0.012, s * (0.05 + i * 0.022)); z.rotation.x = Math.PI; o.add(z); } } }),
  () => fisch({ l: 2.1, h: 0.52, b: 0.36, f: ['#16264f', '#4a6cb0', '#eef2f8', '#1c2f63'], maul: 0.5, ruecken: 0, schwanz: 1.15, x: (o, fl, { l, h }) => { const s = mesh(new T.ConeGeometry(0.085, 1.9, 24), lack('#24386e', 0.25), l * 0.92 + 0.95, h * 0.02, 0); s.rotation.z = -Math.PI / 2; s.scale.z = 0.7; o.add(s); fl([[0.4, 0], [0.45, 0.8, 0.05, 1.15], [0.05, 0.35, -0.9, 0.12], [-1, 0]], 0.55, h * 0.8); } }),
  () => fisch({ l: 1.9, h: 0.86, b: 0.5, f: ['#e8a020', '#ffc94a', '#fff0b0', '#ffb52a'], metall: 0.85, m: (t, y) => (Math.sin(t * 44) * Math.sin(y * 15) > 0.62 && t < 0.5 ? ['#b87410', 0.5] : null), schwanz: 1.1, x: (o, fl, { h }) => { const k = platte([[-0.38, 0], [0.38, 0], [0.5, 0.5], [0.22, 0.24], [0, 0.62], [-0.22, 0.24], [-0.5, 0.5]], 0.12, lack('#ffcf3a', 0.15, { emissive: '#7a4a00', emissiveIntensity: 0.5 }), { fase: 0.05 }); k.position.set(1.05, h * 0.78, 0); k.rotation.z = -0.35; o.add(k, mesh(new T.SphereGeometry(0.08, 20, 14), glas('#e01a40'), 1.12, h * 0.78 + 0.18, 0.1)); } }),
  () => { const H = lack('#c2334d', 0.22), g = new T.Group(), k = mesh(new T.SphereGeometry(1, 56, 40), H, 0, 1.05, 0); k.scale.set(0.95, 1.2, 0.9); g.add(k); for (const s of [-1, 1]) { g.add(mesh(new T.SphereGeometry(0.27, 28, 20), lack('#fff', 0.1), s * 0.42, 0.72, 0.72), mesh(new T.SphereGeometry(0.14, 24, 16), lack('#08080a', 0.05), s * 0.42, 0.7, 0.93)); const br = rundbox(0.5, 0.1, 0.12, 0.04, lack('#7a1428', 0.4)); br.position.set(s * 0.42, 1.06, 0.88); br.rotation.z = s * 0.35; g.add(br); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2, r = (d, y, w = 0) => [Math.cos(a + w) * d, y, Math.sin(a + w) * d], c = new T.CatmullRomCurve3([r(0.3, 0.3), r(0.95, -0.3), r(1.55, -0.75, 0.15), r(2.15, -0.35, 0.35), r(2.2, 0.3, 0.55), r(1.85, 0.4, 0.62)].map((q) => new T.Vector3(...q))), t = new T.TubeGeometry(c, 60, 0.24, 18), p = t.attributes.position; for (let u = 0; u <= 60; u++) { const m = c.getPointAt(u / 60), s = 1 - (u / 60) * 0.82; for (let j = 0; j <= 18; j++) { const q = u * 19 + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * s, m.y + (p.getY(q) - m.y) * s, m.z + (p.getZ(q) - m.z) * s); } } t.computeVertexNormals(); g.add(mesh(t, H)); for (let u = 1; u < 6; u++) { const m = c.getPointAt(0.25 + u * 0.12), n = mesh(new T.SphereGeometry(0.075 - u * 0.007, 14, 10), lack('#ffc2ca', 0.3), m.x, m.y - 0.17 + u * 0.018, m.z); g.add(n); } } return g; },
  () => { const H = mat('#6b3f1c', 0.6), g = new T.Group(), ko = rundbox(3.4, 1.4, 2, 0.1, H); ko.position.y = -0.6; g.add(ko); const de = new T.Group(), d = mesh(new T.CylinderGeometry(1, 1, 3.4, 48, 1, false, 0, Math.PI), H); d.rotation.z = Math.PI / 2; d.scale.x = 0.8; de.add(d); for (const x of [-1.5, 0, 1.5]) { const r = mesh(new T.CylinderGeometry(1.04, 1.04, 0.24, 48, 1, false, 0, Math.PI), gold(0.3)); r.rotation.z = Math.PI / 2; r.position.x = x; r.scale.x = 0.8; de.add(r); const b = rundbox(0.24, 1.46, 2.08, 0.04, gold(0.3)); b.position.set(x, -0.6, 0); g.add(b); } de.position.set(0, 0.12, -1); de.children.forEach((q) => { q.position.z += 1; }); de.rotation.x = -0.75; g.add(de); for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, r = Math.random(), m = mesh(new T.CylinderGeometry(0.24, 0.24, 0.05, 28), gold(0.18), Math.cos(a) * r * 1.4, 0.15 + (1 - r) * 0.42 + Math.random() * 0.08, Math.sin(a) * r * 0.75); m.rotation.set(Math.random() * 1.2 - 0.6, 0, Math.random() * 1.2 - 0.6); g.add(m); } [['#e01a40', -0.7, 0.62, 0.35], ['#1fb4ff', 0.6, 0.66, 0.2], ['#1fd08a', 0.05, 0.75, 0.45]].forEach(([f, x, y, z]) => { const q = diamant(f); q.scale.setScalar(0.2); q.position.set(x, y, z); q.rotation.set(0.4, x, 0.3); g.add(q); }); const s = rundbox(0.6, 0.7, 0.16, 0.08, gold(0.2)); s.position.set(0, -0.25, 1.06); g.add(s, mesh(new T.CylinderGeometry(0.1, 0.1, 0.1, 24), new T.MeshBasicMaterial({ color: '#140a02' }), 0, -0.22, 1.12)); g.children.at(-1).rotation.x = Math.PI / 2; return g; },
  () => { const H = lack('#2f7a66', 0.24), B = lack('#a7d8b8', 0.35), g = new T.Group(); const rohr = (pts, r0, r1, m) => { const c = new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), t = new T.TubeGeometry(c, 90, 1, 30), p = t.attributes.position; for (let u = 0; u <= 90; u++) { const o = c.getPointAt(u / 90), s = r0 + (r1 - r0) * (u / 90); for (let j = 0; j <= 30; j++) { const q = u * 31 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * s, o.y + (p.getY(q) - o.y) * s, o.z + (p.getZ(q) - o.z) * s); } } t.computeVertexNormals(); return mesh(t, m); }; const k = mesh(new T.SphereGeometry(1, 56, 40), H, -0.5, -0.7, 0); k.scale.set(1.5, 0.85, 0.85); g.add(k, rohr([[0.35, -0.6, 0], [1.15, 0.1, 0], [1.1, 1.2, 0], [1.35, 2.0, 0]], 0.62, 0.26, H), rohr([[-1.6, -0.8, 0], [-2.4, -0.6, 0], [-2.9, 0, 0.1], [-3.0, 0.5, 0.2]], 0.55, 0.04, H)); const ko = mesh(new T.SphereGeometry(1, 40, 28), H, 1.6, 2.12, 0); ko.scale.set(0.55, 0.34, 0.34); const sch = mesh(new T.SphereGeometry(1, 36, 24), B, 1.92, 2.02, 0); sch.scale.set(0.32, 0.22, 0.27); g.add(ko, sch); for (const s of [-1, 1]) { g.add(mesh(new T.SphereGeometry(0.13, 24, 16), lack('#fff', 0.1), 1.58, 2.35, s * 0.2), mesh(new T.SphereGeometry(0.07, 20, 14), lack('#060608', 0.05), 1.66, 2.37, s * 0.27)); const h = mesh(new T.CapsuleGeometry(0.05, 0.22, 6, 12), B, 1.32, 2.55, s * 0.14); h.rotation.z = 0.3; g.add(h); const f = platte([[0.3, 0], [0.1, -0.5, -0.9, -0.75], [-0.5, -0.2, -0.3, 0]], 0.08, H, { fase: 0.07 }); f.position.set(0.3, -1, s * 0.62); f.rotation.x = -s * 0.75; g.add(f); } for (let i = 0; i < 9; i++) { const z = mesh(new T.ConeGeometry(0.17 - Math.abs(i - 4) * 0.018, 0.36, 5), B, 0.55 - i * 0.32, 0.12 - Math.abs(i - 3.3) ** 2 * 0.045, 0); z.scale.z = 0.4; g.add(z); } return g; },
];

/** Kartentisch von oben mit Filz, Lederrand, Chipkasten und Schlitten. druck(c) bemalt den Filz, Mitte ist (0, 0), 100 Punkte sind eine Einheit. */
export function kartentisch(farbe, druck) {
  const g = new T.Group(), F = new T.Color(farbe), hex = (k) => '#' + F.clone().multiplyScalar(k).getHexString();
  const tuch = leinwand(2048, 1408, (c) => {
    c.fillStyle = hex(1); c.fillRect(0, 0, 2048, 1408); const v = c.createRadialGradient(1024, 640, 150, 1024, 700, 1150); v.addColorStop(0, 'rgba(255,255,255,.13)'); v.addColorStop(0.45, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.72)');
    for (let i = 0; i < 90000; i++) { const h = Math.random(); c.strokeStyle = h < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.055)'; const x = Math.random() * 2048, y = Math.random() * 1408, a = Math.random() * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.stroke(); }
    c.fillStyle = v; c.fillRect(0, 0, 2048, 1408); c.save(); c.translate(1024, 704); c.scale(1.7, 1.7); c.strokeStyle = c.fillStyle = 'rgba(240,205,130,.5)'; c.lineWidth = 2; c.textAlign = 'center'; c.textBaseline = 'middle'; druck?.(c); c.restore();
  });
  const p = mesh(new T.PlaneGeometry(12.05, 8.28), mat('#fff', 0.96, 0, { map: tuch, envMapIntensity: 0.35, sheen: 0.4, sheenColor: farbe })); p.rotation.x = -Math.PI / 2; g.add(p);
  // Rand: Leder außen, Holz und Goldkante innen, geschwungen wie beim echten Tisch
  const bogen = (dz) => new T.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => { const x = -7 + (i / 40) * 14; return new T.Vector3(x, 0.12, 3.42 + dz - (Math.abs(x) / 7) ** 2.6 * 2.7); }));
  g.add(mesh(new T.TubeGeometry(bogen(0.35), 200, 0.42, 28), mat('#1a1213', 0.42, 0, { clearcoat: 0.5, clearcoatRoughness: 0.35 })), mesh(new T.TubeGeometry(bogen(-0.1), 200, 0.12, 18), lack('#5a2a12', 0.25)), mesh(new T.TubeGeometry(bogen(-0.24), 200, 0.028, 10), gold(0.2)));
  const f = ['#c8102e', '#15151a', '#1d4ed8', '#0f8a4a', '#7a3df0', '#d99a1e'], stapel = (x, z, n, k, s = 0.3) => { for (let i = 0; i < n; i++) { const c = chip(f[k], i === n - 1 ? ['100', '500', '50', '25', '1K', '5K'][k] : ''); c.scale.setScalar(s); c.position.set(x + Math.sin(i * 7 + k) * 0.018, 0.04 + i * 0.25 * s, z + Math.cos(i * 5 + k) * 0.018); c.rotation.y = i * 1.3 + k; g.add(c); } };
  // Chipkasten oben links, Schlitten oben rechts
  const ka = new T.Group(), bo = rundbox(2.9, 1.25, 0.2, 0.1, lack('#17120f', 0.35)); bo.rotation.x = -Math.PI / 2; bo.position.y = 0.08; ka.add(bo); for (let k = 0; k < 6; k++) { const m = 6 + ((k * 5) % 4); for (let i = 0; i < m; i++) { const c = chip(f[k]); c.scale.setScalar(0.24); c.rotation.set(Math.PI / 2, 0, i * 0.7); c.position.set(-1.14 + k * 0.456, 0.24, -0.48 + i * 0.068); ka.add(c); } } ka.position.set(-3.9, 0, -2.55); ka.rotation.y = 0.16; g.add(ka);
  const sch = new T.Group(), hu = platte([[-0.9, 0], [0.9, 0], [0.9, 0.25], [-0.45, 1.0], [-0.9, 1.0]], 1.05, lack('#1c1d23', 0.2), { fase: 0.05 }); sch.add(hu); for (let i = 0; i < 9; i++) { const k = rundbox(0.66, 0.02, 0.9, 0.006, lack(i % 2 ? '#f3f3f6' : '#dcdce2', 0.4), 1); k.position.set(0.55 + i * 0.012, 0.3 + i * 0.022, 0); k.rotation.z = -0.52; sch.add(k); } const ru = karte3d(null, 0.95); ru.rotation.set(-Math.PI / 2, 0, Math.PI / 2 - 0.2); ru.position.set(1.35, 0.05, 0.05); sch.add(ru); sch.position.set(3.75, 0.02, -2.5); sch.rotation.y = 0.5 + Math.PI; g.add(sch);
  stapel(-4.35, 0.75, 7, 0); stapel(-3.65, 1.05, 4, 1); stapel(-4.2, 1.45, 3, 4); stapel(4.3, 0.8, 5, 2); stapel(3.65, 1.2, 8, 3); stapel(4.25, 1.5, 2, 5);
  return g;
}

/** Craps-Tisch: Filz mit Linien, Rückwand mit Gummipyramiden und Holzreling mit Chips. */
export function crapstisch() {
  const g = new T.Group();
  const tuch = leinwand(2048, 1024, (c) => {
    c.fillStyle = '#0a4f86'; c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 60000; i++) { c.strokeStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.055)'; const x = Math.random() * 2048, y = Math.random() * 1024, a = Math.random() * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.stroke(); }
    c.strokeStyle = c.fillStyle = 'rgba(255,236,190,.62)'; c.lineWidth = 5; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.beginPath(); c.roundRect(300, 150, 1448, 620, 90); c.stroke(); c.beginPath(); c.roundRect(330, 180, 1388, 560, 70); c.lineWidth = 2; c.stroke();
    c.font = '700 46px Geist'; ['4', '5', '6', '8', '9', '10'].forEach((n, i) => { const x = 520 + i * 202; c.strokeRect(x - 92, 215, 184, 130); c.font = '700 80px Geist'; c.fillText(n, x, 284); });
    c.lineWidth = 3; c.strokeRect(428, 372, 1194, 96); c.font = '700 54px Geist'; c.fillText('COME', 1024, 424); c.strokeRect(428, 484, 1194, 104); [2, 3, 4, 9, 10, 11, 12].forEach((n, i) => { const x = 520 + i * 168; c.font = '700 58px Geist'; c.fillText(n, x, 538); if (n === 2 || n === 12) { c.beginPath(); c.arc(x, 536, 44, 0, TAU); c.stroke(); } });
    c.font = '700 66px Geist'; c.letterSpacing = '14px'; c.fillText('PASS LINE', 1024, 662); c.letterSpacing = '0px';
    const v = c.createRadialGradient(1024, 480, 200, 1024, 520, 1050); v.addColorStop(0, 'rgba(255,255,255,.1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); c.fillStyle = v; c.fillRect(0, 0, 2048, 1024);
  });
  const p = mesh(new T.PlaneGeometry(20, 10), mat('#fff', 0.96, 0, { map: tuch, envMapIntensity: 0.35 })); p.rotation.x = -Math.PI / 2; p.position.z = 1.9; g.add(p);
  const wand = mesh(new T.BoxGeometry(20, 1.7, 0.3), mat('#0b0f16', 0.7)); wand.position.set(0, 0.85, -3.25); g.add(wand);
  const n = 58 * 5, py = new T.InstancedMesh(new T.ConeGeometry(0.235, 0.24, 4), mat('#0f3a63', 0.55), n), m = new T.Matrix4(), q = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 4)), eins = new T.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) py.setMatrixAt(i, m.compose(new T.Vector3(-9.5 + (i % 58) * 0.3333, 0.17 + Math.floor(i / 58) * 0.3333, -2.98), q, eins));
  py.castShadow = py.receiveShadow = true; g.add(py);
  const reling = rundbox(20.4, 0.34, 1.15, 0.15, lack('#5a2a12', 0.22)); reling.position.set(0, 1.86, -3.45); g.add(reling);
  const leiste = mesh(new T.CylinderGeometry(0.035, 0.035, 20, 10), gold(0.2)); leiste.rotation.z = Math.PI / 2; leiste.position.set(0, 1.76, -2.86); g.add(leiste);
  const f = ['#c8102e', '#15151a', '#1d4ed8', '#0f8a4a', '#d99a1e'];
  for (let i = 0; i < 9; i++) for (let k = 0, h = 2 + ((i * 7) % 5); k < h; k++) { const c = chip(f[(i * 3 + (k > 2)) % 5]); c.scale.setScalar(0.27); c.position.set(-4.6 + i * 1.12 + Math.sin(i * 5) * 0.2, 2.07 + k * 0.0675, -3.4 + Math.sin(i * 3 + k) * 0.03); c.rotation.y = i + k; g.add(c); }
  return g;
}
/** Der Marker, der auf dem Punkt liegt. */
export function puck() {
  const t = leinwand(256, 256, (c) => { c.fillStyle = '#f6f3ea'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#111'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 104, 0, TAU); c.stroke(); c.fillStyle = '#111'; c.font = '700 104px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ON', 128, 136); });
  const w = lack('#f6f3ea', 0.25), g = new T.Group(), z = mesh(new T.CylinderGeometry(1, 1, 0.3, 64), [w, lack('#fff', 0.25, { map: t }), w]); g.add(z, mesh(new T.TorusGeometry(1, 0.06, 12, 64).rotateX(Math.PI / 2), gold(0.2))); return g;
}

/** Bergwerksstollen: Fels, Holzstützen, Laternen und Kristalle. Hintergrund für Mines. */
export function stollen() {
  const g = new T.Group(), h2 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const rausch = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), l = (a, b, t) => a + (b - a) * t, e = (k) => l(l(h2(X, Y, Z + k), h2(X + 1, Y, Z + k), u), l(h2(X, Y + 1, Z + k), h2(X + 1, Y + 1, Z + k), u), v); return l(e(0), e(1), w); };
  const fbm = (x, y, z) => { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * rausch(x, y, z); x *= 2.07; y *= 2.07; z *= 2.07; a *= 0.5; } return s; };
  // Röhre in die Tiefe, nach innen verbeult
  const p = new T.CylinderGeometry(6.6, 5.2, 26, 150, 150, true).rotateX(Math.PI / 2).toNonIndexed(), a = p.attributes.position, farb = [], F = new T.Color();
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, y), n = fbm(x * 0.5 + 9, y * 0.5 + 5, z * 0.5 + 40), k = Math.abs(rausch(x * 1.6 + 3, y * 1.6 + 8, z * 1.6 + 50) - 0.5) * 2, r2 = r + (n - 0.5) * 3.6 + k * 0.35, u = Math.max(-3.3 + n * 0.5, (y / r) * r2 * 0.78); a.setXYZ(i, (x / r) * r2 * 1.35, u, z - 12); F.set(n > 0.6 ? '#6a4a38' : '#3d3038').lerp(new T.Color('#1d1a24'), k * 0.6); farb.push(F.r, F.g, F.b); }
  p.setAttribute('color', new T.Float32BufferAttribute(farb, 3)); p.computeVertexNormals();
  g.add(mesh(p, mat('#fff', 0.95, 0, { vertexColors: true, side: T.DoubleSide, flatShading: true })));
  const holz = lack('#7a4a24', 0.6, { clearcoat: 0.15 }), eisen = stahl(0.5);
  for (const [z, s] of [[-2, 1], [-7.5, 0.94], [-13, 0.88], [-18.5, 0.82]]) {
    for (const x of [-1, 1]) { const b = rundbox(0.72, 7.4, 0.72, 0.08, holz, 2); b.position.set(x * 5.9 * s, 0.2, z); b.rotation.z = x * 0.07; g.add(b); const e = rundbox(0.84, 0.2, 0.84, 0.05, eisen, 2); e.position.set(x * 5.8 * s, 2.6, z); g.add(e); const st = rundbox(0.4, 2.4, 0.4, 0.05, holz, 2); st.position.set(x * 4.95 * s, 3.05, z); st.rotation.z = x * -0.78; g.add(st); }
    const q = rundbox(13 * s, 0.8, 0.85, 0.08, holz, 2); q.position.set(0, 4.05, z); q.rotation.z = 0.012; g.add(q);
  }
  for (const x of [-0.9, 0.9]) { const s = rundbox(0.13, 0.16, 26, 0.03, stahl(0.35), 1); s.position.set(x, -2.72, -12); g.add(s); } for (let i = 0; i < 20; i++) { const s = rundbox(2.7, 0.14, 0.42, 0.04, holz, 1); s.position.set(0, -2.86, 0.5 - i * 1.15); g.add(s); }
  for (const [x, y, z, i] of [[-4.7, 2.5, -1.7, 90], [4.6, 2.5, -2.2, 90], [0, 2.7, -7.5, 60], [0, 2.4, -13, 70]]) { const l = new T.PointLight('#ffb878', i * 0.6, 16, 1.8); l.position.set(x, y - 0.3, z + 0.4); const t = new T.Group(); t.add(mesh(new T.SphereGeometry(0.2, 20, 14), new T.MeshBasicMaterial({ color: '#ffe2a0' })), mesh(new T.TorusGeometry(0.27, 0.035, 8, 24).rotateX(Math.PI / 2), eisen), mesh(new T.ConeGeometry(0.34, 0.24, 20).translate(0, 0.38, 0), eisen), mesh(new T.CylinderGeometry(0.26, 0.26, 0.09, 20).translate(0, -0.27, 0), eisen), mesh(new T.CylinderGeometry(0.012, 0.012, 1.2, 6).translate(0, 1.0, 0), eisen)); t.children.forEach((k) => { k.castShadow = false; }); t.position.set(x, y - 0.3, z); g.add(l, t); }
  for (const [x, z, f, s] of [[-5, 0.6, '#1fe0a0', 1], [5.1, 0.4, '#9a5bff', 1.05], [-4.6, -5, '#2fb4ff', 0.9], [4.4, -6, '#1fe0a0', 0.9], [3.4, -11, '#ff4fb0', 0.9]]) { for (let i = 0; i < 8; i++) { const h = (0.7 + h2(i, x, 1) * 1.5) * s, k = mesh(new T.CylinderGeometry(0.0, 0.24 * s, h, 6).translate(0, h / 2, 0), mat(f, 0.08, 0.1, { flatShading: true, emissive: f, emissiveIntensity: 0.5, clearcoat: 1 })); k.position.set(x + Math.cos(i * 2.4) * 0.5, -3.1, z + Math.sin(i * 2.4) * 0.5); k.rotation.set(Math.sin(i * 2.4) * 0.5, 0, -Math.cos(i * 2.4) * 0.55); g.add(k); } const l = new T.PointLight(f, 16, 7, 1.8); l.position.set(x * 0.9, -1.7, z + 0.6); g.add(l); }
  return g;
}
/** Felsbrocken als Deckel eines Mines-Feldes. */
export function brocken(saat = 1) {
  const g = new T.SphereGeometry(1, 44, 30).toNonIndexed(), a = g.attributes.position; const n = (x, y, z) => Math.sin(x * 2.3 + saat) * Math.cos(y * 2.9 + saat * 2) + Math.sin(z * 3.1 + x * 1.7 + saat);
  for (let i = 0; i < a.count; i++) { let [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; const e = 5, m = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e), riss = Math.max(0, 1 - Math.abs(Math.sin(x * 4.1 + saat * 3 + y * 1.3) + Math.cos(y * 4.7 - saat + x * 1.9)) * 4), k = m * (1 + n(x, y, z) * 0.05); a.setXYZ(i, x * k, y * k, z * k * 0.5 - riss * 0.1 + Math.sin(x * 9 + saat) * Math.sin(y * 8) * 0.045); }
  g.computeVertexNormals(); return mesh(g, mat('#5d4a42', 0.8, 0, { flatShading: true }));
}

/** Backsteinmuster zum Kacheln. */
export function ziegel() {
  const t = leinwand(1024, 1024, (c) => { c.fillStyle = '#1b0e0a'; c.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { const h = Math.random(); c.fillStyle = `hsl(${8 + h * 10} ${38 + h * 14}% ${15 + Math.random() * 9}%)`; c.beginPath(); c.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 7); c.fill(); for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,200,170'},.07)`; c.fillRect(x * 128 + (y % 2) * 64 + 8 + Math.random() * 100, y * 64 + 8 + Math.random() * 44, 4 + Math.random() * 12, 3); } } });
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
/** Umgedrehter Metallbecher für das Hütchenspiel. Steht mit der Öffnung auf y = 0. */
export function becher() {
  const m = mat('#c9772e', 0.2, 1, { side: T.DoubleSide, clearcoat: 0.6 }), g = gruppe(lathe([[0.78, 0], [0.8, 0.05], [0.74, 0.1], [0.72, 0.4], [0.6, 1.35], [0.55, 1.6], [0.47, 1.7], [0, 1.72]], m, 80));
  for (const [y, r] of [[0.05, 0.79], [0.42, 0.725], [0.52, 0.712], [1.36, 0.605]]) g.add(mesh(new T.TorusGeometry(r, 0.026, 12, 80).rotateX(Math.PI / 2), gold(0.15), 0, y, 0));
  g.add(mesh(new T.CylinderGeometry(0.2, 0.24, 0.06, 40), gold(0.15), 0, 1.74, 0)); return g;
}
/** Seitengasse bei Nacht: Mauer, Neonpfeil, Steckbrief und ein Klapptisch mit Teppich. */
export function gasse() {
  const g = new T.Group(), z = ziegel(); z.repeat.set(4, 1.8);
  g.add(mesh(new T.PlaneGeometry(30, 13), mat('#fff', 0.92, 0, { map: z, bumpMap: z, bumpScale: 4, envMapIntensity: 0.35 }), 0, 3.4, -3.4));
  const tuch = leinwand(1024, 640, (c) => {
    c.fillStyle = '#5a0f1c'; c.fillRect(0, 0, 1024, 640); for (let i = 0; i < 22000; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,190,160,.07)'; c.fillRect(Math.random() * 1024, Math.random() * 640, 5, 2); }
    c.strokeStyle = '#d9a441'; c.lineWidth = 9; c.strokeRect(34, 34, 956, 572); c.lineWidth = 3; c.strokeRect(54, 54, 916, 532); c.fillStyle = '#d9a441'; for (let x = 90; x < 960; x += 47) for (const y of [84, 556]) { c.save(); c.translate(x, y); c.rotate(0.785); c.fillRect(-9, -9, 18, 18); c.restore(); }
    c.save(); c.translate(512, 320); c.strokeStyle = 'rgba(217,164,65,.6)'; c.lineWidth = 5; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.ellipse(0, 92, 32, 92, 0, 0, TAU); c.stroke(); } c.restore();
  });
  const holz = lack('#4a2a16', 0.5), t = rundbox(9.6, 5.2, 0.3, 0.12, holz, 3); t.rotation.x = -Math.PI / 2; t.position.set(0, -0.17, 0.2); g.add(t);
  const d = mesh(new T.PlaneGeometry(9, 4.6), mat('#fff', 0.95, 0, { map: tuch, envMapIntensity: 0.3 }), 0, -0.012, 0.2); d.rotation.x = -Math.PI / 2; g.add(d);
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const f = mesh(new T.CylinderGeometry(0.018, 0.03, 0.42, 6), mat('#d9a441', 0.8), s * 4.72, -0.02, -1.95 + i * 0.187); f.rotation.z = s * 1.5; g.add(f); }
  const plakat = leinwand(512, 700, (c) => { c.fillStyle = '#dcc79a'; c.fillRect(0, 0, 512, 700); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(90,50,10,${Math.random() * 0.08})`; c.beginPath(); c.arc(Math.random() * 512, Math.random() * 700, Math.random() * 26, 0, TAU); c.fill(); } c.fillStyle = '#2a1608'; c.textAlign = 'center'; c.font = '700 84px Geist'; c.fillText('GESUCHT', 256, 110); c.fillRect(90, 150, 332, 320); c.fillStyle = '#dcc79a'; c.beginPath(); c.arc(256, 290, 74, 0, TAU); c.fill(); c.beginPath(); c.ellipse(256, 470, 130, 110, 0, Math.PI, 0); c.fill(); c.fillStyle = '#2a1608'; c.fillRect(150, 214, 212, 16); c.fillRect(196, 160, 120, 60); c.fillRect(196, 276, 120, 14); c.font = '600 38px Geist'; c.fillText('Der Mann mit', 256, 540); c.fillText('den drei Bechern', 256, 584); c.font = '700 46px Geist'; c.fillText('Belohnung: 3×', 256, 654); });
  const pl = mesh(new T.PlaneGeometry(1.6, 2.19), mat('#fff', 0.9, 0, { map: plakat, envMapIntensity: 0.4 }), 3.5, 3.5, -3.36); pl.rotation.z = -0.05; g.add(pl);
  const neon = (f, pts) => { const k = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, -3.1)), false, 'catmullrom', 0.1), 60, 0.055, 10), new T.MeshBasicMaterial({ color: f })); g.add(k); };
  neon('#ff4a78', [[-5, 4.6], [-3.4, 4.6], [-2.9, 4.1], [-2.9, 3.1]]); neon('#ff4a78', [[-3.3, 3.55], [-2.9, 3.05], [-2.5, 3.55]]); neon('#ffd24a', [[-5, 4.25], [-3.6, 4.25], [-3.3, 3.95]]);
  return g;
}
/** Bowling-Pin, Ursprung in der Mitte. */
export function kegel() {
  const w = lack('#f7f5ee', 0.18), h = [[0, 0], [0.09, 0], [0.105, 0.03], [0.15, 0.16], [0.185, 0.33], [0.175, 0.46], [0.13, 0.6], [0.092, 0.69], [0.088, 0.74], [0.105, 0.82], [0.1, 0.89], [0.066, 0.945], [0, 0.96]], g = new T.Group();
  const p = new T.SplineCurve(h.map(([x, y]) => new T.Vector2(x, y - 0.48))).getPoints(60).map((v) => [Math.max(0, v.x), v.y]); g.add(lathe(p, w, 40));
  for (const y of [0.2, 0.245]) g.add(mesh(new T.CylinderGeometry(0.0985 + (0.245 - y) * 0.12, 0.103 + (0.245 - y) * 0.14, 0.022, 40, 1, true), lack('#d3122b', 0.2), 0, y, 0)); return g;
}
export function bowlingkugel(farbe = '#7a1fe0', r = 0.29) {
  const F = new T.Color(farbe), t = leinwand(1024, 512, (c) => { c.fillStyle = farbe; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 260; i++) { const k = F.clone().offsetHSL((Math.random() - 0.5) * 0.14, 0, (Math.random() - 0.5) * 0.4); c.strokeStyle = `#${k.getHexString()}`; c.globalAlpha = 0.35; c.lineWidth = 3 + Math.random() * 26; let x = Math.random() * 1024, y = Math.random() * 512; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (Math.random() - 0.5) * 240; y += (Math.random() - 0.5) * 110; c.quadraticCurveTo(x + 40, y - 30, x, y); } c.stroke(); } });
  const g = gruppe(mesh(new T.SphereGeometry(r, 56, 40), lack('#fff', 0.06, { map: t, envMapIntensity: 1.4 }))); for (const [a, b] of [[-0.2, 0.34], [0.2, 0.34], [0, -0.02]]) { const l = mesh(new T.CylinderGeometry(r * 0.13, r * 0.13, 0.02, 20), mat('#050507', 0.9)), v = new T.Vector3(a, 1, b).normalize(); l.position.copy(v).multiplyScalar(r * 0.985); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); g.add(l); } return g;
}
/** Bowlingbahn bei Schwarzlicht: Parkett, Rinnen, Leuchtstreifen und Pinhaus. */
export function bowlingbahn() {
  const g = new T.Group(), par = leinwand(1024, 2048, (c) => { for (let i = 0; i < 26; i++) { const x = (i * 1024) / 26; for (let y = -Math.random() * 400; y < 2048; y += 380 + Math.random() * 200) { c.fillStyle = `hsl(${27 + Math.random() * 7} ${52 + Math.random() * 12}% ${43 + Math.random() * 12}%)`; c.fillRect(x, y, 40, 620); for (let k = 0; k < 16; k++) { c.fillStyle = 'rgba(70,30,5,.09)'; c.fillRect(x + Math.random() * 38, y, 1 + Math.random() * 2, 600); } } c.fillStyle = 'rgba(40,15,0,.5)'; c.fillRect(x, 0, 1.5, 2048); } c.fillStyle = 'rgba(30,12,4,.8)'; for (let i = -3; i <= 3; i++) { const x = 512 + i * 118, y = 1130 + Math.abs(i) * 42; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 17, y + 66); c.lineTo(x - 17, y + 66); c.fill(); } });
  const bahn = (x, kraft) => { const p = mesh(new T.PlaneGeometry(2.62, 21), mat('#fff', 0.16, 0, { map: par, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: kraft })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0, -4.6); g.add(p); for (const s of [-1, 1]) { const r = mesh(new T.CylinderGeometry(0.24, 0.24, 21, 24, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), mat('#1a1a22', 0.35, 0.3, { side: T.DoubleSide }), x + s * 1.55, 0.02, -4.6); g.add(r); } };
  bahn(0, 1); bahn(-4.1, 0.6); bahn(4.1, 0.6);
  const leucht = (f, w, h, d, x, y, z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: f })); k.position.set(x, y, z); g.add(k); };
  for (const s of [-1, 1]) { const st = rundbox(0.42, 0.22, 21, 0.08, lack('#101018', 0.25), 3); st.position.set(s * 2.05, 0.05, -4.6); g.add(st); leucht(s < 0 ? '#ff2f9a' : '#2fb4ff', 0.05, 0.04, 21, s * 2.05, 0.18, -4.6); const l = new T.PointLight(s < 0 ? '#ff2f9a' : '#2fb4ff', 22, 11, 1.7); l.position.set(s * 2.3, 0.7, -8); g.add(l); const l2 = new T.PointLight(s < 0 ? '#ff2f9a' : '#2fb4ff', 12, 9, 1.7); l2.position.set(s * 2.3, 0.7, -1); g.add(l2); }
  // Pinhaus mit beleuchtetem Schild
  const wand = mesh(new T.PlaneGeometry(16, 6), mat('#07070c', 0.9), 0, 2, -15.3); g.add(wand); for (const x of [-6.15, -2.05, 2.05, 6.15]) { const w = rundbox(0.42, 2.6, 4, 0.05, lack('#0c0c14', 0.3), 2); w.position.set(x, 1.1, -13); g.add(w); }
  const schild = leinwand(2048, 420, (c) => { const v = c.createLinearGradient(0, 0, 2048, 0); v.addColorStop(0, '#30063a'); v.addColorStop(0.5, '#12083a'); v.addColorStop(1, '#04203f'); c.fillStyle = v; c.fillRect(0, 0, 2048, 420); for (let i = 0; i < 90; i++) { c.fillStyle = `hsla(${280 + Math.random() * 80} 95% 65% / ${Math.random() * 0.5})`; c.beginPath(); c.arc(Math.random() * 2048, Math.random() * 420, Math.random() * 5 + 1, 0, TAU); c.fill(); } c.font = '700 210px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff2f9a'; c.shadowBlur = 60; c.fillStyle = '#ffd6ef'; c.fillText('ZERO BOWL', 1024, 220); c.fillText('ZERO BOWL', 1024, 220); });
  const sch = new T.Mesh(new T.PlaneGeometry(12.6, 2.1), new T.MeshBasicMaterial({ map: schild })); sch.position.set(0, 3.2, -10.3); g.add(sch); leucht('#ff2f9a', 12.6, 0.05, 0.05, 0, 2.14, -10.28); leucht('#2fb4ff', 12.6, 0.05, 0.05, 0, 4.26, -10.28);
  const spot = new T.PointLight('#fff4e0', 34, 9, 1.6); spot.position.set(0, 2.1, -9.6); g.add(spot);
  for (const x of [-4.1, 4.1]) for (const [a, b] of [[0, 0], [-0.38, -0.66], [0.38, -0.66], [-0.76, -1.32], [0, -1.32], [0.76, -1.32], [-1.14, -1.97], [-0.38, -1.97], [0.38, -1.97], [1.14, -1.97]]) { const k = kegel(); k.position.set(x + a, 0.48, -11 + b); g.add(k); }
  return g;
}

/** Bauchiger Topf, randvoll mit Goldmünzen. */
export function topf() {
  const m = mat('#23232c', 0.28, 0.75, { clearcoat: 1, side: T.DoubleSide }), g = gruppe(lathe([[0, -1.15], [0.8, -1.12], [1.35, -0.75], [1.6, -0.1], [1.45, 0.5], [1.2, 0.78], [1.3, 0.95], [1.42, 1.0], [1.38, 1.08], [1.14, 0.98], [1.04, 0.8]], m, 96));
  g.add(mesh(new T.TorusGeometry(1.4, 0.07, 16, 100).rotateX(Math.PI / 2), gold(0.16), 0, 1.04, 0), mesh(new T.TorusGeometry(1.52, 0.05, 14, 100).rotateX(Math.PI / 2), gold(0.16), 0, 0.3, 0));
  for (const s of [-1, 1]) { const h = mesh(new T.TorusGeometry(0.36, 0.08, 14, 40), gold(0.18), s * 1.62, 0.45, 0); g.add(h); const f = mesh(new T.CylinderGeometry(0.14, 0.09, 0.45, 20), m, s * 0.75, -1.25, 0.55); g.add(f); }
  const mz = new T.CylinderGeometry(0.33, 0.33, 0.07, 40), gm = gold(0.2), zufall = (i, k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 9999; return s - Math.floor(s); };
  for (let i = 0; i < 95; i++) { const r = Math.sqrt(zufall(i, 1)) * 1.12, w = zufall(i, 2) * TAU, k = mesh(mz, gm, Math.cos(w) * r, 0.9 + (1.15 - r) * 0.75 * zufall(i, 3) + 0.1, Math.sin(w) * r); k.rotation.set((zufall(i, 4) - 0.5) * 1.5, 0, (zufall(i, 5) - 0.5) * 1.5); g.add(k); }
  for (const [x, y, z, a, b] of [[-1.9, -1.22, 0.9, 0.1, 0], [1.8, -1.24, 1.1, 0, 0.12], [1.35, -1.2, 1.4, 0.3, 0.1], [-1.5, -1.24, 1.35, 0, -0.15]]) { const k = mesh(mz, gm, x, y, z); k.rotation.set(a, 0, b); g.add(k); }
  const z = leinwand(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.strokeStyle = '#ffcf5a'; c.lineWidth = 30; c.beginPath(); c.ellipse(128, 128, 62, 86, 0, 0, TAU); c.stroke(); }), s = new T.Mesh(new T.CylinderGeometry(1.6, 1.52, 0.9, 40, 1, true, -0.29, 0.58), mat('#fff', 0.25, 0.4, { map: z, transparent: true })); s.position.y = -0.22; g.add(s);
  return g;
}

/* ---------- Greifautomat ---------- */
const kugel_ = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const k = mesh(r < 0.12 ? new T.SphereGeometry(r, 16, 11) : new T.SphereGeometry(r, 26, 18), m, x, y, z); k.scale.set(sx, sy, sz); return k; };
let fell;
const pluesch = (farbe) => {
  fell ||= leinwand(256, 256, (c) => { c.fillStyle = '#777'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { const h = 60 + Math.random() * 160; c.strokeStyle = `rgb(${h} ${h} ${h})`; const x = Math.random() * 256, y = Math.random() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.random() * 5 - 2.5, y + 5); c.stroke(); } });
  return mat(farbe, 0.95, 0, { bumpMap: fell, bumpScale: 5, sheen: 1, sheenRoughness: 0.45, sheenColor: new T.Color(farbe).offsetHSL(0, 0, 0.25), envMapIntensity: 0.6 });
};
const knopfauge = (x, y, z, r = 0.05) => [kugel_(r, lack('#08080a', 0.05), x, y, z), kugel_(r * 0.34, new T.MeshBasicMaterial({ color: '#fff' }), x + r * 0.25, y + r * 0.45, z + r * 0.8)];
/** Alle Preise sind rund einen Meter hoch, Ursprung in der Mitte. */
export function ente() {
  const g = lack('#ffcf1c', 0.22), o = lack('#ff7a14', 0.25), e = gruppe(kugel_(0.42, g, 0, -0.16, 0, 1, 0.78, 1.16), kugel_(0.29, g, 0, 0.3, 0.16), kugel_(0.15, o, 0, 0.25, 0.44, 1.05, 0.34, 0.95), kugel_(0.12, o, 0, 0.2, 0.42, 1, 0.26, 0.8));
  for (const s of [-1, 1]) { const w = kugel_(0.24, g, s * 0.39, -0.12, -0.05, 0.3, 0.66, 1.1); w.rotation.set(-0.35, 0, s * 0.18); e.add(w, ...knopfauge(s * 0.13, 0.38, 0.39)); }
  const s = mesh(new T.ConeGeometry(0.17, 0.4, 20), g, 0, 0.02, -0.47); s.rotation.x = -0.85; s.scale.x = 1.4; e.add(s); return e;
}
export function teddy(farbe = '#a0622d') {
  const f = pluesch(farbe), h = pluesch('#e8c79a'), rot = lack('#e0183a', 0.3), g = gruppe(kugel_(0.34, f, 0, -0.2, 0, 1, 1.06, 0.88), kugel_(0.24, h, 0, -0.2, 0.13, 1, 1.1, 0.8), kugel_(0.3, f, 0, 0.29, 0.02, 1.06, 0.95, 0.95), kugel_(0.135, h, 0, 0.21, 0.26, 1.15, 0.85, 0.85), kugel_(0.05, lack('#1a0d08', 0.1), 0, 0.26, 0.375, 1.3, 0.85, 0.7));
  for (const s of [-1, 1]) {
    g.add(kugel_(0.115, f, s * 0.24, 0.53, 0, 1, 1, 0.6), kugel_(0.07, h, s * 0.24, 0.53, 0.05, 1, 1, 0.5), ...knopfauge(s * 0.115, 0.35, 0.275, 0.042));
    const a = kugel_(0.13, f, s * 0.35, -0.08, 0.12, 0.9, 1.7, 0.9); a.rotation.set(-0.7, 0, s * 0.6); const b = kugel_(0.15, f, s * 0.21, -0.45, 0.22, 0.95, 0.9, 1.5); g.add(a, b, kugel_(0.1, h, s * 0.21, -0.45, 0.43, 0.9, 0.95, 0.35));
    const sch = mesh(new T.ConeGeometry(0.09, 0.2, 18), rot, s * 0.11, 0.03, 0.31); sch.rotation.z = s * Math.PI / 2; sch.scale.z = 0.5; g.add(sch);
  }
  g.add(kugel_(0.045, rot, 0, 0.03, 0.33)); return g;
}
export function robo() {
  const w = lack('#e9edf4', 0.18), d = mat('#23262e', 0.35, 0.7), cy = new T.MeshStandardMaterial({ color: '#19e0ff', emissive: '#19e0ff', emissiveIntensity: 1.6 }), g = new T.Group();
  const box = (a, b, c, r, m, x, y, z) => { const k = rundbox(a, b, c, r, m, 3); k.position.set(x, y, z); g.add(k); return k; };
  box(0.6, 0.5, 0.42, 0.1, w, 0, -0.17, 0); box(0.66, 0.44, 0.46, 0.13, w, 0, 0.36, 0); box(0.54, 0.29, 0.06, 0.05, lack('#07080c', 0.05), 0, 0.36, 0.225); box(0.3, 0.2, 0.04, 0.03, d, 0, -0.15, 0.21);
  for (const s of [-1, 1]) { const a = mesh(new T.TorusGeometry(0.062, 0.02, 10, 28), cy, s * 0.13, 0.37, 0.262); g.add(a, mesh(new T.CylinderGeometry(0.09, 0.09, 0.07, 24).rotateZ(Math.PI / 2), cy, s * 0.355, 0.36, 0)); const arm = mesh(new T.CapsuleGeometry(0.065, 0.26, 6, 16), d, s * 0.4, -0.17, 0.05); arm.rotation.z = s * 0.25; g.add(arm, kugel_(0.09, w, s * 0.44, -0.36, 0.06)); box(0.2, 0.14, 0.32, 0.05, d, s * 0.16, -0.48, 0.04); }
  g.add(mesh(new T.CylinderGeometry(0.016, 0.016, 0.16, 10), d, 0, 0.64, 0), kugel_(0.05, new T.MeshStandardMaterial({ color: '#ff3b6a', emissive: '#ff3b6a', emissiveIntensity: 1.5 }), 0, 0.74, 0), kugel_(0.045, cy, 0, -0.15, 0.235));
  return g;
}
export function krone() {
  const g = new T.Group(), m = mat('#ffc23a', 0.16, 1, { side: T.DoubleSide }), n = 7, R = 0.46;
  const s = new T.CylinderGeometry(R * 1.16, R, 0.62, 140, 12, true), p = s.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = Math.atan2(p.getZ(i), p.getX(i)), k = (y + 0.31) / 0.62, z = 0.4 + 0.6 * Math.abs(((w / TAU) * n + n) % 1 * 2 - 1) ** 1.25; p.setY(i, -0.31 + k * 0.62 * z); }
  s.computeVertexNormals(); g.add(mesh(s, m)); const rot = glas('#e00f35'), blau = glas('#1f6bff'), gr = glas('#0fbf62');
  g.add(mesh(new T.TorusGeometry(R, 0.05, 14, 80).rotateX(Math.PI / 2), m, 0, -0.29, 0), mesh(new T.TorusGeometry(R * 1.02, 0.026, 12, 80).rotateX(Math.PI / 2), m, 0, -0.1, 0));
  for (let i = 0; i < n; i++) { const w = (i / n) * TAU, x = Math.cos(w), z = Math.sin(w), w2 = w + TAU / n / 2; g.add(kugel_(0.062, m, x * R * 1.16, 0.34, z * R * 1.16), kugel_(0.062, [rot, blau, gr][i % 3], x * R * 1.03, -0.195, z * R * 1.03, 1, 1.2, 1), kugel_(0.03, lack('#fff', 0.1), Math.cos(w2) * R * 1.04, -0.195, Math.sin(w2) * R * 1.04)); }
  const samt = kugel_(0.42, pluesch('#8c0f2c'), 0, -0.16, 0, 1, 0.75, 1); g.add(samt); return g;
}
/** Die Kralle; offen(0…1) spreizt die drei Finger. Ursprung am Drehpunkt. */
export function kralle() {
  const g = new T.Group(), c = chrom(0.12), finger = [];
  g.add(mesh(new T.CylinderGeometry(0.2, 0.26, 0.24, 40), c, 0, 0.1, 0), mesh(new T.CylinderGeometry(0.265, 0.265, 0.06, 40), lack('#ff2f7a', 0.2), 0, -0.02, 0), mesh(new T.CylinderGeometry(0.1, 0.15, 0.26, 30), mat('#22242c', 0.3, 0.8), 0, 0.33, 0), kugel_(0.13, c, 0, -0.08, 0));
  for (let i = 0; i < 3; i++) {
    const h = new T.Group(), f = new T.Group(); h.rotation.y = (i / 3) * TAU + 0.52; f.position.set(0.19, -0.02, 0);
    f.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0.3, -0.12, 0], [0.42, -0.45, 0], [0.32, -0.78, 0], [0.12, -0.95, 0]].map((p) => new T.Vector3(...p))), 30, 0.04, 12), c), kugel_(0.062, c, 0, 0, 0), kugel_(0.055, lack('#ff2f7a', 0.3), 0.12, -0.95, 0)); h.add(f); g.add(h); finger.push(f);
  }
  g.offen = (k) => finger.forEach((f) => { f.rotation.z = -0.12 + k * 0.62; }); g.offen(1); return g;
}
/** Kabine mit Leuchtschild, Spiegelwand und Auswurfschacht vorn links. */
export function kabine() {
  const g = new T.Group(), neon = (f) => new T.MeshBasicMaterial({ color: f }), dunkel = lack('#15101e', 0.22);
  const wand = leinwand(1024, 1024, (c) => { const v = c.createLinearGradient(0, 0, 0, 1024); v.addColorStop(0, '#5a1a8f'); v.addColorStop(0.5, '#b01f74'); v.addColorStop(1, '#2a0d4a'); c.fillStyle = v; c.fillRect(0, 0, 1024, 1024); c.translate(512, 560); for (let i = 0; i < 28; i++) { c.rotate(TAU / 28); c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-90, -900); c.lineTo(90, -900); c.fill(); } c.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.7})`; c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 800, 1 + Math.random() * 3, 0, TAU); c.fill(); } });
  g.add(mesh(new T.PlaneGeometry(6.4, 5.4), mat('#fff', 0.35, 0.1, { map: wand, emissive: '#fff', emissiveMap: wand, emissiveIntensity: 0.35 }), 0, 2.4, -2.1));
  for (const s of [-1, 1]) { const w = mesh(new T.PlaneGeometry(4.2, 5.4), mat('#fff', 0.3, 0.1, { map: wand, emissive: '#fff', emissiveMap: wand, emissiveIntensity: 0.16 }), s * 3.2, 2.4, 0); w.rotation.y = -s * Math.PI / 2; g.add(w); for (const z of [2.1, -2.1]) { const p = rundbox(0.26, 5.6, 0.26, 0.07, dunkel, 3); p.position.set(s * 3.2, 2.4, z); g.add(p); } const n = new T.Mesh(new T.BoxGeometry(0.06, 5.1, 0.04), neon(s < 0 ? '#ff3aa0' : '#33c8ff')); n.position.set(s * 3.2, 2.4, 2.25); g.add(n); const l = new T.PointLight(s < 0 ? '#ff3aa0' : '#33c8ff', 16, 8, 1.6); l.position.set(s * 2.7, 3.2, 1.6); g.add(l); }
  const boden = rundbox(6.6, 0.9, 4.5, 0.1, dunkel, 3); boden.position.y = -0.78; g.add(boden); const dach = rundbox(6.7, 0.26, 4.6, 0.08, dunkel, 3); dach.position.y = 5.2; g.add(dach);
  const n = new T.Mesh(new T.BoxGeometry(6.4, 0.06, 0.04), neon('#ffd24a')); n.position.set(0, -0.42, 2.27); g.add(n);
  const schild = leinwand(2048, 400, (c) => { const v = c.createLinearGradient(0, 0, 2048, 0); v.addColorStop(0, '#ff2f7a'); v.addColorStop(0.5, '#8a2be8'); v.addColorStop(1, '#1f9dff'); c.fillStyle = v; c.fillRect(0, 0, 2048, 400); for (const y of [34, 366]) for (let x = 32; x < 2048; x += 66) { c.shadowColor = '#ffe28a'; c.shadowBlur = 24; c.fillStyle = '#fff4cf'; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill(); } c.shadowColor = 'rgba(20,0,40,.8)'; c.shadowBlur = 30; c.fillStyle = '#fff'; c.font = '800 230px Geist'; c.letterSpacing = '-8px'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Greif zu!', 1024, 210); });
  const sch = new T.Mesh(new T.PlaneGeometry(6.5, 1.27), new T.MeshBasicMaterial({ map: schild })); sch.position.set(0, 5.75, 2.32); g.add(sch); const kasten = rundbox(6.7, 1.42, 0.6, 0.1, dunkel, 3); kasten.position.set(0, 5.75, 2); g.add(kasten);
  const gl = mat('#bfe8ff', 0.04, 0, { transparent: true, opacity: 0.2, clearcoat: 1, side: T.DoubleSide }); const sa = new T.Mesh(new T.BoxGeometry(0.05, 1.5, 1.6), gl); sa.position.set(-1.65, 0.42, 1.3); const sb = new T.Mesh(new T.BoxGeometry(1.45, 1.5, 0.05), gl); sb.position.set(-2.38, 0.42, 0.52); g.add(sa, sb);
  const loch = mesh(new T.PlaneGeometry(1.42, 1.5), mat('#020203', 1)); loch.rotation.x = -Math.PI / 2; loch.position.set(-2.38, -0.31, 1.3); g.add(loch); const rk = new T.Mesh(new T.BoxGeometry(1.5, 0.05, 0.05), neon('#ffd24a')); rk.position.set(-2.38, -0.28, 2.08); g.add(rk);
  return g;
}
/* ---------- Murmelrennen ---------- */
export const murmel = (farbe) => { const k = bowlingkugel(farbe, 0.2).children[0]; k.material.roughness = 0.03; k.castShadow = true; k.removeFromParent(); return k; };
/** Rinne entlang einer Kurve: Profil als Halbrohr, dazu zwei Leuchtkanten. */
export function rinne(kurve, breite = 0.72, n = 420) {
  const g = new T.Group(), prof = [], po = [], ix = [], uv = [], ob = new T.Vector3(0, 1, 0), P = new T.Vector3(), t = new T.Vector3(), s = new T.Vector3(), L = [], R = [], k = 12;
  for (let i = 0; i <= k; i++) { const x = (i / k) * 2 - 1; prof.push([x * breite, Math.abs(x) ** 3.2 * 0.34 - 0.02]); }
  for (let i = 0; i <= n; i++) { kurve.getPointAt(i / n, P); kurve.getTangentAt(i / n, t); s.crossVectors(t, ob).normalize(); prof.forEach(([x, y], j) => { const a = P.x + s.x * x, b = P.y + y, c = P.z + s.z * x; po.push(a, b, c); uv.push(j / k, i / 14); if (j === 0) L.push(new T.Vector3(a, b, c)); if (j === k) R.push(new T.Vector3(a, b, c)); if (i < n && j < k) { const q = i * (k + 1) + j; ix.push(q, q + 1, q + k + 1, q + 1, q + k + 2, q + k + 1); } }); }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(po, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals();
  const pfeil = (c, f) => { c.strokeStyle = f; c.lineWidth = 15; c.lineJoin = 'miter'; for (const [y, a] of [[300, 1], [352, 0.55], [404, 0.25]]) { c.globalAlpha = a; c.beginPath(); c.moveTo(196, y + 34); c.lineTo(256, y); c.lineTo(316, y + 34); c.stroke(); } c.globalAlpha = 1; };
  // Fahrbahn aus Sichtkarbon mit Randstreifen, die Pfeile leuchten
  const bild = leinwand(512, 512, (c) => { for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) { const h = ((x + y) / 16) % 4 < 2, g = c.createLinearGradient(x, y, x + (h ? 16 : 0), y + (h ? 0 : 16)); g.addColorStop(0, '#14162a'); g.addColorStop(0.5, '#2a2e52'); g.addColorStop(1, '#14162a'); c.fillStyle = g; c.fillRect(x, y, 16, 16); } for (const x of [66, 434]) for (let y = 0; y < 512; y += 64) { c.fillStyle = (y / 64) % 2 ? '#f2f4ff' : '#e0245e'; c.fillRect(x, y, 12, 64); } c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(0, 0, 512, 5); });
  const pfeile = leinwand(512, 512, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); pfeil(c, '#5f7bff'); }); pfeile.wrapS = pfeile.wrapT = T.RepeatWrapping;
  bild.wrapS = bild.wrapT = T.RepeatWrapping; g.add(mesh(q, lack('#fff', 0.2, { map: bild, emissive: '#ffffff', emissiveMap: pfeile, emissiveIntensity: 1.1, side: T.DoubleSide, envMapIntensity: 0.75 })));
  for (const [l, f] of [[L, '#ff3aa0'], [R, '#2fd0ff']]) g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(l.filter((_, i) => i % 3 === 0)), n, 0.035, 8), new T.MeshBasicMaterial({ color: f }))); return g;
}
/* ---------- Basketball ---------- */
export function basketball(r = 0.3) {
  const maler = (rau) => leinwand(1024, 512, (c) => {
    c.fillStyle = rau ? '#808080' : '#d9661f'; c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 15000; i++) { const x = Math.random() * 1024, y = Math.random() * 512; c.fillStyle = rau ? '#b8b8b8' : i % 2 ? 'rgba(90,30,5,.35)' : 'rgba(255,170,100,.3)'; c.beginPath(); c.arc(x, y, 1.7, 0, TAU); c.fill(); }
    c.strokeStyle = rau ? '#101010' : '#160a05'; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 256); c.lineTo(1024, 256); for (const x of [0, 512, 1024]) { c.moveTo(x, 0); c.lineTo(x, 512); } c.stroke();
    for (const x of [256, 768]) { c.beginPath(); c.ellipse(x, 256, 150, 176, 0, 0, TAU); c.stroke(); }
    if (!rau) { c.fillStyle = '#160a05'; c.font = '800 54px Geist'; c.textAlign = 'center'; c.fillText('ZERO', 256, 232); c.fillText('ZERO', 768, 232); }
  });
  return gruppe(mesh(new T.SphereGeometry(r, 56, 40), mat('#ffffff', 0.62, 0, { map: maler(false), bumpMap: maler(true), bumpScale: 1.2, clearcoat: 0.15 })));
}
/** Korb mit Brett, Ring und Netz; die Ringmitte liegt bei (0, 0, 0). netz(k, x) lässt das Netz schwingen. */
export function korb() {
  const g = new T.Group(), R = 0.46, rot = lack('#ff4a1c', 0.25, { emissive: '#ff2a00', emissiveIntensity: 0.25 });
  const br = leinwand(1024, 640, (c) => { c.fillStyle = 'rgba(190,220,255,.2)'; c.fillRect(0, 0, 1024, 640); const v = c.createLinearGradient(0, 0, 1024, 640); v.addColorStop(0, 'rgba(255,255,255,.4)'); v.addColorStop(0.35, 'rgba(255,255,255,.04)'); v.addColorStop(0.6, 'rgba(255,255,255,.18)'); v.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = v; c.fillRect(0, 0, 1024, 640); c.strokeStyle = '#fff'; c.lineWidth = 24; c.strokeRect(12, 12, 1000, 616); c.lineWidth = 17; c.strokeRect(352, 270, 320, 232); });
  const b = new T.Mesh(new T.PlaneGeometry(3, 1.87), new T.MeshBasicMaterial({ map: br, transparent: true, side: T.DoubleSide, depthWrite: false })); b.position.set(0, 0.62, -0.66); g.add(b);
  for (const s of [-1, 1]) { const v = rundbox(0.07, 1.97, 0.1, 0.03, chrom(0.2), 2); v.position.set(s * 1.52, 0.62, -0.68); g.add(v); } for (const y of [-0.34, 1.58]) { const h = rundbox(3.1, 0.07, 0.1, 0.03, chrom(0.2), 2); h.position.set(0, y, -0.68); g.add(h); }
  const ring = mesh(new T.TorusGeometry(R, 0.032, 16, 72), rot); ring.rotation.x = Math.PI / 2; g.add(ring); const halt = rundbox(0.34, 0.1, 0.24, 0.03, rot, 2); halt.position.set(0, -0.03, -0.56); g.add(halt);
  // Netz aus zwei gegenläufigen Schraubenlinien
  const n = 14, h = 9, geo = new T.BufferGeometry(), pos = new Float32Array(n * h * 2 * 2 * 3), netz = new T.LineSegments(geo, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 })); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); g.add(netz); const dick = netz.clone(); dick.scale.set(1.012, 1, 1.012); g.add(dick);
  g.netz = (k = 0, x = 0) => {
    let i = 0; const p = (a, y) => { const u = y / h, r = R * (1 - u * 0.42) + k * 0.13 * Math.sin(u * Math.PI); pos[i++] = Math.cos(a) * r + x * u * u; pos[i++] = -u * 0.78 * (1 - Math.max(0, -k) * 0.6) - Math.max(0, k) * u * 0.14; pos[i++] = Math.sin(a) * r; };
    for (let y = 0; y < h; y++) for (let j = 0; j < n; j++) for (const s of [-0.5, 0.5]) { const d = (y % 2) * 0.5; p(((j + d) / n) * TAU, y); p(((j + d + s) / n) * TAU, y + 1); }
    geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere();
  };
  g.netz(); return g;
}
/** Halle bei Nacht: Parkett mit Linien, Ständer, Ränge mit Zuschauern, Flutlicht. Der Ring hängt bei (0, 3.05, 0), geworfen wird aus +z. */
export function halle() {
  const g = new T.Group(), par = leinwand(1024, 2048, (c) => {
    for (let i = 0; i < 22; i++) for (let y = -Math.random() * 300; y < 2048; y += 300) { c.fillStyle = `hsl(${28 + Math.random() * 7} ${54 + Math.random() * 10}% ${38 + Math.random() * 11}%)`; c.fillRect((i * 1024) / 22, y, 48, 300); c.fillStyle = 'rgba(30,10,0,.4)'; c.fillRect((i * 1024) / 22, y, 48, 1.5); c.fillRect((i * 1024) / 22, y, 1.5, 300); }
    const m = 1024 / 15, z = (q) => (q + 1.6) * m; c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 5; c.globalAlpha = 0.92; c.save(); c.globalAlpha = 0.75; c.fillStyle = '#b3162e'; c.fillRect(512 - 2.45 * m, 0, 4.9 * m, z(4.6)); c.restore(); c.strokeRect(512 - 2.45 * m, 0, 4.9 * m, z(4.6)); c.beginPath(); c.arc(512, z(4.6), 1.8 * m, 0, TAU); c.stroke(); c.beginPath(); c.arc(512, z(0), 6.75 * m, 0.02, Math.PI - 0.02); c.stroke(); c.beginPath(); c.moveTo(0, z(14)); c.lineTo(1024, z(14)); c.stroke(); c.beginPath(); c.arc(512, z(14), 1.8 * m, 0, TAU); c.stroke(); c.font = '800 130px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0', 512, z(14) + 6);
  });
  const bo = mesh(new T.PlaneGeometry(15, 30), mat('#a49a94', 0.5, 0, { map: par, clearcoat: 0.22, clearcoatRoughness: 0.2, envMapIntensity: 0.1 })); bo.rotation.x = -Math.PI / 2; bo.position.z = 13.4; g.add(bo); const um = mesh(new T.PlaneGeometry(60, 60), mat('#0c0e18', 0.7), 0, -0.02, 8); um.rotation.x = -Math.PI / 2; g.add(um);
  const pf = rundbox(0.34, 3.2, 0.34, 0.08, lack('#1a1d2b', 0.3), 3); pf.position.set(0, 1.6, -2.5); g.add(pf); const arm = rundbox(0.2, 0.2, 2, 0.06, lack('#1a1d2b', 0.3), 3); arm.position.set(0, 3.3, -1.65); g.add(arm); const pol = rundbox(0.8, 1.7, 0.7, 0.14, lack('#b3162e', 0.35), 3); pol.position.set(0, 0.85, -2.45); g.add(pol);
  const bande = leinwand(2048, 128, (c) => { c.fillStyle = '#0a0618'; c.fillRect(0, 0, 2048, 128); c.font = '700 78px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; ['ZERO ARENA', '', 'WIRF DOCH'].forEach((t, i) => { c.fillStyle = c.shadowColor = ['#ff8a2f', '#35d6ff', '#ff3d7f'][i]; c.shadowBlur = 26; c.fillText(t, 340 + i * 684, 68); }); });
  const ba = new T.Mesh(new T.PlaneGeometry(15.4, 0.95), new T.MeshBasicMaterial({ map: bande })); ba.position.set(0, 0.5, -4.4); g.add(ba); for (const s of [-1, 1]) { const q = ba.clone(); q.position.set(s * 8.3, 0.5, 3.4); q.rotation.y = -s * Math.PI / 2; g.add(q); }
  for (const [x, z] of [[-5, -5], [0, -5.6], [5, -5]]) { const k = new T.Mesh(new T.BoxGeometry(2.6, 0.26, 0.2), new T.MeshBasicMaterial({ color: '#f4f8ff' })); k.position.set(x, 8.1, z); g.add(k); }
  const l = new T.PointLight('#fff2dc', 60, 18, 1.5); l.position.set(0, 7.2, 3); g.add(l); return g;
}

/* ---------- Ballon ---------- */
/** Luftballon mit Gesicht, das mit steigender Füllung immer nervöser wird. Knoten bei (0, 0, 0). */
export function ballon(farbe = '#ff2f6d') {
  const g = new T.Group(), haut = mat(farbe, 0.1, 0, { clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, transparent: true, opacity: 0.94, side: T.DoubleSide, sheen: 0.6, sheenColor: farbe });
  const pts = Array.from({ length: 61 }, (_, i) => { const a = -Math.PI / 2 + (i / 60) * Math.PI, y = Math.sin(a), r = Math.cos(a) * (y < 0 ? 1 - 0.2 * y * y : 1); return new T.Vector2(Math.max(0, r), 1.16 + y * (y < 0 ? 1.16 : 1.06)); }), leib = new T.Group(); leib.add(mesh(new T.LatheGeometry(pts, 72), haut)); g.add(leib);
  const kn = mesh(new T.ConeGeometry(0.09, 0.13, 24), lack(farbe, 0.3), 0, -0.03); g.add(kn);
  const auge = (s) => { const a = gruppe(mesh(new T.SphereGeometry(0.17, 32, 24), lack('#ffffff', 0.12))), p = mesh(new T.SphereGeometry(0.085, 24, 18), lack('#0a0a12', 0.05), 0, 0, 0.115); a.add(p); a.position.set(s * 0.27, 1.42, 0.93); a.pupille = p; leib.add(a); return a; }, A = [auge(-1), auge(1)];
  const schwarz = lack('#1a0510', 0.3), braue = [-1, 1].map((s) => { const b = rundbox(0.26, 0.05, 0.05, 0.024, schwarz, 2); b.position.set(s * 0.28, 1.68, 0.98); leib.add(b); return b; });
  const mund = mesh(new T.TorusGeometry(0.17, 0.028, 12, 40, Math.PI), schwarz, 0, 1.12, 1.0); mund.rotation.set(0.1, 0, Math.PI); leib.add(mund); const o = mesh(new T.SphereGeometry(0.13, 28, 20), mat('#1a0510', 0.6), 0, 1.05, 0.96); o.scale.set(1, 1, 0.4); leib.add(o);
  const tropfen = [-1, 1].map((s) => { const t = mesh(new T.SphereGeometry(0.06, 20, 16), glas('#8fdcff', { emissive: '#2a8fd0', emissiveIntensity: 0.4 }), s * 0.62, 1.7, 0.78); t.scale.y = 1.5; leib.add(t); return t; });
  /** p von 0 (schlaff) bis 1 (kurz vorm Platzen), t = Zeit. */
  g.stelle = (p, t = 0) => {
    const s = 0.5 + p * 1.02, z = p > 0.45 ? (p - 0.45) * 0.035 * Math.sin(t * 46) : 0; leib.scale.set(s * (1 + z), s * (1.02 - z + (1 - p) * 0.1), s * (1 + z)); leib.rotation.z = Math.sin(t * 1.4) * 0.03; haut.opacity = 0.96 - p * 0.24;
    A.forEach((a, i) => { a.scale.setScalar(0.85 + p * 0.42); a.pupille.scale.setScalar(1.15 - p * 0.55); a.pupille.position.set(Math.sin(t * (1 + p * 5) + 1) * 0.035, Math.cos(t * 0.9) * 0.02 - p * 0.02, 0.115); braue[i].rotation.z = (i ? -1 : 1) * (p * 0.75 - 0.15); braue[i].position.y = 1.68 + p * 0.1; });
    mund.visible = p < 0.42; o.visible = !mund.visible; o.scale.set(0.7 + p * 0.5, 0.4 + p * 0.9, 0.4); tropfen.forEach((x, i) => { x.visible = p > 0.55; const q = (t * 0.7 + i * 0.5) % 1; x.position.y = 1.75 - q * 0.75; });
  };
  g.stelle(0.1); return g;
}
/** Standpumpe mit Manometer; hebel(u) drückt den Griff herunter, zeiger(p) stellt die Nadel. */
export function pumpe() {
  const g = new T.Group(), fuss = rundbox(1.5, 0.14, 0.7, 0.06, stahl(0.35), 3); fuss.position.y = 0.07; g.add(fuss, lathe([[0, 0.1], [0.3, 0.1], [0.3, 0.2], [0.22, 0.24], [0.22, 1.7], [0.26, 1.74], [0.26, 1.86], [0, 1.88]], lack('#ffb01f', 0.18), 48)); for (const y of [0.5, 1.42]) g.add(mesh(new T.CylinderGeometry(0.228, 0.228, 0.05, 48), chrom(), 0, y));
  const st = new T.Group(); st.add(mesh(new T.CylinderGeometry(0.05, 0.05, 1.5, 24), chrom(), 0, -0.7)); const gr = mesh(new T.CapsuleGeometry(0.1, 1.05, 10, 28), lack('#17171d', 0.35)); gr.rotation.z = Math.PI / 2; st.add(gr); g.add(st);
  const blatt = leinwand(512, 512, (c) => { c.fillStyle = '#f5f4ee'; c.fillRect(0, 0, 512, 512); c.translate(256, 256); c.lineWidth = 44; [['#2fbf71', 0, 0.5], ['#ffb01f', 0.5, 0.78], ['#e0203a', 0.78, 1]].forEach(([f, a, b]) => { c.strokeStyle = f; c.beginPath(); c.arc(0, 0, 178, Math.PI * (0.75 + a * 1.5), Math.PI * (0.75 + b * 1.5)); c.stroke(); }); c.fillStyle = '#111'; c.font = '800 62px Geist'; c.textAlign = 'center'; c.fillText('BAR', 0, 150); });
  const m = new T.Group(); m.add(mesh(new T.CylinderGeometry(0.42, 0.42, 0.14, 64).rotateX(Math.PI / 2), chrom(0.12))); const bl = new T.Mesh(new T.CircleGeometry(0.36, 64), mat('#fff', 0.5, 0, { map: blatt })); bl.position.z = 0.075; m.add(bl); const na = new T.Group(), n = rundbox(0.035, 0.27, 0.02, 0.008, lack('#0c0c10', 0.3), 1); n.position.y = 0.11; na.add(n, mesh(new T.SphereGeometry(0.045, 20, 16), lack('#0c0c10', 0.2))); na.position.z = 0.1; m.add(na); m.position.set(0, 0.98, 0.32); g.add(m);
  g.hebel = (u) => { st.position.y = 2.75 - u * 0.8; }; g.zeiger = (p) => { na.rotation.z = Math.PI * 0.75 - Math.min(1.04, p) * Math.PI * 1.5; }; g.hebel(0); g.zeiger(0); return g;
}

/* ---------- Tresor ---------- */
/** Tresor in der Wand: tuer dreht um die linke Kante, rad dreht das Handrad, walze(i, x) stellt Ziffer x (auch Kommazahlen) ein, lampe(i, an). */
export function tresor(frei = false) {
  const g = new T.Group(), wand = new T.Group(), st = mat('#8f96a3', 0.3, 1, { envMapIntensity: 0.95 }), dk = mat('#2c3038', 0.38, 1);
  // Wand mit Nieten und Öffnung
  const w = leinwand(1024, 768, (c) => { const v = c.createLinearGradient(0, 0, 0, 768); v.addColorStop(0, '#30353f'); v.addColorStop(1, '#15171d'); c.fillStyle = v; c.fillRect(0, 0, 1024, 768); for (let i = 0; i < 5200; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)'; c.fillRect(Math.random() * 1024, Math.random() * 768, 30 + Math.random() * 90, 1); } c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 4; for (let x = 0; x <= 1024; x += 256) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 768); c.stroke(); } });
  for (const [b, h, x, y] of [[5, 9, -5, 0], [5, 9, 5, 0], [5, 2, 0, 3.5], [5, 2, 0, -3.5]]) wand.add(mesh(new T.PlaneGeometry(b, h), mat('#ffffff', 0.55, 0.6, { map: w }), x, y, 0)); const ni = new T.SphereGeometry(0.07, 16, 12); for (const x of [-6, -4.4, -2.75, 2.75, 4.4, 6]) for (let y = -3.6; y <= 3.7; y += 1.2) wand.add(mesh(ni, st, x, y, 0.02)); if (!frei) g.add(verschmelze(wand));
  const ra = platte([[-2.75, -2.75], [2.75, -2.75], [2.75, 2.75], [-2.75, 2.75]], 0.4, dk, { fase: 0.09, loecher: [[0, 0, 2.28]] }); ra.position.z = 0.05; g.add(ra); const kr = mesh(new T.TorusGeometry(2.3, 0.09, 20, 120), gold(0.22), 0, 0, 0.3); g.add(kr);
  // Innenraum voller Gold
  const innen = mesh(new T.CylinderGeometry(2.28, 2.28, 2.4, 72, 1, true).rotateX(Math.PI / 2), mat('#3a2c14', 0.5, 0.7, { side: T.BackSide }), 0, 0, -1.2); g.add(innen); g.add(mesh(new T.CircleGeometry(2.28, 72), mat('#4a3717', 0.5, 0.6), 0, 0, -2.4)); const bar = platte([[-0.42, 0], [0.42, 0], [0.32, 0.25], [-0.32, 0.25]], 0.95, gold(0.16), { fase: 0.03 }), schatz = new T.Group();
  for (let r = 0; r < 5; r++) for (let i = 0; i < 4 - (r >> 1); i++) { const q = bar.clone(); q.position.set((i - (3 - (r >> 1)) / 2) * 0.92, -1.62 + r * 0.31, -1.35 + (r % 2) * 0.1); q.rotation.y = Math.sin(i * 7 + r * 3) * 0.08; schatz.add(q); } for (let i = 0; i < 26; i++) { const m = muenze(); m.scale.setScalar(0.17); m.position.set(Math.sin(i * 2.4) * 1.45, -1.72 + (i % 4) * 0.05, -0.5 + Math.cos(i * 1.7) * 0.25); m.rotation.set(-Math.PI / 2 + Math.sin(i) * 0.3, 0, i); schatz.add(m); } const dia = diamant('#5fd0ff'); dia.scale.setScalar(0.42); dia.position.set(0, 0.42, -1.2); schatz.add(dia); g.add(verschmelze(schatz)); const li = new T.PointLight('#ffce6a', 0, 9, 1.4); li.position.set(0, 1, -0.6); g.add(li);
  // Tür
  const tuer = new T.Group(), t = new T.Group(); tuer.position.set(-2.3, 0, 0.3); t.position.x = 2.3; tuer.add(t); g.add(tuer); const fest = new T.Group();
  const s = lathe([[0, -0.35], [1.95, -0.35], [2.0, -0.3], [2.0, 0.0], [2.2, 0.05], [2.2, 0.3], [2.12, 0.38], [1.9, 0.38], [1.86, 0.33], [1.3, 0.33], [1.26, 0.38], [0, 0.38]], st, 128); s.rotation.x = Math.PI / 2; fest.add(s);
  // Rund gebürstete Front mit Gravur, Schrauben und Ziernut
  const front = leinwand(1024, 1024, (c) => { const v = c.createConicGradient(0.6, 512, 512); for (let i = 0; i <= 8; i++) v.addColorStop(i / 8, i % 2 ? '#e6eaf2' : '#6d7482'); c.fillStyle = v; c.fillRect(0, 0, 1024, 1024); c.translate(512, 512); for (let i = 0; i < 520; i++) { c.strokeStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.13)'; c.lineWidth = 0.6 + Math.random() * 1.6; const a = Math.random() * TAU; c.beginPath(); c.arc(0, 0, 60 + Math.random() * 450, a, a + 0.6 + Math.random() * 3); c.stroke(); } c.strokeStyle = 'rgba(12,14,20,.8)'; for (const [q, l] of [[498, 7], [352, 6], [340, 2]]) { c.lineWidth = l; c.beginPath(); c.arc(0, 0, q, 0, TAU); c.stroke(); } const l = [...'CASINO ZERO ✦ HOCHSICHERHEITSTRESOR ✦ FINGER WEG ✦ ']; c.font = `800 44px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; l.forEach((x, i) => { c.save(); c.rotate((i / l.length) * TAU); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillText(x, 0, -384); c.fillStyle = '#171a21'; c.fillText(x, 0, -386); c.restore(); }); });
  const fr = mesh(new T.CircleGeometry(1.84, 96), mat('#ffffff', 0.32, 0.85, { map: front }), 0, 0, 0.385); fest.add(fr); for (const [q, d] of [[1.87, 0.035], [1.2, 0.022]]) fest.add(mesh(new T.TorusGeometry(q, d, 12, 120), gold(0.2), 0, 0, 0.39)); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, k = mesh(new T.CylinderGeometry(0.085, 0.1, 0.12, 24).rotateX(Math.PI / 2), chrom(0.18), Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0.42), sz = mesh(new T.CylinderGeometry(0.05, 0.05, 0.02, 6).rotateX(Math.PI / 2), dk, Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0.482); fest.add(k, sz); }
  const kasten = rundbox(2.15, 0.98, 0.3, 0.12, lack('#121319', 0.25), 4); kasten.position.set(0, 0.62, 0.48); fest.add(kasten); const rk = platte([[-1.12, -0.53], [1.12, -0.53], [1.12, 0.53], [-1.12, 0.53]], 0.12, gold(0.2), { fase: 0.04, loecher: [[[-1.02, -0.43], [1.02, -0.43], [1.02, 0.43], [-1.02, 0.43]]] }); rk.position.set(0, 0.62, 0.62); fest.add(rk); t.add(verschmelze(fest));
  const band = leinwand(256, 2560, (c) => { for (let i = 0; i < 10; i++) { const v = c.createLinearGradient(0, i * 256, 0, i * 256 + 256); v.addColorStop(0, '#d8d5c8'); v.addColorStop(0.5, '#fffdf4'); v.addColorStop(1, '#d8d5c8'); c.fillStyle = v; c.fillRect(0, i * 256, 256, 256); c.fillStyle = '#101014'; c.font = '800 200px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(9 - i), 128, i * 256 + 140); } });
  const walzen = [0, 1, 2].map((i) => { const q = mesh(new T.CylinderGeometry(0.62, 0.62, 0.52, 80, 1, true).rotateZ(Math.PI / 2), mat('#ffffff', 0.35, 0, { map: band })); const u = q.geometry.attributes.uv, a = q.geometry.attributes.position; for (let j = 0; j < u.count; j++) { const w_ = u.getX(j); u.setXY(j, (a.getX(j) + 0.26) / 0.52, w_); } q.position.set((i - 1) * 0.62, 0.62, 0.17); t.add(q); return q; });
  const lampen = [0, 1, 2].map((i) => { const m = mat('#22252c', 0.2, 0, { emissive: '#22ff88', emissiveIntensity: 0, clearcoat: 1 }), q = mesh(new T.SphereGeometry(0.09, 28, 20), m, (i - 1) * 0.62, 1.32, 0.42); t.add(q); return m; });
  const rad = new T.Group(); rad.add(mesh(new T.TorusGeometry(0.62, 0.065, 18, 72), chrom(0.12)), mesh(new T.SphereGeometry(0.17, 32, 24), gold(0.16))); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, q = mesh(new T.CylinderGeometry(0.045, 0.055, 0.62, 18), chrom(0.14), Math.cos(a) * 0.31, Math.sin(a) * 0.31); q.rotation.z = a - Math.PI / 2; rad.add(q, mesh(new T.SphereGeometry(0.1, 22, 16), lack('#c8102e', 0.15), Math.cos(a) * 0.72, Math.sin(a) * 0.72)); } rad.position.set(0, -0.72, 0.72); t.add(rad); t.add(mesh(new T.CylinderGeometry(0.1, 0.14, 0.4, 24).rotateX(Math.PI / 2), st, 0, -0.72, 0.52));
  const bolzen = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + 0.2, q = mesh(new T.CylinderGeometry(0.1, 0.1, 0.5, 22), chrom(0.1)); q.rotation.z = a - Math.PI / 2; t.add(q); return [q, a]; });
  for (const y of [-1.1, 1.1]) { const q = mesh(new T.CylinderGeometry(0.17, 0.17, 0.75, 28), dk, -2.42, y, 0.42); g.add(q); }
  Object.assign(g, { tuer, rad, licht: li, walze: (i, x) => { walzen[i].rotation.x = -((x + 1) / 10) * TAU + g.null; walzen[i].stand = x; }, lampe: (i, an, f = '#22ff88') => { lampen[i].emissive.set(f); lampen[i].emissiveIntensity = an ? 1.1 : 0; }, riegel: (u) => { for (const [q, a] of bolzen) q.position.set(Math.cos(a) * (1.95 - u * 0.35), Math.sin(a) * (1.95 - u * 0.35), -0.14); } });
  // Drehung, bei der die Mitte von Ziffer 0 nach vorn (+z) zeigt
  g.null = Math.PI / 2; g.riegel(0); for (let i = 0; i < 3; i++) g.walze(i, 0); return g;
}
/** Fasst alle Körper einer Gruppe je Material zu einem zusammen. Sieht gleich aus, braucht aber viel weniger Zeichenbefehle. Danach ist die Gruppe nur noch als Ganzes beweglich. */
export function verschmelze(g) {
  g.updateMatrixWorld(true); const heim = g.matrixWorld.clone().invert(), je = new Map(), m4 = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3();
  const gleich = (m) => [m.type, m.color?.getHex(), m.emissive?.getHex(), m.emissiveIntensity, m.roughness, m.metalness, m.clearcoat, m.clearcoatRoughness, m.envMapIntensity, m.sheen, m.sheenColor?.getHex(), m.opacity, m.transparent, m.side, m.flatShading, m.map?.uuid, m.bumpMap?.uuid, m.bumpScale].join();
  const z = new T.Group(), lampen = [];
  g.traverse((o) => { if (o.isInstancedMesh || (o.isMesh && Array.isArray(o.material))) { const c = o.clone(false); m4.multiplyMatrices(heim, o.matrixWorld).decompose(c.position, c.quaternion, c.scale); z.add(c); } else if (o.isMesh) { const k = gleich(o.material); je.set(k, [...(je.get(k) || []), o]); } else if (o.isLight) lampen.push(o); });
  for (const o of lampen) { const c = o.clone(); c.position.setFromMatrixPosition(m4.multiplyMatrices(heim, o.matrixWorld)); z.add(c); }
  for (const l of je.values()) {
    const m = l[0].material, po = [], no = [], uv = [], ix = [];
    for (const o of l) {
      const q = o.geometry, { position: p, normal: n, uv: u } = q.attributes, ab = po.length / 3; m4.multiplyMatrices(heim, o.matrixWorld); n3.getNormalMatrix(m4);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); po.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); no.push(v.x, v.y, v.z); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
      const k = q.index ? q.index.count : p.count; for (let i = 0; i < k; i++) ix.push(ab + (q.index ? q.index.getX(i) : i));
    }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(po, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix);
    const x = mesh(q, m); x.castShadow = l.some((o) => o.castShadow); x.receiveShadow = l.some((o) => o.receiveShadow); z.add(x);
  }
  z.position.copy(g.position); z.quaternion.copy(g.quaternion); z.scale.copy(g.scale); return z;
}
