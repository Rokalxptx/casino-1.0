import { $, $$, bau, html, dauer, einsatzFeld, geld, karte, ton, warte } from '../ui.js';
import { POKER, pokerHand } from '../odds.js';

export default function (el, ctx) {
  let halten = new Set(), beschaeftigt = false;
  el.append(bau(html`<div class="tisch"><div class="buehne">
    <ul class="gewinnplan zwei">${Object.entries(POKER).map(([k, [n, m]]) => html`<li data-h="${k}"><span>${n}</span><b>${m}×</b></li>`)}</ul>
    <div class="fuenf"></div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt"></button>`);
  $('.pult', el).append(e.el, knopf);
  const reihe = $('.fuenf', el);
  function lege(karten, neu = () => false) {
    reihe.innerHTML = karten.map((k, i) => html`<button data-i="${i}" aria-pressed="${halten.has(i)}">${karte(k, { neu: neu(i), i })}<span>Halten</span></button>`).join('');
  }
  const markiere = (h) => $$('[data-h]', el).forEach((l) => l.classList.toggle('an', l.dataset.h === h));
  function zeige() {
    const r = ctx.ich.poker;
    e.sperre(!!r); knopf.disabled = beschaeftigt;
    knopf.textContent = r ? (halten.size === 5 ? 'Alle behalten' : `${5 - halten.size} ${halten.size === 4 ? 'Karte' : 'Karten'} tauschen`) : 'Karten geben';
    $('.info', el).textContent = r ? `Einsatz ${geld(r.bet)}. Tippe die Karten an, die du behalten willst.` : 'Fünf Karten, einmal tauschen, ab einem Paar Buben gibt es Geld.';
    $$('button', reihe).forEach((b, i) => { b.setAttribute('aria-pressed', halten.has(i)); b.disabled = !r; });
  }
  reihe.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b || !ctx.ich.poker || beschaeftigt) return;
    const i = +b.dataset.i;
    halten.has(i) ? halten.delete(i) : halten.add(i);
    ton.chip(); zeige();
  };
  knopf.onclick = async () => {
    beschaeftigt = true; knopf.disabled = true;
    if (!ctx.ich.poker) {
      const c = e.cent, r = await ctx.zug('poker.deal', { einsatz: c }, c);
      if (r) { halten = new Set(); lege(r.karten, () => true); markiere(pokerHand(r.karten)); ctx.zeigeGeld(); ton.chip(); await warte(dauer(1150)); }
    } else {
      const h = [...halten], r = await ctx.zug('poker.draw', { halten: h });
      if (r) {
        lege(r.karten, (i) => !halten.has(i)); await warte(dauer(620 + Math.max(0, ...[0, 1, 2, 3, 4].filter((i) => !halten.has(i))) * 160));
        markiere(r.hand); halten = new Set();
        ctx.fertig(r, r.hand ? POKER[r.hand][0] : 'Nichts');
      }
    }
    beschaeftigt = false; zeige();
  };
  function neu() { if (beschaeftigt) return; if (ctx.ich.poker) { lege(ctx.ich.poker.karten); markiere(pokerHand(ctx.ich.poker.karten)); } zeige(); }
  lege([null, null, null, null, null]); neu();
  return { neu };
}
