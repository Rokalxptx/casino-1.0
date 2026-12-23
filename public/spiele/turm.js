import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ton, warte } from '../ui.js';
import { TURM, TURM_HOCH, turmPays } from '../odds.js';

const NAME = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer', irre: 'Irre' };
const mult = (s, n) => { const [a, b] = turmPays(s, n); return Number(a) / Number(b); };
const kurz = (m) => (m >= 100 ? Math.round(m).toLocaleString('de-DE') : komma(m)) + '×';
export default function (el, ctx) {
  let stufe = merke('turm') in TURM ? merke('turm') : 'mittel', ende = null, warten = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="turmbau"></div></div><div class="pult"><div class="wahl" role="radiogroup" aria-label="Schwierigkeit">${Object.keys(TURM).map((k) => html`<button role="radio" data-s="${k}">${NAME[k]}</button>`)}</div><p class="info"></p></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt"></button>`), bauwerk = $('.turmbau', el);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  function zeige() {
    const r = ctx.ich.turm, q = r || ende, s = r?.stufe || ende?.stufe || stufe, weg = q?.weg || [], [f, x] = TURM[s];
    bauwerk.innerHTML = Array.from({ length: TURM_HOCH }, (_, j) => TURM_HOCH - 1 - j).map((i) => {
      const w = weg[i], dran = r && i === weg.length, tot = w && w.fallen.includes(w.feld);
      return html`<div class="etage ${dran ? 'dran' : ''} ${w && !tot ? 'fertig' : ''}"><b>${kurz(mult(s, i + 1))}</b><div>${Array.from({ length: f }, (_, k) => { const hier = w?.feld === k, falle = w?.fallen.includes(k); return html`<button data-f="${k}" class="${w ? (hier ? (falle ? 'boom' : 'gut') : falle ? 'falle' : '') : ''}" ${dran && !warten ? '' : html`disabled`} aria-label="Etage ${i + 1}, Feld ${k + 1}">${w && (hier || falle) ? bild(falle ? 'teil/bombe' : i === weg.length - 1 ? 'teil/huhn' : 'teil/gem', '', !falle && i === weg.length - 1 ? 'held' : '') : ''}</button>`; })}</div></div>`;
    }).join('');
    $$('.wahl button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.s === (r?.stufe || stufe)); b.disabled = !!r || warten; });
    e.sperre(!!r || warten);
    const n = r ? weg.length : 0;
    $('.info', el).textContent = r ? (n ? `${n} von ${TURM_HOCH} Etagen, nächste zahlt ${kurz(mult(s, n + 1))}` : 'Wähle ein Feld auf der untersten Etage.') : `${f - x} von ${f} Feldern je Etage sind sicher. Ganz oben gibt es ${kurz(mult(stufe, TURM_HOCH))}.`;
    knopf.textContent = !r ? 'Aufstieg starten' : n ? `${geld(Math.floor(r.bet * mult(s, n)))} mitnehmen` : 'Wähle ein Feld'; knopf.disabled = warten || (!!r && !n);
  }
  const schluss = (r) => { ende = r; zeige(); if (r.boom) { bauwerk.classList.remove('beben'); void bauwerk.offsetWidth; bauwerk.classList.add('beben'); ton.knall(0.7); } ctx.fertig(r, r.boom ? `Absturz auf Etage ${r.weg.length}` : `${kurz(mult(r.stufe, r.weg.length))} nach ${r.weg.length} Etagen`); };
  $('.wahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { stufe = b.dataset.s; ende = null; merke('turm', stufe); ton.chip(); zeige(); } };
  knopf.onclick = async () => {
    if (warten) return; warten = true;
    if (ctx.ich.turm) { const r = await ctx.zug('turm.cash'); if (r) schluss(r); } else { const c = e.cent, r = await ctx.zug('turm.start', { einsatz: c, stufe }, c); if (r) { ende = null; ton.chip(); ctx.zeigeGeld(); } }
    warten = false; zeige();
  };
  bauwerk.onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled || warten || !ctx.ich.turm) return;
    warten = true;
    const n = ctx.ich.turm.weg.length, r = await ctx.zug('turm.auf', { feld: +b.dataset.f });
    if (r?.fertig) schluss(r); else if (r) { ton.spiel([[440 * 1.12 ** n, 0, 0.14], [660 * 1.12 ** n, 0.06, 0.2]], 'triangle', 0.07); ctx.zeigeGeld(); zeige(); await warte(dauer(120)); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); } };
}
