// Lässt 3D-Würfel ins Bild rollen, sodass am Ende genau die gezogenen Zahlen oben liegen.
import { dauer, ton } from '../ui.js';
import { klemme } from './buehne.js';

// Aufpraller mit Beginn, Dauer und Höhe, jeder flacher als der davor.
const HUEPF = [[0, 0.3, 4.4], [0.3, 0.27, 1.7], [0.57, 0.19, 0.62], [0.76, 0.12, 0.16]];
/** orte: Ruheplätze [x, z]; von(i): Startpunkt [x, z]; wand: z-Wert, an dem die Würfel zurückprallen. */
export async function wuerfelwurf(b, gruppen, werte, { orte, von, wand, hoehe = 0.62 }) {
  const T = b.T, hoch = new T.Vector3(0, 1, 0), q = new T.Quaternion(), f = dauer(1000) / 1000;
  const lauf = gruppen.map((g, i) => {
    const ziel = new T.Quaternion().setFromAxisAngle(hoch, Math.random() * 6.28).multiply(b.M.wuerfelLage(werte[i]));
    const a = von(i), z = [orte[i][0] + (Math.random() - 0.5) * 0.5, orte[i][1] + (Math.random() - 0.5) * 0.5];
    const achse = wand == null ? new T.Vector3(0.35 + Math.random() * 0.4, 0.2, -1) : new T.Vector3(1, 0.25, 0.3 + Math.random() * 0.4);
    return { g, ziel, a, z, w: wand == null ? null : [a[0] * 0.35 + z[0] * 0.65, wand], achse: achse.normalize(), dreh: 13 + Math.random() * 5, ab: i * 0.09, T: 1.75 + i * 0.12, sp: 0, an: false };
  });
  const misch = (p, r, e) => [p[0] + (r[0] - p[0]) * e, p[1] + (r[1] - p[1]) * e], K = 0.6;
  await b.spiele((t) => {
    let fertig = true;
    for (const l of lauf) {
      const u = klemme((t - l.ab) / (l.T * f)); if (u < 1) fertig = false;
      const e = 1 - (1 - u) ** 2.1; let y = 0;
      for (const [s, d, h] of HUEPF) if (u >= s && u < s + d) { const x = (u - s) / d; y = s === 0 ? h * (1 - x * x) : 4 * h * x * (1 - x); }
      HUEPF.forEach(([s], n) => { if (n && u >= s && l.sp < n) { l.sp = n; ton.spiel([[420 - n * 60 + Math.random() * 90, 0, 0.05], [900, 0, 0.03]], 'triangle', 0.09 / n); } });
      if (l.w && !l.an && e >= K) { l.an = true; ton.spiel([[150, 0, 0.09], [320, 0.01, 0.04]], 'triangle', 0.09); }
      const rest = (1 - u) ** 1.6 * l.dreh; q.setFromAxisAngle(l.achse, rest);
      l.g.quaternion.copy(q).multiply(l.ziel);
      const schraeg = Math.min(1, rest * 1.4) * 0.42; // auf der Kante liegt die Mitte höher
      const [x, z] = !l.w ? misch(l.a, l.z, e) : e < K ? misch(l.a, l.w, e / K) : misch(l.w, l.z, (e - K) / (1 - K));
      l.g.position.set(x, hoehe + schraeg * Math.abs(Math.sin(rest * 2)) + y, z);
    }
    return !fertig;
  });
}
