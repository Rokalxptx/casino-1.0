import { showbuehne } from '../drei/raeume.js';
import { $, $$, bau, bild, chipReihe, html, dauer, geld, setzLeiste, ton, warte, zuViel } from '../ui.js';
import { MEGARAD, MEGA_QUOTEN } from '../odds.js';
import { gluecksrad } from '../rad.js';
import { funken } from '../funken.js';
import { gemeinsam } from './gemeinsam.js';
import { kurz } from './roulette.js';

const FARBE = { 2: '#1f7dff', 4: '#12b866', 6: '#ff8a1e', 12: '#a23bff', 24: '#ff2f5a', 48: '#ffc93a' };
const mal = MEGA_QUOTEN.map((q) => MEGARAD.filter((x) => x === q).length);

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 100, laeuft = false, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="megaplatz">${bild('spiel/megarad', 'Rad mit 53 Feldern')}<output class="megamal" hidden></output></div>
      <ol class="verlauf mega" aria-label="Letzte Felder"></ol>
      <div class="megafelder">${MEGA_QUOTEN.map((q, i) => html`<button class="z" data-k="${q}" style="--m:${FARBE[q]}" aria-label="Auf ${q} setzen"><b>${q}×</b><small>${mal[i]} von 53</small></button>`)}</div></div>
    <div class="pult">${setzLeiste('los', 'Drehen')}
      <p class="info">Auf ×2 und ×3 dreht das Rad noch einmal, und deine Quote wird verdoppelt oder verdreifacht.</p></div></div>`));
  const f = funken($('.buehne', el)), rad = gluecksrad($('.megaplatz', el), { n: MEGARAD.length, modell: (M) => M.megarad(MEGARAD), weite: 12.4, runden: 3, dauerMs: 7800, kulisse: showbuehne });
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0), taste = (t) => $(`[data-t=${t}]`, el);
  function zeige() {
    $$('.z', el).forEach((x) => { const c = wetten[x.dataset.k], j = $('.jeton', x); if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else x.append(bau(html`<span class="jeton">${kurz(c)}</span>`)); });
    chip = chipReihe($('.chips', el), ctx, chip); const s = summe();
    const zu = laeuft || g.zu; if (!g.alle) { taste('los').textContent = s ? `${geld(s)} setzen und drehen` : 'Tipp auf ein Feld'; taste('los').disabled = !s || laeuft; } taste('nochmal').disabled = zu || !summe(letzte); taste('zurueck').disabled = zu || !verlauf.length; taste('leer').disabled = taste('doppelt').disabled = zu || !s; g.male(laeuft);
  }
  const male = () => { $('.verlauf', el).innerHTML = ctx.ich.megas.map((q) => html`<li style="--m:${FARBE[q]}">${q}</li>`).join(''); };
  const g = gemeinsam(el, ctx, 'megarad', { knopf: taste('los'), vor: $('.setzleiste', el), nach: $('.setzleiste', el), leer: 'Tipp auf ein Feld', wette: () => (summe() ? [summe(), { wetten }] : null), text: (w) => Object.keys(w).map((q) => `${q}×`).join(', '), orte: (w) => Object.keys(w).map((q) => $(`.z[data-k="${q}"]`, el)), nimm(w) { wetten = { ...w }; verlauf = []; }, danach() { wetten = {}; verlauf = []; }, zeige, zeig: ablauf });
  /** Dreht das Rad ab, allein oder für alle. */
  async function ablauf(r) {
    $$('.treffer', el).forEach((x) => x.classList.remove('treffer')); const mm = $('.megamal', el); mm.hidden = true;
    if (innerWidth < 1080) $('.megaplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    let m = 1;
      for (const i of r.felder) {
        await rad.drehe(i); if (weg) return null; const q = MEGARAD[i];
        if (typeof q === 'string') { m *= +q[1]; mm.textContent = `Alles ×${m}`; mm.hidden = false; mm.classList.remove('huepf'); void mm.offsetWidth; mm.classList.add('huepf'); ton.gross(); const p = $('.megaplatz', el); f.knall(p.clientWidth / 2, p.clientHeight * 0.2, '#ffd24a', 60, 420); await warte(dauer(1300)); if (weg) return null; }
      }
      $(`.z[data-k="${r.quote}"]`, el).classList.add('treffer'); male(); if (summe()) letzte = { ...wetten };
    return `${r.quote}${r.mult > 1 ? ` mal ${r.mult}` : ''}`;
  }
  async function los() {
    if (g.los()) return; laeuft = true; zeige();
    const r = await ctx.zug('megarad', { wetten: { ...wetten } }, summe());
    if (r) { const t = await ablauf(r); if (weg) return; wetten = {}; verlauf = []; ctx.fertig(r, t); }
    laeuft = false; zeige();
  }
  el.onclick = (ev) => {
    const x = ev.target.closest('button'); if (!x || laeuft || (g.zu && x.dataset.t !== 'los')) return;
    const lege = (neu) => { const nein = zuViel(summe(neu), ctx.ich.bal); if (nein) return ctx.meldung(nein); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); } else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; } else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {}; else if (x.dataset.t === 'doppelt') lege(Object.fromEntries(Object.entries(wetten).map(([k, c]) => [k, c * 2]))); else if (x.dataset.t === 'nochmal') lege({ ...letzte }); else if (x.dataset.t === 'los') return los();
    zeige();
  };
  g.neu(); male();
  return { get alle() { return g.alle; }, get frei() { return !g.laeuft; }, runde: g.runde, neu() { if (laeuft) return; if (!g.laeuft) male(); g.neu(); }, ende() { weg = true; g.ende(); rad.ende(); f.ende(); } };
}
