// Geworfene 3D-Münze, benutzt vom Münzwurf und vom Duell.
import { $, dauer, ton, warte } from '../ui.js';
import { buehne3d, klemme } from './buehne.js';
import * as raeume from './raeume.js';

/** platz enthält ein Standbild für Geräte ohne WebGL, kulisse ist 'schatzkammer' oder 'arena'. Gibt { wirf(seite), ende() } zurück. */
export function muenzwurf(platz, kulisse) {
  // lage: Drehung der Münze um ihre Querachse, 0 = Krone oben, Pi = Null oben
  let lage = 0, b = null, m, weg = false;
  const stelle = (y, w, kipp = 0) => { m.position.y = 0.13 * 1.15 + y; m.rotation.set(-Math.PI / 2 + w, 0, kipp); };
  buehne3d(platz, { fov: 27, von: [0, 6.9, 11.6], ziel: [0, 1.25, -0.2], weite: 6.7 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; m = b.M.muenze(); m.scale.setScalar(1.15); m.rotation.order = 'YXZ'; b.szene.add(m); raeume[kulisse](b); platz.closest('.buehne').classList.add('mit3d'); $('img', platz).hidden = true; stelle(0, lage); b.zeichne(); b.leerlauf();
  });
  return {
    async wirf(seite) {
      const ziel = seite === 'kopf' ? 0 : Math.PI;
      ton.spiel([[2100, 0, 0.25], [3150, 0, 0.35]], 'sine', 0.05); ton.zisch(0.5);
      if (!b) { await warte(dauer(700)); lage = ziel; return; }
      const T = dauer(1500) / 1000, von = lage, weit = ziel - von + Math.PI * 2 * 7, dreh = (Math.random() - 0.5) * 1.6;
      let klang = 0;
      await b.spiele((t) => {
        const u = t / T;
        if (u < 1) { stelle(4 * 4.3 * u * (1 - u), von + weit * u, dreh * u); m.rotation.y = Math.sin(u * 5) * 0.16; b.ziel.y = 1.25 + 0.9 * Math.sin(u * Math.PI); return true; }
        // Aufschlag: zwei kleine Hüpfer, dabei taumelt sie aus.
        const v = klemme((t - T) / 0.95), p = v < 0.36 ? v / 0.36 : v < 0.6 ? (v - 0.36) / 0.24 : 1, h = v < 0.36 ? 0.62 : 0.16;
        for (const [n, s] of [[1, 0], [2, 0.36], [3, 0.6]]) if (v >= s && klang < n) { klang = n; ton.spiel([[2600 + n * 240, 0, 0.12 / n], [4100, 0, 0.08]], 'sine', 0.06 / n); }
        const taumel = (1 - v) ** 2 * 0.34, a = v * 26;
        stelle(4 * h * p * (1 - p) + taumel * 1.1, ziel + Math.cos(a) * taumel, dreh); m.rotation.y = Math.sin(a) * taumel; b.ziel.y = 1.25;
        return v < 1;
      });
      lage = ziel; b.jubel = true; setTimeout(() => { b.jubel = false; }, 2600);
    },
    ende() { weg = true; b?.ende(); },
  };
}
