// Was bei einem großen Gewinn über den Bildschirm fliegt. Jeder wählt es sich selbst aus.
import { bau, flaeche, html, lauf, ruhig, ton } from './ui.js';

const Z = Math.random, BUNT = ['#ff3b5c', '#ffc531', '#2fe08a', '#3da5ff', '#b04aff', '#ff7ad1', '#ffffff'];
function muenzen() {
  const el = bau(html`<div class="regen" aria-hidden="true">${Array.from({ length: 34 }, () => { const s = 18 + Z() * 30; return html`<i style="left:${(Z() * 100).toFixed(1)}%;width:${s.toFixed(0)}px;height:${s.toFixed(0)}px;animation-delay:${(Z() * 1.1).toFixed(2)}s;animation-duration:${(1.7 + Z() * 1.3).toFixed(2)}s;--x:${(Z() * 160 - 80).toFixed(0)}px;--r:${(2 + Z() * 5).toFixed(1)}turn"></i>`; })}</div>`);
  document.body.append(el); setTimeout(() => el.remove(), 4400);
}
/** Leinwand über allem, die f(c, b, h, t, dt) malt und nach sek Sekunden verschwindet. */
function buehne(sek, f) {
  const cv = document.createElement('canvas'); cv.className = 'jubel'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const F = flaeche(cv); lauf((t, dt) => { const { c, b, h } = F; if (!b) return true; if (t > sek || !cv.isConnected) { F.ende(); cv.remove(); return false; } c.clearRect(0, 0, b, h); f(c, b, h, t, dt); c.globalAlpha = 1; return true; });
}
const ART = {
  muenzen,
  konfetti() {
    let l;
    buehne(5, (c, b, h, t, dt) => {
      l ||= Array.from({ length: 190 }, (_, i) => { const s = i % 2 ? 1 : -1; return { x: s < 0 ? 0 : b, y: h * 0.75, vx: -s * (150 + Z() * 0.75 * b), vy: -(h * 0.6 + Z() * h * 0.8), g: 6 + Z() * 8, r: Z() * 7, d: (Z() - 0.5) * 16, k: Z() * 7, f: BUNT[i % 7] }; });
      for (const p of l) { p.vx *= 1 - dt * 1.3; p.vy = Math.min(p.vy + h * 1.15 * dt, 170 + p.g * 9); p.x += (p.vx + Math.sin(t * 5 + p.k) * 40) * dt; p.y += p.vy * dt; p.r += p.d * dt; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.scale(1, Math.cos(t * 9 + p.k)); c.globalAlpha = Math.min(1, 5 - t); c.fillStyle = p.f; c.fillRect(-p.g / 2, -p.g / 3, p.g, p.g * 0.62); c.restore(); }
    });
  },
  feuerwerk() {
    const raketen = Array.from({ length: 9 }, (_, i) => ({ t: i * 0.38 + Z() * 0.2, x: 0.12 + Z() * 0.76, y: 0.14 + Z() * 0.36, f: BUNT[i % 6], an: false })), l = [];
    buehne(5.4, (c, b, h, t, dt) => {
      c.globalCompositeOperation = 'lighter';
      for (const r of raketen) {
        const u = (t - r.t) / 0.62; if (u < 0) continue;
        if (u < 1) { const y = h - (h - r.y * h) * (1 - (1 - u) ** 2); c.strokeStyle = r.f; c.lineWidth = 3; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(r.x * b, y); c.lineTo(r.x * b, y + 34 * (1 - u) + 4); c.stroke(); } else if (!r.an) { r.an = true; ton.spiel([[110 + Z() * 60, 0, 0.28]], 'triangle', 0.1); const n = 78; for (let i = 0; i < n; i++) { const w = (i / n) * 6.283, v = (i % 3 ? 1 : 0.55) * Math.min(b, h) * (0.42 + Z() * 0.1); l.push({ x: r.x * b, y: r.y * h, vx: Math.cos(w) * v, vy: Math.sin(w) * v, l: 1, f: i % 3 ? r.f : '#fff6d8' }); } }
      }
      for (const p of l) { if (p.l <= 0) continue; p.l -= dt * 0.62; const z = Math.exp(-dt * 1.9); p.vx *= z; p.vy = p.vy * z + 70 * dt; const x = p.x, y = p.y; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = Math.max(0, p.l) * (p.l < 0.4 ? 0.5 + Z() * 0.5 : 1); c.strokeStyle = p.f; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - p.vx * 0.045, y - p.vy * 0.045); c.lineTo(p.x, p.y); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
    });
  },
  scheine() {
    const s = document.createElement('canvas'), q = s.getContext('2d'); s.width = 240; s.height = 124; let l;
    q.fillStyle = '#0f7a45'; q.fillRect(0, 0, 240, 124); q.strokeStyle = '#c9f2d6'; q.lineWidth = 3; q.strokeRect(8, 8, 224, 108); q.lineWidth = 1; for (let i = 0; i < 26; i++) { q.globalAlpha = 0.35; q.beginPath(); q.ellipse(120, 62, 20 + i * 4, 62 - i * 2, 0, 0, 7); q.stroke(); } q.globalAlpha = 1; q.fillStyle = '#e6fbec'; q.beginPath(); q.ellipse(120, 62, 32, 40, 0, 0, 7); q.fill(); q.fillStyle = '#0f7a45'; q.font = '700 52px Geist, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('0', 120, 65); q.fillStyle = '#e6fbec'; q.font = '700 22px Geist, sans-serif'; for (const [x, y] of [[34, 28], [206, 28], [34, 98], [206, 98]]) q.fillText('100', x, y);
    buehne(5.2, (c, b, h, t, dt) => { l ||= Array.from({ length: 38 }, () => ({ x: Z() * b, y: -60 - Z() * h * 0.9, v: 150 + Z() * 150, w: Z() * 7, g: 0.32 + Z() * 0.3 })); for (const p of l) { p.y += p.v * dt; const n = t * 2.6 + p.w; c.save(); c.translate(p.x + Math.sin(n) * 50, p.y); c.rotate(Math.sin(n) * 0.6); c.scale(p.g, p.g * (0.3 + 0.7 * Math.abs(Math.cos(n * 1.3)))); c.globalAlpha = Math.min(1, 5.2 - t); c.drawImage(s, -120, -62); c.restore(); } });
  },
};
export const jubel = (art) => { if (!ruhig()) (ART[art] || muenzen)(); };
