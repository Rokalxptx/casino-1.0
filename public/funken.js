// Funken über einer Bühne: Splitter, Glut und Federn auf einer durchsichtigen Leinwand.
import { flaeche, lauf, ruhig } from './ui.js';

export function funken(el, { glut = 0, farbe = '#ff7a1f' } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'funken'; cv.setAttribute('aria-hidden', 'true'); el.append(cv);
  const f = flaeche(cv), l = []; let stopp = null, menge = glut, vorrat = 0;
  const an = () => { if (!stopp && !ruhig()) stopp = lauf(schritt); };
  function schritt(_, dt) {
    const { c, b, h } = f;
    if (!cv.isConnected) { stopp = null; f.ende(); return false; }
    c.clearRect(0, 0, b, h); c.globalCompositeOperation = 'lighter';
    if (menge && b) { vorrat += menge * dt; while (vorrat > 1) { vorrat--; l.push({ x: Math.random() * b, y: h + 6, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 90, g: -8, r: 0.8 + Math.random() * 1.8, t: 0, T: 2.5 + Math.random() * 2.5, f: farbe, w: Math.random() * 6 }); } }
    for (let i = l.length - 1; i >= 0; i--) {
      const p = l[i]; p.t += dt;
      if (p.t >= p.T) { l[i] = l.at(-1); l.pop(); continue; }
      p.vy += p.g * dt; p.vx *= 1 - dt * (p.z ?? 0.6); p.x += p.vx * dt + (p.w ? Math.sin(p.t * 3 + p.w) * 14 * dt : 0); p.y += p.vy * dt;
      const u = 1 - p.t / p.T; c.globalAlpha = Math.min(1, u * 1.8); c.fillStyle = p.f;
      if (p.feder) { c.globalCompositeOperation = 'source-over'; c.save(); c.translate(p.x, p.y); c.rotate(p.t * p.feder + Math.sin(p.t * 4)); c.beginPath(); c.ellipse(0, 0, p.r * 2.6, p.r, 0, 0, 7); c.fill(); c.restore(); c.globalCompositeOperation = 'lighter'; continue; }
      if (p.split) { c.save(); c.translate(p.x, p.y); c.rotate(p.t * p.split); c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r); c.restore(); continue; }
      c.beginPath(); c.arc(p.x, p.y, p.r * (0.4 + u * 0.6), 0, 7); c.fill(); c.globalAlpha *= 0.22; c.beginPath(); c.arc(p.x, p.y, p.r * 3.2, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    if (!l.length && !menge) { stopp = null; return false; }
  }
  if (menge) an();
  return {
    /** Splitter an einer Stelle, in Bildpunkten innerhalb von el. */
    knall(x, y, f_, n = 16, kraft = 220) { if (ruhig() || l.length > 900) return; for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, v = kraft * (0.25 + Math.random()); l.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - kraft * 0.3, g: 520, r: 1.4 + Math.random() * 3.2, t: 0, T: 0.45 + Math.random() * 0.55, f: Math.random() < 0.25 ? '#fff' : f_, split: Math.random() < 0.6 ? 8 : 0 }); } an(); },
    federn(x, y, n = 34) { if (ruhig()) return; for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, v = 60 + Math.random() * 330; l.push({ x, y, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 140, g: 95, z: 2.4, r: 2 + Math.random() * 4, t: 0, T: 1.6 + Math.random() * 1.6, f: '#fff', feder: (Math.random() - 0.5) * 9, w: Math.random() * 6 }); } an(); },
    glut(n, f_) { menge = n; if (f_) farbe = f_; an(); },
    ende() { stopp?.(); f.ende(); cv.remove(); },
  };
}
/** Mitte von x, gemessen in el. */
export const mitte = (x, el) => { const a = x.getBoundingClientRect(), b = el.getBoundingClientRect(); return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top]; };
