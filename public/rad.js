// Das Glücksrad auf der Startseite: echtes 3D-Rad mit Stiften, Zunge und Lauflicht.
import { WHEEL } from './odds.js';
import { $, dauer, ruhig, ton, warte } from './ui.js';
import { buehne3d, klemme } from './drei/buehne.js';

/** n Felder, modell baut das Rad, dauerMs und runden bestimmen den Schwung. */
export function gluecksrad(el, { n: felder = WHEEL.length, modell = (M) => M.gluecksrad(), weite = 11.6, runden = 6, dauerMs = 7200, kulisse } = {}) {
  const TAU = Math.PI * 2, feld = TAU / felder;
  let b = null, rad, weg = false, w = 0.18, alt = 0, zunge = 0, treffer = -1, sichtbar = true;
  const o = { dreht: false, drehe, ende() { weg = true; io.disconnect(); b?.ende(); } };
  const io = new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) ruhe(); });
  /** Stellt Rad, Zunge und Lichter für den Winkel w. */
  function stelle(t, dt) {
    rad.scheibe.rotation.z = w;
    // Ein Stift schiebt die Zunge zur Seite, danach federt sie zurück.
    const p = (((w / feld - 0.5) % 1) + 1) % 1, fach = Math.floor(w / feld - 0.5);
    const druck = p < 0.32 ? 0.5 * (1 - p / 0.32) : 0;
    if (fach !== alt) { alt = fach; if (o.dreht) ton.tick(); }
    zunge += (Math.max(druck, 0) - zunge) * Math.min(1, dt * (druck > zunge ? 60 : 16)); rad.zunge.rotation.z = -zunge;
    rad.licht.forEach((l, i) => { l.material.emissiveIntensity = treffer >= 0 ? (Math.floor(t * 6) % 2 ? 3.2 : 0.5) : 0.7 + 2.4 * Math.max(0, Math.cos(((i / rad.licht.length) - t * (o.dreht ? 1.4 : 0.3)) * TAU)) ** 3; });
  }
  let steht = 0;
  function ruhe() {
    if (!b || weg || o.dreht || ruhig() || document.hidden) return;
    const n = ++steht;
    b.spiele((t, dt) => { if (n !== steht || o.dreht || !sichtbar) return false; stelle(t, dt); rad.rotation.y = -0.28 + Math.sin(t * 0.5) * 0.07; }, true);
  }
  buehne3d(el, { fov: 24, von: [0, 0.6, 27], ziel: [0, 0.2, 0], weite }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; rad = modell(b.M); rad.rotation.y = -0.28; b.szene.add(rad); kulisse?.(b);
    b.licht.position.set(7, 11, 9); b.licht.intensity = 1.9;
    const im = $('img', el); if (im) im.hidden = true; stelle(0, 0.05); b.zeichne(); io.observe(el);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ruhe(); });
  async function drehe(nr) {
    o.dreht = true; treffer = -1; steht++;
    if (!b) { await warte(dauer(900)); o.dreht = false; return; }
    // Feld nr steht oben, wenn das Rad um nr Felder zurückgedreht ist. Gedreht wird im Uhrzeigersinn.
    const von = w, rest = ((((von - nr * feld) % TAU) + TAU) % TAU), weit = rest + TAU * runden + (Math.random() - 0.5) * feld * 0.78, T = dauer(dauerMs) / 1000;
    const y0 = rad.rotation.y;
    await b.spiele((t, dt) => {
      const x = klemme(t / T), zug = 0.12 * Math.sin(Math.min(1, t / 0.45) * Math.PI);
      // Kurz ausholen, dann Schwung mit Reibung: am Ende kriecht es über die letzten Stifte.
      const u = klemme((t - 0.3) / (T - 0.3));
      w = von + zug * (1 - u) - weit * (1 - (1 - u) ** 3.4);
      stelle(t, dt); rad.rotation.y = y0 * (1 - Math.sin(x * Math.PI) * 0.8); b.nah = 1 - 0.13 * Math.sin(klemme((x - 0.55) / 0.45) * Math.PI / 2);
      return x < 1;
    });
    if (weg) return;
    treffer = nr; o.dreht = false;
    const n = ++steht, nah = b.nah;
    b.spiele((t, dt) => { if (n !== steht) return false; b.nah = nah + (1 - nah) * klemme((t - 1.2) / 1.2); stelle(t, dt); if (t > 2.8) { treffer = -1; b.nah = 1; setTimeout(ruhe); return false; } return true; });
  }
  return o;
}
