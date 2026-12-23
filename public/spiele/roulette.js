import { $, $$, bau, bild, html, dauer, geld, komma, ton, warte, zahl } from '../ui.js';
import { KESSEL, ROT, ROULETTE } from '../odds.js';
import { buehne3d, klemme } from '../drei/buehne.js';
import { kugelFarbe } from '../design.js';

const AUSSEN = [['tief', '1–18'], ['gerade', 'Gerade'], ['rot', 'Rot'], ['schwarz', 'Schwarz'], ['ungerade', 'Ungerade'], ['hoch', '19–36']];
const CHIPS = [10, 100, 500, 1000, 5000, 25000];
export const kurz = (c) => (c >= 1e8 ? komma(c / 1e8).replace(/,00$/, '') + 'M' : c >= 1e5 ? String(+(c / 1e5).toFixed(1)).replace('.', ',') + 'k' : zahl(c / 100));
const TAU = Math.PI * 2;

/* Höhe der Lauffläche je Abstand zur Mitte, passend zum Modell in drei/modelle.js. */
const PROFIL = [[2.3, -0.24], [2.9, -0.26], [2.96, 0], [3.56, 0.1], [3.62, 0.1], [4.36, 0.56], [4.72, 0.58], [4.88, 0.72]];
function boden(r) { for (let i = 1; i < PROFIL.length; i++) if (r <= PROFIL[i][0]) { const [a, b] = PROFIL[i - 1], [c, d] = PROFIL[i]; return b + ((r - a) / (c - a)) * (d - b); } return 0.72; }

