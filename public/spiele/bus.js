import { $, $$, bau, html, dauer, einsatzFeld, geld, karte, komma, ton, warte } from '../ui.js';
import { BUS, busChance } from '../odds.js';

const TEXT = { rot: 'Rot', schwarz: 'Schwarz', hoeher: 'Höher', tiefer: 'Tiefer', innen: 'Dazwischen', aussen: 'Außerhalb', kreuz: '♣\uFE0E Kreuz', karo: '♦\uFE0E Karo', herz: '♥\uFE0E Herz', pik: '♠\uFE0E Pik' };
const FRAGE = ['Rot oder Schwarz?', 'Höher oder tiefer als die erste Karte?', 'Zwischen den beiden Karten oder außerhalb?', 'Welche Farbe hat die letzte Karte?'];
export default function (el, ctx) {
  let warten = false, liegt = [], ende = null;
  el.append(bau(html`<div class="bus"><div class="buehne filz backstein"><p class="busfrage"></p><div class="vier"></div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), start = bau(html`<button class="haupt">Einsteigen</button>`), tipps = bau(html`<div class="tipps"></div>`), raus = bau(html`<button class="leise raus"></button>`);
  $('.pult', el).append(e.el, start, tipps, raus);
  function zeige(neu = -1) {
    const r = ctx.ich.bus, k = r ? r.k : liegt;
    $('.vier', el).innerHTML = [0, 1, 2, 3].map((i) => html`<div class="platz4 ${i === k.length && r ? 'dran' : ''} ${ende?.falsch && i === k.length - 1 ? 'falsch' : ''}">${i < k.length ? karte(k[i], { neu: i === neu }) : karte(null)}</div>`).join('');
    e.el.hidden = start.hidden = !!r; tipps.hidden = !r; raus.hidden = !r || !r.k.length;
    start.disabled = warten;
    if (!r) { $('.busfrage', el).textContent = 'Vier Karten, vier Fragen'; $('.info', el).textContent = 'Nach jeder richtigen Antwort kannst du aussteigen. Gleicher Kartenwert zählt immer als falsch.'; return; }
    const n = r.k.length;
    $('.busfrage', el).textContent = FRAGE[n];
    $('.info', el).textContent = n ? `Gerade ${komma(r.mult)}× Einsatz` : `Einsatz ${geld(r.bet)}`;
    tipps.innerHTML = BUS[n].map((t) => {
      const [tr, rest] = busChance(t, r.k);
      return html`<button data-t="${t}" class="${['rot', 'karo', 'herz'].includes(t) ? 'trot' : 'tweiss'}" ${!tr || warten ? html`disabled` : ''}>${TEXT[t]}<small>${tr ? html`${komma(r.mult * rest / tr)}× bei ${Math.round((tr / rest) * 100)} %` : 'unmöglich'}</small></button>`;
    }).join('');
    raus.textContent = `Aussteigen mit ${geld(Math.floor(r.bet * r.mult))}`; raus.disabled = warten;
  }
  const schluss = (r) => { ende = r; liegt = r.karten; ctx.fertig(r, r.falsch ? 'Falsch getippt' : r.karten.length === 4 ? `Endstation, ${komma(r.mult)}×` : `Ausgestiegen bei ${komma(r.mult)}×`); };
  async function mach(aktion, d, abzug) {
    if (warten) return;
    warten = true;
    $$('button', el).forEach((b) => (b.disabled = true));
    const r = await ctx.zug(aktion, d, abzug);
    if (r) {
      if (aktion === 'bus.start') { ende = null; liegt = []; }
      ton.chip();
      if (aktion === 'bus.tipp') { liegt = r.karten; if (r.fertig) ende = r; zeige(r.karten.length - 1); $$('button', $('.pult', el)).forEach((b) => (b.disabled = true)); await warte(dauer(500)); }
      if (r.fertig) schluss(r); else ctx.zeigeGeld();
    }
    warten = false; e.sperre(false); zeige();
  }
  start.onclick = () => { const c = e.cent; mach('bus.start', { einsatz: c }, c); };
  raus.onclick = () => mach('bus.cash');
  tipps.onclick = (ev) => { const b = ev.target.closest('button'); if (b) mach('bus.tipp', { tipp: b.dataset.t }); };
  zeige();
  return { neu() { if (!warten) zeige(); } };
}
