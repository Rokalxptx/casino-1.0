// Bewegter Hintergrund hinter der ganzen Seite, den sich jeder selbst aussucht.
import { ruhig } from './ui.js';
import { FARBPFAD } from './karten.js';

const Z = Math.random, TAU = Math.PI * 2;
/** Jede Art: [Auflösung, Aufbau(b, h, farbe) → male(c, t, dt)]. Gemalt wird höchstens 30 Mal pro Sekunde. */
const ART = {
  sterne: [1, (b, h) => {
    const l = Array.from({ length: Math.min(260, (b * h) / 5200) }, () => ({ x: Z() * b, y: Z() * h, z: 0.2 + Z() ** 2 * 0.8, w: Z() * 7 })); let schnuppe = null, naechste = 3;
    return (c, t, dt) => {
      for (const s of l) { s.x -= dt * 9 * s.z; if (s.x < -2) s.x = b + 2; c.globalAlpha = s.z * (0.55 + 0.45 * Math.sin(t * 1.6 + s.w)); c.fillStyle = '#fff'; c.fillRect(s.x, s.y, 0.8 + s.z * 1.5, 0.8 + s.z * 1.5); }
      if (t > naechste) { schnuppe = { x: Z() * b, y: Z() * h * 0.5, l: 1 }; naechste = t + 4 + Z() * 7; }
      if (schnuppe?.l > 0) { const s = schnuppe, g = c.createLinearGradient(s.x, s.y, s.x + 130, s.y - 65); s.l -= dt * 1.3; s.x -= dt * 620; s.y += dt * 310; g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); c.globalAlpha = Math.max(0, s.l); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x + 130, s.y - 65); c.stroke(); }
    };
  }],
  nebel: [0.12, (b, h, f) => {
    const l = [f, '#7a3dff', '#1f9dff', f, '#ff2f8a'].map((x, i) => ({ f: x, a: i * 1.7, r: 0.35 + Z() * 0.25, v: 0.05 + Z() * 0.06 }));
    return (c, t) => { c.globalCompositeOperation = 'lighter'; for (const n of l) { const x = b * (0.5 + 0.5 * Math.sin(t * n.v + n.a)), y = h * (0.45 + 0.45 * Math.cos(t * n.v * 1.3 + n.a * 2)), r = Math.max(b, h) * n.r, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, n.f); g.addColorStop(1, n.f + '00'); c.globalAlpha = 0.2; c.fillStyle = g; c.fillRect(0, 0, b, h); } c.globalCompositeOperation = 'source-over'; };
  }],
  gitter: [1, (b, h, f) => (c, t) => {
    const H = h * 0.62, s = Math.min(b, h) * 0.2, g = c.createLinearGradient(0, H - s * 1.7, 0, H); g.addColorStop(0, '#ffd24a'); g.addColorStop(1, f); c.globalAlpha = 0.34; c.fillStyle = g;
    c.save(); c.beginPath(); c.rect(0, 0, b, H); for (let i = 0; i < 7; i++) c.rect(0, H - 6 - i * s * 0.2, b, 1 + (7 - i) * 1.3); c.clip('evenodd'); c.beginPath(); c.arc(b / 2, H - s * 0.62, s, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = f; c.lineWidth = 1.2; c.globalAlpha = 0.42; c.beginPath(); for (let i = -16; i <= 16; i++) { c.moveTo(b / 2 + i * b * 0.035, H); c.lineTo(b / 2 + i * b * 0.2, h); } for (let i = 0; i < 13; i++) { const u = ((i + (t * 0.5) % 1) / 13) ** 2.4; c.moveTo(0, H + u * (h - H)); c.lineTo(b, H + u * (h - H)); } c.stroke();
  }],
  blasen: [1, (b, h, f) => {
    const l = Array.from({ length: 34 }, () => ({ x: Z() * b, y: Z() * h, r: 5 + Z() ** 2 * 44, w: Z() * 7 }));
    return (c, t, dt) => { for (const p of l) { p.y -= dt * (12 + 260 / p.r); if (p.y < -p.r * 2) { p.y = h + p.r; p.x = Z() * b; } const x = p.x + Math.sin(t * 0.8 + p.w) * 12, g = c.createRadialGradient(x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.1, x, p.y, p.r); g.addColorStop(0, '#ffffff55'); g.addColorStop(0.55, f + '10'); g.addColorStop(0.92, f + '55'); g.addColorStop(1, f + '00'); c.globalAlpha = 0.6; c.fillStyle = g; c.beginPath(); c.arc(x, p.y, p.r, 0, TAU); c.fill(); } };
  }],
  glut: [1, (b, h) => {
    const l = Array.from({ length: 90 }, () => ({ x: Z() * b, y: Z() * h, r: 0.7 + Z() * 2.1, w: Z() * 7, v: 24 + Z() * 60 }));
    return (c, t, dt) => { const g = c.createLinearGradient(0, h * 0.55, 0, h); g.addColorStop(0, '#ff5a0000'); g.addColorStop(1, '#ff4a00'); c.globalAlpha = 0.17 + 0.04 * Math.sin(t * 2.3); c.fillStyle = g; c.fillRect(0, 0, b, h); for (const p of l) { p.y -= dt * p.v; p.x += Math.sin(t * 1.4 + p.w) * dt * 22; if (p.y < -5) { p.y = h + 5; p.x = Z() * b; } c.globalAlpha = Math.max(0, p.y / h) * (0.6 + 0.4 * Math.sin(t * 7 + p.w)); c.fillStyle = p.r > 1.8 ? '#ffd27a' : '#ff7a2a'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); } };
  }],
  code: [1, (b, h, f) => {
    const s = 17, l = Array.from({ length: Math.ceil(b / s) }, () => ({ y: Z() * h * 1.6 - h * 0.6, v: 60 + Z() * 130, n: 7 + Math.floor(Z() * 14), k: Array.from({ length: 21 }, () => '0123456789♠♥♦♣€×'[Math.floor(Z() * 16)]) }));
    return (c, t, dt) => { c.font = '600 14px Geist, monospace'; l.forEach((p, i) => { p.y += p.v * dt; if (p.y - p.n * s > h) { p.y = -Z() * h * 0.5; } if (Z() < 0.06) p.k[Math.floor(Z() * 21)] = '0123456789♠♥♦♣€×'[Math.floor(Z() * 16)]; for (let j = 0; j < p.n; j++) { const y = p.y - j * s; if (y < -s || y > h + s) continue; c.globalAlpha = (1 - j / p.n) * (j ? 0.3 : 0.75); c.fillStyle = j ? f : '#fff'; c.fillText(p.k[j], i * s, y); } }); };
  }],
  karten: [1, (b, h, f) => {
    const w = FARBPFAD.map((d) => new Path2D(d)), l = Array.from({ length: 26 }, (_, i) => ({ x: Z() * b, y: Z() * h, g: 14 + Z() * 44, a: i % 4, r: Z() * 7, v: 10 + Z() * 22, d: Z() - 0.5 }));
    return (c, t, dt) => { for (const p of l) { p.y += p.v * dt; p.r += p.d * dt; if (p.y > h + 70) { p.y = -70; p.x = Z() * b; } c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale((p.g / 100) * Math.cos(t * p.d + p.a), p.g / 100); c.translate(-50, -50); c.globalAlpha = 0.09 + p.g / 420; c.strokeStyle = p.a === 1 || p.a === 2 ? f : '#fff'; c.lineWidth = 5; c.stroke(w[p.a]); c.restore(); } };
  }],
};
let stopp = null, jetzt = '';
/** Schaltet um; farbe ist die Akzentfarbe als #rrggbb. */
export function hintergrund(art, farbe) {
  const k = art + farbe; if (k === jetzt) return; jetzt = k; stopp?.(); stopp = null;
  if (!ART[art]) return;
  const [res, bauen] = ART[art], cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.id = 'hintergrund'; cv.setAttribute('aria-hidden', 'true'); document.body.prepend(cv);
  let male, id, vor = 0, start = performance.now();
  const mass = () => { const b = innerWidth, h = Math.max(innerHeight, 1); cv.width = Math.ceil(b * res); cv.height = Math.ceil(h * res); c.setTransform(res, 0, 0, res, 0, 0); male = bauen(b, h, farbe); bild(performance.now(), true); };
  const bild = (n, sofort) => { const dt = (n - vor) / 1000; if (!sofort && dt < 0.031) return; vor = n; c.clearRect(0, 0, innerWidth, innerHeight); c.globalAlpha = 1; male(c, (n - start) / 1000, Math.min(0.1, dt)); c.globalAlpha = 1; };
  const schritt = (n) => { bild(n); id = requestAnimationFrame(schritt); };
  let breite = innerWidth; const groesse = () => { if (innerWidth !== breite || res === 1 && innerHeight > cv.height) { breite = innerWidth; mass(); } };
  mass(); if (!ruhig()) id = requestAnimationFrame(schritt); addEventListener('resize', groesse);
  stopp = () => { cancelAnimationFrame(id); removeEventListener('resize', groesse); cv.remove(); };
}
