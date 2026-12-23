import { $, $$, bau, html, dauer, einsatzFeld, ton, warte } from '../ui.js';
import { SYMBOLE, WALZE, SLOT_DREI, SLOT_ZWEI_KIRSCHEN } from '../odds.js';
import { symbol } from '../kunst.js';

export default function (el, ctx) {
  const streifen = [...WALZE, ...WALZE, ...WALZE, ...WALZE];
  el.append(bau(html`<div class="slot">
    <div class="buehne filz rot">
      <div class="automat"><div class="walzen">${[0, 1, 2].map(() => html`<div class="walze"><div class="band">${streifen.map((s) => symbol(SYMBOLE[s]))}</div></div>`)}<i class="linie"></i></div></div>
      <ul class="gewinnplan" aria-label="Gewinnplan">${SYMBOLE.map((s, i) => html`<li data-s="${i}"><span>${symbol(s)}${symbol(s)}${symbol(s)}</span><b>${SLOT_DREI[i]}×</b></li>`)}<li data-s="zwei"><span>${symbol('kirsche')}${symbol('kirsche')}</span><b>${SLOT_ZWEI_KIRSCHEN}×</b></li></ul>
    </div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Hebel ziehen</button>`);
  $('.pult', el).append(e.el, knopf);
  const baender = $$('.band', el);
  // Band steht so, dass Stopp s in der Mitte liegt. Ein Symbol ist 1/80 der Bandhöhe.
  const lage = (s) => `translateY(${-((s - 1) / 80) * 100}%)`;
  const stand = [0, 1, 2].map(() => 20 + Math.floor(Math.random() * 20));
  baender.forEach((b, i) => (b.style.transform = lage(stand[i])));
  knopf.onclick = async () => {
    knopf.disabled = true; e.sperre(true);
    $$('.an', el).forEach((x) => x.classList.remove('an'));
    const r = await ctx.zug('slot', { einsatz: e.cent }, e.cent);
    if (r) {
      await Promise.all(baender.map(async (b, i) => {
        const von = 60 + (stand[i] % 20) - (stand[i] % 20 > 17 ? 20 : 0), nach = 20 + r.stopps[i];
        await b.animate([{ transform: lage(von) }, { transform: lage(nach) }], { duration: dauer(1100 + i * 550), easing: 'cubic-bezier(.2,.7,.25,1.04)' }).finished.catch(() => {});
        b.style.transform = lage(nach); stand[i] = nach; ton.tick();
      }));
      if (r.mult) {
        const s = r.stopps.map((x) => WALZE[x]);
        $(`[data-s="${s[0] === s[1] && s[1] === s[2] ? s[0] : 'zwei'}"]`, el).classList.add('an');
        $('.linie', el).classList.add('an');
      }
      ctx.fertig(r, r.mult ? `${r.mult}× Einsatz` : 'Keine Reihe');
      await warte(150);
    }
    knopf.disabled = false; e.sperre(false);
  };
}
