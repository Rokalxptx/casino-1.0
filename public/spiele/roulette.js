import { $, $$, avatar, bau, bild, html, dauer, geld, komma, merke, plus, ton, warte, zahl } from '../ui.js';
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
  // Gemeinsamer Tisch: offen = eigene Chips, die der Server noch nicht kennt; ziel = Annahmeschluss
  let alle = !!ctx.ich.tisch.e.length || merke('tisch') === 'alle', offen = false, schickt = false, sendezeit = 0, ziel = 0;
  const mein = () => ctx.ich.tisch.e.find((x) => x.id === ctx.ich.id);
  const zahlFeld = (n) => html`<button class="z ${ROT.has(n) ? 'rot' : 'schwarz'}" data-k="n${n}" style="--s:${Math.ceil(n / 3)};--z:${3 - ((n - 1) % 3)}" aria-label="${n}, ${ROT.has(n) ? 'rot' : 'schwarz'}">${n}</button>`;
  el.append(bau(html`<div class="tisch">
    <div class="buehne">
      <div class="kesselplatz">${bild('spiel/roulette', 'Roulettekessel')}<output class="zahl" hidden></output></div>
      <ol class="verlauf" aria-label="Letzte Zahlen"></ol>
      <p class="uhr" hidden><b></b><i></i></p>
      <div class="tableau">
        <button class="z null" data-k="n0">0</button>
        ${Array.from({ length: 36 }, (_, i) => zahlFeld(i + 1))}
        ${[3, 2, 1].map((k) => html`<button class="z kol" data-k="k${k}" style="--z:${4 - k}" aria-label="Kolonne ${k}">3,08×</button>`)}
        ${[1, 2, 3].map((d) => html`<button class="z dtz" data-k="d${d}" style="--d:${d}">${d}. Dutzend</button>`)}
        ${AUSSEN.map(([k, t], i) => html`<button class="z aus ${k}" data-k="${k}" style="--a1:${i}">${t}</button>`)}
      </div>
    </div>
    <div class="pult">
      <div class="wahl tischwahl" role="radiogroup" aria-label="Tisch"><button role="radio" data-m="">Allein</button><button role="radio" data-m="alle">Mit allen <i></i></button></div>
      <section class="runde" hidden><ol class="leute"></ol></section>
      <div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <p class="info">Chip wählen, Felder antippen, drehen.</p>
      <div class="knoepfe">
        <button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="leer">Abräumen</button>
        <button class="leise" data-t="nochmal">Letzte Wette</button><button class="leise" data-t="doppelt">Verdoppeln</button>
        <button class="haupt" data-t="dreh">Drehen</button>
      </div>
    </div></div>`));
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0);
  /** Tisch für alle: Uhr, Mitspieler und deren Chips auf den Feldern. */
  function zeigeTisch() {
    const t = ctx.ich.tisch, n = t.e.length;
    $$('.tischwahl button', el).forEach((x) => { x.setAttribute('aria-checked', (x.dataset.m === 'alle') === alle); x.disabled = dreht; });
    $('.tischwahl i', el).textContent = n || ''; $('.runde', el).hidden = $('.uhr', el).hidden = !alle; $$('.fremd', el).forEach((x) => x.remove());
    if (!alle || dreht) return;
    if (!offen && !schickt) { wetten = { ...mein()?.w }; if (!mein()) verlauf = []; }
    ziel = t.rest == null ? 0 : performance.now() + t.rest;
    $('.leute', el).innerHTML = n ? t.e.map((x) => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''}">${avatar(x)}<span><b>${x.name}</b><small>${x.bereit ? 'bereit' : 'setzt noch'}</small></span><em>${geld(x.cent)}</em></li>`).join('') : '<li class="leer">Noch keiner am Tisch. Der erste Chip startet die Uhr.</li>';
    fremde(t.e); tick();
  }
  function fremde(l) {
    const f = {}; for (const x of l) if (x.id !== ctx.ich.id) for (const k in x.w) (f[k] ||= []).push(x);
    for (const k in f) $(`.z[data-k="${k}"]`, el)?.append(bau(html`<span class="fremd" title="${f[k].map((x) => `${x.name}: ${geld(x.w[k])}`).join(', ')}">${f[k].slice(0, 3).map(avatar)}${f[k].length > 3 ? html`<b>+${f[k].length - 3}</b>` : ''}</span>`));
  }
  const rest = () => (ziel ? Math.max(0, ziel - performance.now()) : Infinity);
  function tick() {
    if (!alle || dreht) return;
    const r = rest(), s = Math.ceil(r / 1000), b = $('.uhr b', el), alt = b.textContent;
    b.textContent = r === Infinity ? 'Wartet auf den ersten Chip' : s ? `Noch ${s} s zum Setzen` : 'Nichts geht mehr';
    $('.uhr', el).style.setProperty('--u', r === Infinity ? 0 : Math.min(1, r / 20000)); $('.uhr', el).classList.toggle('eilig', s <= 5);
    if (s && s <= 5 && alt !== b.textContent) ton.tick();
  }
  const uhr = setInterval(tick, 200);
  /** Schickt den eigenen Stand gesammelt an den Tisch, kurz nach dem letzten Chip. */
  function sende() { offen = true; clearTimeout(sendezeit); sendezeit = setTimeout(schicke, 220); }
  async function schicke() {
    clearTimeout(sendezeit); if (!offen || schickt || dreht || weg) return;
    offen = false; schickt = true;
    const r = await ctx.zug('tisch.setz', { wetten: { ...wetten }, nr: ctx.ich.tisch.nr }); schickt = false; if (weg) return;
    if (!r) offen = false; if (!dreht) { ctx.zeigeGeld(); zeige(); } if (offen) return schicke();
  }
  async function bereit() {
    while (offen || schickt) { await schicke(); await warte(40); }
    if (!mein() || dreht) return;
    const r = await ctx.zug('tisch.bereit', { nr: ctx.ich.tisch.nr }); if (weg || dreht || r?.gezogen) return;
    if (r) ton.chip(); ctx.zeigeGeld(); zeige();
  }
  /** Eine Kugel für alle: Der Server hat die Zahl gezogen, jeder sieht dieselbe. */
  async function runde(r) {
    if (dreht) return;
    dreht = true; clearTimeout(sendezeit); offen = false; if (r.mein) { wetten = { ...r.teile.find((x) => x.id === ctx.ich.id).w }; letzte = wetten; } else wetten = {};
    zeige(); fremde(r.teile); $('.uhr b', el).textContent = 'Nichts geht mehr'; $('.uhr', el).style.setProperty('--u', 0); $('.uhr', el).classList.remove('eilig');
    $('.leute', el).innerHTML = r.teile.map((x) => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''}">${avatar(x)}<span><b>${x.name}</b><small>zittert</small></span><em>${geld(x.cent)}</em></li>`).join('');
    await rolleAn(r.zahl); if (weg) return;
    kugeln(ctx.ich.tisch.kugeln[0] === r.zahl ? ctx.ich.tisch.kugeln : [r.zahl, ...ctx.ich.tisch.kugeln]);
    $('.uhr b', el).textContent = `${r.zahl} ${farbe(r.zahl)}`;
    $('.leute', el).innerHTML = [...r.teile].sort((a, b) => b.zurueck - b.cent - a.zurueck + a.cent).map((x) => { const n = x.zurueck - x.cent; return html`<li class="${x.id === ctx.ich.id ? 'ich' : ''} ${n > 0 ? 'sieger' : ''}">${avatar(x)}<span><b>${x.name}</b><small>${n > 0 ? 'gewinnt' : n ? 'verliert' : 'kommt raus'}</small></span><em class="${n > 0 ? 'plus' : n ? 'minus' : ''}">${plus(n)}</em></li>`; }).join('');
    if (r.mein) ctx.fertig(r.mein, `${r.zahl} ${farbe(r.zahl)}`);
    await warte(dauer(2600)); if (weg) return;
    wetten = {}; verlauf = []; dreht = false; ctx.zeigeGeld(); zeige();
  }
  const farbe = (n) => (n === 0 ? 'Zero' : ROT.has(n) ? 'Rot' : 'Schwarz');
  function zeige() {
    zeigeTisch();
    $$('.z', el).forEach((f) => {
      const c = wetten[f.dataset.k], j = $('.jeton', f);
      if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else f.append(bau(html`<span class="jeton">${kurz(c)}</span>`));
    });
    $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip));
    const s = summe();
    $('.info', el).textContent = alle ? 'Alle setzen auf denselben Tisch, eine Kugel entscheidet für jeden.' : 'Chip wählen, Felder antippen, drehen.';
    if (alle) { const ich = mein(), andere = ctx.ich.tisch.e.length > (ich ? 1 : 0); $('[data-t=dreh]', el).textContent = dreht ? 'Die Kugel rollt' : ich?.bereit && !offen ? 'Warte auf die anderen' : andere ? 'Ich bin bereit' : 'Kugel rollen lassen'; } else $('[data-t=dreh]', el).textContent = s ? `${geld(s)} setzen und drehen` : 'Drehen';
    $('[data-t=dreh]', el).disabled = !s || dreht || (alle && !offen && !!mein()?.bereit);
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
  /** Kugel rollen lassen und die Zahl zeigen. */
  async function rolleAn(nr) {
    $$('.treffer', el).forEach((x) => x.classList.remove('treffer')); const z = $('.zahl', el); z.hidden = true;
    if (innerWidth < 1080) $('.kesselplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    await rolle(nr); if (weg) return;
    z.textContent = nr; z.className = 'zahl ' + (nr === 0 ? 'null' : ROT.has(nr) ? 'rot' : 'schwarz'); z.hidden = false;
    $$('.z', el).forEach((x) => x.classList.toggle('treffer', ROULETTE[x.dataset.k].includes(nr)));
  }
  async function dreh() {
    dreht = true; zeige();
    $$('.treffer', el).forEach((x) => x.classList.remove('treffer'));
    $('.zahl', el).hidden = true;
    const w = { ...wetten }, r = await ctx.zug('roulette', { wetten: w }, summe());
    if (!r) { dreht = false; return zeige(); }
    letzte = w;
    await rolleAn(r.zahl);
    if (weg) return;
    kugeln(ctx.ich.kugel);
    wetten = {}; verlauf = []; dreht = false;
    ctx.fertig(r, `${r.zahl} ${farbe(r.zahl)}`);
    zeige();
  }
  el.onclick = (e) => {
    const x = e.target.closest('button');
    if (!x || dreht) return;
    if ('m' in x.dataset) { if (offen) schicke(); alle = x.dataset.m === 'alle'; merke('tisch', x.dataset.m); wetten = {}; verlauf = []; ton.chip(); kugeln(alle ? ctx.ich.tisch.kugeln : ctx.ich.kugel); return zeige(); }
    if (alle && rest() < 500 && !x.dataset.c) return ctx.meldung('Nichts geht mehr.');
    const lege = (neu) => { if (summe(neu) > ctx.ich.bal + (alle ? mein()?.cent || 0 : 0)) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.'); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); }
    else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; }
    else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {};
    else if (x.dataset.t === 'nochmal') lege({ ...letzte });
    else if (x.dataset.t === 'doppelt') lege(Object.fromEntries(Object.entries(wetten).map(([k, c]) => [k, c * 2])));
    else if (x.dataset.t === 'dreh') return alle ? bereit() : dreh();
    if (alle && !x.dataset.c) sende();
    zeige();
  };
  kugeln(alle ? ctx.ich.tisch.kugeln : ctx.ich.kugel); zeige();
  return { neu: () => { if (!dreht) zeige(); }, runde, get frei() { return alle && !dreht; }, ende() { if (offen) schicke(); weg = true; clearInterval(uhr); b?.ende(); } };
}
