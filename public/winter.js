// Im Winter schneit es in der Lobby, und die Null im Logo trägt eine Mütze.
import { flaeche, lauf, roh, ruhig } from './ui.js';
const d = new Date(), M = d.getMonth(), T = d.getDate();
export const winter = (M === 11) || (M === 0 && T <= 6);
export const MUETZE = roh(winter ? '<g class="muetze"><path d="M9.500 11.500C11 4.500 17 1 23 2.500c4 1 7 4.500 8.500 9-3-1.800-5-2.200-6.500-1.700l2 3.200c-5-2.200-11-2.400-17.500-1.500z"/><path class="fell" d="M9.300 13.200c5.500-1.800 12-1.600 17.800.600"/><circle cx="32" cy="13" r="2.600"/></g>' : '');
export function schnee(el) {
  if (!winter || ruhig()) return () => {};
  const cv = document.createElement('canvas'); cv.className = 'schnee'; cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
  const f = flaeche(cv), l = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() ** 3 * 3.2, w: Math.random() * 7 }));
  const stopp = lauf((t, dt) => { if (!cv.isConnected) return false; const { c, b, h } = f; if (!b || scrollY > h) return true; c.clearRect(0, 0, b, h); c.fillStyle = '#dfe9ff'; for (const p of l) { p.y += (dt * (18 + p.r * 15)) / h; p.x += (Math.sin(t * 0.7 + p.w) * 9 * dt) / b; if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); } c.globalAlpha = 0.2 + p.r * 0.14; c.beginPath(); c.arc(p.x * b, p.y * h, p.r, 0, 7); c.fill(); } c.globalAlpha = 1; });
  return () => { stopp(); f.ende(); };
}
