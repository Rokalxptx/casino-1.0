// Bewegung der Automatenwalzen: kurz zurückziehen, Vollgas mit Unschärfe, dann mit Schwung einrasten.
import { dauer, lauf, ruhig, ton } from './ui.js';
/** band zeigt viermal dieselben 20 Symbole. lage(s) ist die Verschiebung, bei der Stopp s in der Mitte steht. */
export const lage = (s) => `translate3d(0, ${-((s - 1) / 80) * 100}%, 0)`;
export function drehe(band, von, nach, ms, spannung = false) {
  if (ruhig()) { band.style.transform = lage(20 + nach); return Promise.resolve(); }
  const T = dauer(ms) / 1000, weit = Math.max(1, Math.round((T * 26) / 20)) * 20 + ((((von - nach) % 20) + 20) % 20);
  return new Promise((ok) => lauf((t) => {
    const u = Math.min(1, t / T); let x;
    // x: zurückgelegter Weg in Symbolen, die letzten 14 % gehören dem Nachfedern.
    if (u < 0.86) { const v = u / 0.86, a = 0.16; x = weit * (v < a ? (v * v) / (2 * a) / (1 - a / 2) : (v - a / 2) / (1 - a / 2)); if (spannung) x = weit * (1 - (1 - v) ** 1.9); } else { const v = (u - 0.86) / 0.14; x = weit + Math.sin(v * Math.PI * 1.5) * 0.34 * (1 - v) ** 1.6; }
    if (t < 0.12) x -= Math.sin((t / 0.12) * Math.PI) * 0.12;
    const p = von - x; band.style.transform = lage(20 + (((p % 20) + 20) % 20));
    band.classList.toggle('saust', u > 0.06 && u < (spannung ? 0.5 : 0.84));
    if (u >= 1) { band.style.transform = lage(20 + nach); band.classList.remove('saust'); ok(); return false; }
    if (u >= 0.86 && !band._klack) { band._klack = true; ton.spiel([[190, 0, 0.07], [95, 0, 0.1]], 'square', 0.05); }
    return true;
  })).finally(() => { band._klack = false; });
}
