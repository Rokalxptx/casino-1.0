import { $, bau, html, dauer, einsatzFeld, geld, karte, komma, ton, warte } from '../ui.js';
import { hiloChance } from '../odds.js';

const TIPP = [['hoeher', 'Höher', 'gruen'], ['tiefer', 'Tiefer', 'trot'], ['gleich', 'Gleich', '']];
export default function (el, ctx) {
  let warten = false, zuletzt = null;
  el.append(bau(html`<div class="tisch hilo"><div class="buehne"><div class="spur"></div><div class="grosskarte"></div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), start = bau(html`<button class="haupt">Erste Karte ziehen</button>`), tipps = bau(html`<div class="tipps"></div>`), raus = bau(html`<button class="haupt"></button>`);
  $('.pult', el).append(e.el, start, tipps, raus);
  function lege(k, neu, falsch) {
    const g = $('.grosskarte', el); g.classList.toggle('falsch', !!falsch);
    g.innerHTML = karte(k.at(-1) ?? null, { neu });
    $('.spur', el).innerHTML = k.slice(0, -1).slice(-14).map((x) => karte(x)).join('');
  }
  function zeige() {
    const r = ctx.ich.hilo;
    e.el.hidden = start.hidden = !!r; tipps.hidden = raus.hidden = !r; start.disabled = warten; e.sperre(warten);
    if (!r) { if (!zuletzt) $('.info', el).textContent = 'Zwei ist die niedrigste Karte, Ass die höchste.'; return; }
    const k = r.k.at(-1);
    tipps.innerHTML = TIPP.map(([t, n, f]) => { const c = hiloChance(t, k); return html`<button data-t="${t}" class="${f}" ${!c || warten ? html`disabled` : ''}>${n}<small>${c ? `${komma((r.mult * 13) / c)}× bei ${Math.round((c / 13) * 100)} %` : 'unmöglich'}</small></button>`; }).join('');
    raus.disabled = warten || !r.n; raus.textContent = r.n ? `${geld(Math.floor(r.bet * r.mult))} mitnehmen` : 'Erst tippen';
    $('.info', el).textContent = r.n ? `${r.n} richtig, gerade ${komma(r.mult)}× Einsatz` : `${geld(r.bet)} im Spiel. Höher, tiefer oder gleich?`;
  }
  async function mach(aktion, d, abzug) {
    if (warten) return; warten = true; zeige();
    const r = await ctx.zug(aktion, d, abzug);
    if (r) {
      ton.chip();
      if (aktion === 'hilo.start') { zuletzt = null; lege(ctx.ich.hilo.k, true); ctx.zeigeGeld(); await warte(dauer(650)); }
      else if (aktion === 'hilo.tipp') { const k = r.karten || ctx.ich.hilo.k; lege(k, true, r.falsch); await warte(dauer(760)); if (!r.fertig) { ton.gewinn(); ctx.zeigeGeld(); } }
      if (r.fertig) { zuletzt = r; $('.info', el).textContent = ''; ctx.fertig(r, r.falsch ? 'Falsch geraten' : `${komma(r.mult)}× mitgenommen`); }
    }
    warten = false; zeige();
  }
  start.onclick = () => { const c = e.cent; mach('hilo.start', { einsatz: c }, c); };
  tipps.onclick = (ev) => { const b = ev.target.closest('button'); if (b) mach('hilo.tipp', { tipp: b.dataset.t }); };
  raus.onclick = () => mach('hilo.cash');
  function neu() { if (warten) return; if (ctx.ich.hilo) lege(ctx.ich.hilo.k); zeige(); }
  lege([]); neu();
  return { neu };
}
