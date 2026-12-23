import { $, $$, bau, bild, html, einsatzFeld, ton, warte } from '../ui.js';
import { SYMBOLE, WALZE, SLOT_DREI, SLOT_ZWEI_KIRSCHEN } from '../odds.js';
import { drehe, lage } from '../walzen.js';

const s_ = (n) => bild('symbol/' + SYMBOLE[n]);
export default function (el, ctx) {
  el.append(bau(html`<div class="tisch"><div class="buehne">
      <div class="automat gehaeuse"><div class="leuchtschild" aria-hidden="true">Bandit</div><i class="birnen"></i><i class="birnen b"></i><button class="hebel" tabindex="-1" aria-hidden="true"><i></i></button><div class="walzen">${[0, 1, 2].map(() => html`<div class="walze"><div class="band">${[...WALZE, ...WALZE, ...WALZE, ...WALZE].map(s_)}</div></div>`)}<i class="linie"></i></div></div>
      <ul class="gewinnplan" aria-label="Gewinnplan">${SYMBOLE.map((_, i) => html`<li data-s="${i}"><span>${s_(i)}${s_(i)}${s_(i)}</span><b>${SLOT_DREI[i]}×</b></li>`)}<li data-s="zwei"><span>${s_(5)}${s_(5)}</span><b>${SLOT_ZWEI_KIRSCHEN}×</b></li></ul>
    </div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Hebel ziehen</button>`);
  $('.pult', el).append(e.el, knopf);
  const baender = $$('.band', el), stand = [0, 1, 2].map(() => Math.floor(Math.random() * 20));
  baender.forEach((b, i) => { b.style.transform = lage(20 + stand[i]); $$('img', b).forEach((x) => (x.loading = 'eager')); });
  const hebel = $('.hebel', el), kasten = $('.automat', el); hebel.onclick = () => knopf.click();
  knopf.onclick = async () => {
    hebel.classList.remove('zieht'); void hebel.offsetWidth; hebel.classList.add('zieht'); ton.spiel([[150, 0.12, 0.08], [90, 0.2, 0.12]], 'triangle', 0.16);
    knopf.disabled = true; e.sperre(true);
    $$('.an, .sieg', el).forEach((x) => x.classList.remove('an', 'sieg'));
    const r = await ctx.zug('slot', { einsatz: e.cent }, e.cent);
    if (r) {
      kasten.classList.add('laeuft'); kasten.classList.remove('siegt');
      const s = r.stopps.map((x) => WALZE[x]), spannung = s[0] === s[1] && s[0] < 4;
      await Promise.all(baender.map(async (b, i) => { await drehe(b, stand[i], r.stopps[i], 950 + i * 480 + (i === 2 && spannung ? 1700 : 0), i === 2 && spannung); stand[i] = r.stopps[i]; }));
      kasten.classList.remove('laeuft');
      if (r.mult) {
        kasten.classList.add('siegt');
        const drei = s[0] === s[1] && s[1] === s[2];
        $(`[data-s="${drei ? s[0] : 'zwei'}"]`, el)?.classList.add('an'); $('.linie', el)?.classList.add('an');
        baender.forEach((b, i) => { if (drei || s[i] === 5) b.children[20 + r.stopps[i]].classList.add('sieg'); });
      }
      ctx.fertig(r, r.mult ? `${r.mult}× Einsatz` : 'Keine Reihe');
      await warte(120);
    }
    knopf.disabled = false; e.sperre(false);
  };
}
