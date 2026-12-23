// Aufkleber auf den Waffen: kleine gezeichnete Abziehbilder mit weißem Rand.
import { FONT } from './modelle.js';

const TAU = Math.PI * 2;
const kreis = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const schrift = (c, t, x, y, g, f, rand) => { c.font = `800 ${g * 100}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(x, y); c.scale(0.01, 0.01); c.lineJoin = 'round'; if (rand) { c.strokeStyle = rand; c.lineWidth = g * 26; c.strokeText(t, 0, 0); } c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
const form = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach((q) => c.lineTo(...q)); c.closePath(); c.fill(); };
/** Jeder Aufkleber: [Umriss, Bild], beide im Kreis mit Radius 1. */
const rund = (c) => { c.beginPath(); c.arc(0, 0, 1, 0, TAU); }, eckig = (c) => { c.beginPath(); c.roundRect(-1, -0.62, 2, 1.24, 0.24); };
const STUECKE = [
  [rund, (c) => { kreis(c, 0, 0, 1, '#0c0c10'); kreis(c, 0, 0, 0.84, '#16b364'); c.fillStyle = '#0c0c10'; c.beginPath(); c.ellipse(0, 0, 0.5, 0.64, 0, 0, TAU); c.fill(); c.fillStyle = '#16b364'; c.beginPath(); c.ellipse(0, 0, 0.24, 0.38, 0, 0, TAU); c.fill(); }],
  [eckig, (c) => { c.fillStyle = '#d01828'; c.fillRect(-1, -1, 2, 2); schrift(c, '777', 0, 0.05, 0.98, '#ffd84a', '#3a0208'); }],
  [rund, (c) => { kreis(c, 0, 0, 1, '#ffd21e'); kreis(c, 0, 0, 0.88, '#17171c'); kreis(c, 0, -0.12, 0.55, '#f4f4ee'); c.fillStyle = '#f4f4ee'; c.fillRect(-0.3, 0.2, 0.6, 0.45); for (const x of [-0.22, 0.22]) kreis(c, x, -0.1, 0.17, '#17171c'); form(c, [[-0.07, 0.24], [0.07, 0.24], [0, 0.08]], '#17171c'); for (const x of [-0.15, 0, 0.15]) { c.fillStyle = '#17171c'; c.fillRect(x - 0.02, 0.4, 0.04, 0.25); } }],
  [rund, (c) => { kreis(c, 0, 0, 1, '#1a4ad8'); for (let i = 0; i < 8; i++) { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1, (i / 8) * TAU, (i / 8 + 0.06) * TAU); c.arc(0, 0, 0.72, (i / 8 + 0.06) * TAU, (i / 8) * TAU, true); c.fill(); } kreis(c, 0, 0, 0.64, '#fff'); schrift(c, '500', 0, 0.03, 0.56, '#1a4ad8'); }],
  [eckig, (c) => { c.fillStyle = '#ffd21e'; c.fillRect(-1, -1, 2, 2); c.fillStyle = '#17171c'; for (let i = -5; i < 6; i++) form(c, [[i * 0.4, -0.62], [i * 0.4 + 0.2, -0.62], [i * 0.4 + 0.06, -0.36], [i * 0.4 - 0.14, -0.36]], '#17171c'); schrift(c, 'ALL IN', 0, 0.14, 0.58, '#17171c'); }],
  [rund, (c) => { kreis(c, 0, 0, 1, '#ff4fa3'); for (const x of [-0.34, 0.32]) { kreis(c, x, 0.34, 0.32, '#8a0c20'); kreis(c, x, 0.32, 0.28, '#ff2a40'); kreis(c, x - 0.1, 0.2, 0.08, '#fff'); } c.strokeStyle = '#1c7a2a'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.34, 0.05); c.quadraticCurveTo(-0.2, -0.5, 0.25, -0.65); c.quadraticCurveTo(0.35, -0.3, 0.32, 0.03); c.stroke(); }],
  [eckig, (c) => { c.fillStyle = '#17171c'; c.fillRect(-1, -1, 2, 2); schrift(c, 'PLEITE', 0, -0.12, 0.5, '#ff4a3a'); schrift(c, 'SEIT 2026', 0, 0.32, 0.25, '#fff'); }],
  [rund, (c) => { kreis(c, 0, 0, 1, '#7a2ae0'); form(c, [[-0.65, 0.42], [-0.75, -0.4], [-0.32, 0], [0, -0.62], [0.32, 0], [0.75, -0.4], [0.65, 0.42]], '#ffd84a'); c.fillStyle = '#ff9a1e'; c.fillRect(-0.65, 0.3, 1.3, 0.18); kreis(c, 0, 0.06, 0.1, '#ff2a50'); }],
];
/** was: 0 Farbe, 1 Höhe, 2 Rauheit und Metall. voll: Füllfarbe für 1 und 2. */
export function klebe(c, x, y, durchmesser, w, nr, was, voll) {
  const [umriss, bild] = STUECKE[nr % STUECKE.length]; c.save(); c.globalAlpha = 1; c.translate(x, y); c.rotate(w); c.scale(durchmesser / 2, durchmesser / 2);
  if (was) { c.save(); c.scale(1.1, umriss === eckig ? 1.14 : 1.1); umriss(c); c.fillStyle = voll; c.fill(); c.restore(); c.restore(); return; }
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 9; c.shadowOffsetY = 2; c.scale(1.1, umriss === eckig ? 1.14 : 1.1); umriss(c); c.fillStyle = '#f6f6f2'; c.fill(); c.restore();
  c.save(); umriss(c); c.clip(); bild(c); c.fillStyle = 'rgba(255,255,255,.16)'; form(c, [[-1, -1], [0.3, -1], [-0.5, 1], [-1, 1]], 'rgba(255,255,255,.16)'); c.restore(); c.restore();
}
