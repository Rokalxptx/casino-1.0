import { $, $$, bau, html, geld, komma, drehe, ton, zahl } from '../ui.js';
import { KESSEL, ROT, ROULETTE } from '../odds.js';
import { kessel } from '../kunst.js';

const AUSSEN = [['tief', '1–18'], ['gerade', 'Gerade'], ['rot', 'Rot'], ['schwarz', 'Schwarz'], ['ungerade', 'Ungerade'], ['hoch', '19–36']];
const CHIPS = [10, 100, 500, 1000, 5000, 25000];
const kurz = (c) => (c >= 1e8 ? komma(c / 1e8) + 'M' : c >= 1e5 ? String(+(c / 1e5).toFixed(1)).replace('.', ',') + 'k' : zahl(c / 100));

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 100, dreht = false;
  const zahlFeld = (n) => html`<button class="z ${ROT.has(n) ? 'rot' : 'schwarz'}" data-k="n${n}" style="--s:${Math.ceil(n / 3)};--z:${3 - ((n - 1) % 3)}" aria-label="${n}, ${ROT.has(n) ? 'rot' : 'schwarz'}">${n}</button>`;
  el.append(bau(html`<div class="roulette">
    <div class="buehne filz gruen">
      <div class="kesselplatz">${kessel()}<output class="zahl" hidden></output></div>
      <ol class="verlauf" aria-label="Letzte Zahlen"></ol>
      <div class="tableau">
        <button class="z null" data-k="n0">0</button>
        ${Array.from({ length: 36 }, (_, i) => zahlFeld(i + 1))}
        ${[3, 2, 1].map((k) => html`<button class="z kol" data-k="k${k}" style="--z:${4 - k}" aria-label="Kolonne ${k}">3,08×</button>`)}
        ${[1, 2, 3].map((d) => html`<button class="z dtz" data-k="d${d}" style="--d:${d}">${d}. Dutzend</button>`)}
        ${AUSSEN.map(([k, t], i) => html`<button class="z aus ${k}" data-k="${k}" style="--a:${i}">${t}</button>`)}
      </div>
    </div>
    <div class="pult">
      <div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <div class="knoepfe">
        <button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="leer">Abräumen</button>
        <button class="leise" data-t="nochmal">Letzte Wette</button>
        <button class="haupt" data-t="dreh">Drehen</button>
      </div>
    </div></div>`));
  const summe = () => Object.values(wetten).reduce((a, b) => a + b, 0);
  function zeige() {
    $$('.z', el).forEach((b) => {
      $('.jeton', b)?.remove();
      const c = wetten[b.dataset.k];
      if (c) b.append(bau(html`<span class="jeton">${kurz(c)}</span>`));
    });
    $$('.chip', el).forEach((b) => b.setAttribute('aria-checked', +b.dataset.c === chip));
    const s = summe();
    $('[data-t=dreh]', el).textContent = s ? `${geld(s)} setzen und drehen` : 'Drehen';
    $('[data-t=dreh]', el).disabled = !s || dreht;
    $('[data-t=nochmal]', el).disabled = dreht || !Object.keys(letzte).length;
  }
  const kugeln = (l) => { $('.verlauf', el).innerHTML = l.map((n) => html`<li class="${n === 0 ? 'null' : ROT.has(n) ? 'rot' : 'schwarz'}">${n}</li>`).join(''); };
  async function dreh() {
    dreht = true; zeige();
    $$('.treffer', el).forEach((b) => b.classList.remove('treffer'));
    $('.zahl', el).hidden = true;
    const w = { ...wetten };
    const r = await ctx.zug('roulette', { wetten: w }, summe());
    if (!r) { dreht = false; return zeige(); }
    letzte = w;
    $('.kesselplatz', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const i = KESSEL.indexOf(r.zahl), scheibe = $('.scheibe', el), bahn = $('.kugelbahn', el);
    const ziel = Math.random() * 360;
    const tick = setInterval(() => ton.tick(), 170);
    setTimeout(() => clearInterval(tick), 3200);
    await Promise.all([drehe(scheibe, ziel, 2, 5200), drehe(bahn, ziel + (i * 360) / 37, -6, 5200)]);
    const z = $('.zahl', el);
    z.textContent = r.zahl; z.className = 'zahl ' + (r.zahl === 0 ? 'null' : ROT.has(r.zahl) ? 'rot' : 'schwarz'); z.hidden = false;
    $$('.z', el).forEach((b) => b.classList.toggle('treffer', ROULETTE[b.dataset.k].includes(r.zahl)));
    kugeln(ctx.ich.kugel);
    wetten = {}; verlauf = []; dreht = false;
    ctx.fertig(r, `${r.zahl} ${r.zahl === 0 ? 'Zero' : ROT.has(r.zahl) ? 'Rot' : 'Schwarz'}`);
    zeige();
  }
  el.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b || dreht) return;
    if (b.dataset.c) { chip = +b.dataset.c; ton.chip(); }
    else if (b.dataset.k) {
      if (summe() + chip * 100 > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.');
      verlauf.push({ ...wetten });
      wetten[b.dataset.k] = (wetten[b.dataset.k] || 0) + chip * 100;
      ton.chip();
    } else if (b.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; }
    else if (b.dataset.t === 'zurueck') wetten = verlauf.pop() || {};
    else if (b.dataset.t === 'nochmal') {
      if (Object.values(letzte).reduce((a, c) => a + c, 0) > ctx.ich.bal) return ctx.meldung('Dafür reicht dein Geld nicht mehr.');
      verlauf.push({ ...wetten }); wetten = { ...letzte };
    } else if (b.dataset.t === 'dreh') return dreh();
    zeige();
  };
  kugeln(ctx.ich.kugel);
  zeige();
}