/** Rechnet den ganzen Lauf der Kugel vorher aus, rückwärts vom gezogenen Fach. Zeit in Sekunden. */
function plan(fach, T) {
  const fall = T * 0.66, N = Math.ceil(T * 240), v = new Float32Array(N + 1), weg = new Float32Array(N + 1);
  const w1 = 2.5 + Math.random() * 0.5, w0 = 11.5;
  for (let i = 0; i <= N; i++) { const t = (i / N) * T; v[i] = t < fall ? w1 + (w0 - w1) * (1 - t / fall) ** 1.35 : w1 * Math.max(0, 1 - (t - fall) / (T - fall) / 0.86) ** 1.7; }
  for (let i = N - 1; i >= 0; i--) weg[i] = weg[i + 1] + ((v[i] + v[i + 1]) / 2) * (T / N);
  const ziel = -(fach / 37) * TAU, spruenge = [[0, 0.2, 0.1], [0.2, 0.3, 0.42], [0.5, 0.2, 0.2], [0.7, 0.12, 0.09], [0.82, 0.07, 0.035]];
  return (t) => {
    const i = Math.min(N, Math.max(0, (t / T) * N)), u = klemme((t - fall) / (T - fall));
    let r = 4.68 - 0.05 * klemme(t / fall), h = 0;
    if (u > 0) {
      // Von der Rampe nach innen, einmal am Kranz abprallen, dann im Fach auspendeln.
      const a = klemme(u / 0.2); r = 4.63 + (3.0 - 4.63) * a * a;
      if (u > 0.2) r = 2.62 + 0.38 * (1 - klemme((u - 0.2) / 0.5)) * Math.abs(Math.cos((u - 0.2) * 11));
      for (const [s, d, hoch] of spruenge) if (u >= s && u < s + d) { const x = (u - s) / d; h = 4 * hoch * x * (1 - x); }
    }
    return { w: ziel + weg[Math.round(i)], r, y: boden(r) + 0.135 + h, u };
  };
}

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 100, dreht = false, b = null, kessel, weg = false, still = 0;
  const zahlFeld = (n) => html`<button class="z ${ROT.has(n) ? 'rot' : 'schwarz'}" data-k="n${n}" style="--s:${Math.ceil(n / 3)};--z:${3 - ((n - 1) % 3)}" aria-label="${n}, ${ROT.has(n) ? 'rot' : 'schwarz'}">${n}</button>`;
  el.append(bau(html`<div class="tisch">
    <div class="buehne">
      <div class="kesselplatz">${bild('spiel/roulette', 'Roulettekessel')}<output class="zahl" hidden></output></div>
      <ol class="verlauf" aria-label="Letzte Zahlen"></ol>
      <div class="tableau">
        <button class="z null" data-k="n0">0</button>
        ${Array.from({ length: 36 }, (_, i) => zahlFeld(i + 1))}
        ${[3, 2, 1].map((k) => html`<button class="z kol" data-k="k${k}" style="--z:${4 - k}" aria-label="Kolonne ${k}">3,08×</button>`)}
        ${[1, 2, 3].map((d) => html`<button class="z dtz" data-k="d${d}" style="--d:${d}">${d}. Dutzend</button>`)}
        ${AUSSEN.map(([k, t], i) => html`<button class="z aus ${k}" data-k="${k}" style="--a1:${i}">${t}</button>`)}
      </div>
    </div>
    <div class="pult">
      <div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <p class="info">Chip wählen, Felder antippen, drehen.</p>
      <div class="knoepfe">
        <button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="leer">Abräumen</button>
        <button class="leise" data-t="nochmal">Letzte Wette</button><button class="leise" data-t="doppelt">Verdoppeln</button>
        <button class="haupt" data-t="dreh">Drehen</button>
      </div>
    </div></div>`));
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0);
  function zeige() {
    $$('.z', el).forEach((f) => {
      const c = wetten[f.dataset.k], j = $('.jeton', f);
      if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else f.append(bau(html`<span class="jeton">${kurz(c)}</span>`));
    });
    $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip));
    const s = summe();
    $('[data-t=dreh]', el).textContent = s ? `${geld(s)} setzen und drehen` : 'Drehen';
    $('[data-t=dreh]', el).disabled = !s || dreht;
    $('[data-t=nochmal]', el).disabled = dreht || !summe(letzte);
    for (const t of ['zurueck', 'leer', 'doppelt']) $(`[data-t=${t}]`, el).disabled = dreht || (!s && t !== 'zurueck') || (t === 'zurueck' && !verlauf.length);
  }
  const kugeln = (l) => { $('.verlauf', el).innerHTML = l.map((n) => html`<li class="${n === 0 ? 'null' : ROT.has(n) ? 'rot' : 'schwarz'}">${n}</li>`).join(''); };

  /* 3D-Kessel: dreht im Leerlauf langsam weiter, die letzte Kugel liegt im Fach. */
  let ruhelage = { w: 0, r: 4.68, y: boden(4.68) + 0.135 };
  function kugel(p, rotor) { const a = p.w + rotor; kessel.kugel.position.set(Math.sin(a) * p.r, p.y, Math.cos(a) * p.r); kessel.kugel.rotation.set(a * 7, a * 3, 0); }
  function leerlauf() {
    if (!b || weg || dreht) return;
    const n = ++still; let vor = 0;
    b.spiele((t, dt) => { if (n !== still || weg) return false; vor = Math.min(0.35, vor + dt); kessel.rotor.rotation.y += dt * vor; kugel(ruhelage, ruhelage.r > 4 ? 0 : kessel.rotor.rotation.y); return t < 25; });
  }
  buehne3d($('.kesselplatz', el), { fov: 27, von: [0, 14.2, 14.6], ziel: [0, -0.1, 0.35], weite: 12.4 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; kessel = b.M.roulette(); { const f = kugelFarbe(Math.floor(Math.random() * 8)), m = kessel.kugel.material; if (f) { m.color.set(f); m.emissive.set(f); m.emissiveIntensity = 0.35; } } b.szene.add(kessel); $('.kesselplatz img', el).hidden = true; kugel(ruhelage, 0); b.zeichne(); leerlauf();
  });
  async function rolle(nr) {
    if (!b) return warte(dauer(1200));
    const T = dauer(8200) / 1000, p = plan(KESSEL.indexOf(nr), T), r0 = kessel.rotor.rotation.y % TAU;
    let tick = 0, altU = 0; still++;
    await b.spiele((t) => {
      const q = p(Math.min(t, T)), rotor = r0 + 1.15 * t - 0.03 * t * t;
      kessel.rotor.rotation.y = rotor; kugel(q, rotor);
      // Die Kugel klackert über die Stege, je langsamer, desto einzelner.
      if (q.u === 0) { const k = Math.floor((q.w / TAU) * 12); if (k !== tick) { tick = k; ton.spiel([[1500 + Math.random() * 300, 0, 0.018]], 'sine', 0.012); } } else for (const s of [0.2, 0.5, 0.7, 0.82, 0.89]) if (altU < s && q.u >= s) ton.spiel([[2300 - s * 900, 0, 0.035], [3100, 0, 0.02]], 'triangle', 0.06 * (1.1 - s));
      altU = q.u;
      const nah = klemme((t - T * 0.6) / (T * 0.4)), s = nah * nah * (3 - 2 * nah);
      b.nah = 1 - 0.3 * s; b.ziel.set(kessel.kugel.position.x * 0.42 * s, 0.1, 0.35 + kessel.kugel.position.z * 0.42 * s);
      return t < T;
    });
    if (weg) return;
    ruhelage = p(T);
    // Kamera fährt zurück, während der Kessel ausläuft.
    const z = b.ziel.clone(), v = 1.15 - 0.06 * T, n = ++still;
    b.spiele((t, dt) => { if (n !== still || weg) return false; const s = klemme((t - 1) / 1.4), g = s * s * (3 - 2 * s); kessel.rotor.rotation.y += dt * Math.max(0.35, v - t * 0.12); kugel(ruhelage, kessel.rotor.rotation.y); b.nah = 0.7 + 0.3 * g; b.ziel.lerpVectors(z, new b.T.Vector3(0, 0.1, 0.35), g); if (t > 2.5) { setTimeout(leerlauf); return false; } return true; });
  }
  async function dreh() {
    dreht = true; zeige();
    $$('.treffer', el).forEach((x) => x.classList.remove('treffer'));
    $('.zahl', el).hidden = true;
    const w = { ...wetten }, r = await ctx.zug('roulette', { wetten: w }, summe());
    if (!r) { dreht = false; return zeige(); }
    letzte = w;
    if (innerWidth < 1080) $('.kesselplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    await rolle(r.zahl);
    if (weg) return;
    const z = $('.zahl', el);
    z.textContent = r.zahl; z.className = 'zahl ' + (r.zahl === 0 ? 'null' : ROT.has(r.zahl) ? 'rot' : 'schwarz'); z.hidden = false;
    $$('.z', el).forEach((x) => x.classList.toggle('treffer', ROULETTE[x.dataset.k].includes(r.zahl)));
    kugeln(ctx.ich.kugel);
    wetten = {}; verlauf = []; dreht = false;
    ctx.fertig(r, `${r.zahl} ${r.zahl === 0 ? 'Zero' : ROT.has(r.zahl) ? 'Rot' : 'Schwarz'}`);
    zeige();
  }
  el.onclick = (e) => {
    const x = e.target.closest('button');
    if (!x || dreht) return;
    const lege = (neu) => { if (summe(neu) > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.'); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); }
    else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; }
    else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {};
    else if (x.dataset.t === 'nochmal') lege({ ...letzte });
    else if (x.dataset.t === 'doppelt') lege(Object.fromEntries(Object.entries(wetten).map(([k, c]) => [k, c * 2])));
    else if (x.dataset.t === 'dreh') return dreh();
    zeige();
  };
  kugeln(ctx.ich.kugel); zeige();
  return { ende() { weg = true; b?.ende(); } };
}
