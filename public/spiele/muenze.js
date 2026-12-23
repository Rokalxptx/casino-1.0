import { $, bau, bild, html, einsatzFeld, geld, ton, zahl } from '../ui.js';
import { muenzwurf } from '../drei/muenzwurf.js';

export default function (el, ctx) {
  let warten = false, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><ol class="stufen" aria-label="Treffer in Folge">${[2, 4, 8, 16, 32, 64].map((x) => html`<li>${x}×</li>`)}</ol><div class="muenzplatz">${bild('spiel/muenze', 'Münze')}</div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), start = bau(html`<button class="haupt">Einsatz hinlegen</button>`), zuege = bau(html`<div class="zuege drei"><button class="haupt" data-s="kopf">Kopf</button><button class="haupt" data-s="zahl">Zahl</button><button class="leise" data-s=""></button></div>`);
  $('.pult', el).append(e.el, start, zuege);
  const w = muenzwurf($('.muenzplatz', el), 'schatzkammer');
  function zeige() {
    const r = ctx.ich.muenze;
    e.el.hidden = start.hidden = !!r; zuege.hidden = !r;
    start.disabled = warten; e.sperre(warten);
    for (const x of zuege.children) x.disabled = warten;
    [...$('.stufen', el).children].forEach((l, i) => { l.classList.toggle('an', !!r && i < r.n); if (r && r.n >= 6 && i === 5) l.textContent = `${zahl(2 ** r.n)}×`; else l.textContent = `${2 ** (i + 1)}×`; });
    if (!r) { $('.info', el).textContent = 'Jeder richtige Tipp verdoppelt. Ein falscher, und alles ist weg.'; return; }
    const da = r.bet * 2 ** r.n;
    zuege.children[2].textContent = r.n ? `${geld(da)} mitnehmen` : 'Erst werfen'; zuege.children[2].disabled = warten || !r.n;
    $('.info', el).textContent = r.n ? `${r.n} richtig in Folge. Nächster Wurf: ${geld(da * 2)} oder nichts.` : `${geld(r.bet)} liegen auf dem Tisch. Kopf oder Zahl?`;
  }
  start.onclick = async () => { if (warten) return; warten = true; zeige(); const c = e.cent, r = await ctx.zug('muenze.start', { einsatz: c }, c); if (r) { ton.chip(); ctx.zeigeGeld(); } warten = false; zeige(); };
  zuege.onclick = async (ev) => {
    const x = ev.target.closest('button');
    if (!x || warten) return;
    warten = true; for (const y of zuege.children) y.disabled = true;
    const r = await ctx.zug(x.dataset.s ? 'muenze.wurf' : 'muenze.cash', { seite: x.dataset.s });
    if (r?.seite) await w.wirf(r.seite);
    if (weg) return;
    if (r?.fertig) ctx.fertig(r, r.zurueck ? `${zahl(r.mult)}× mitgenommen` : `Es ist ${r.seite === 'kopf' ? 'Kopf' : 'Zahl'}`);
    else if (r) { ton.gewinn(); ctx.zeigeGeld(); ctx.blitz(1); $('.betrag', el)?.remove(); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; w.ende(); } };
}
