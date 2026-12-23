import { $, $$, bau, bild, html, einsatzFeld, komma } from '../ui.js';
import { SYMBOLE5, WALZEN5, PLAN5, LINIEN5 } from '../odds.js';
import { drehe, lage } from '../walzen.js';

const FARBEN = ['#2fe08a', '#ff4b6a', '#3da5ff', '#c96bff', '#ff9a2e', '#ffe14d', '#22e0d0', '#ff6ad5', '#9dff4a', '#ffffff'];
const s_ = (n) => bild('symbol/' + SYMBOLE5[n]);
export default function (el, ctx) {
  // Ein Zehntel des Einsatzes liegt auf jeder Linie, der Plan zeigt deshalb Vielfache des ganzen Einsatzes.
  const x = (n) => String(n / 10).replace('.', ',') + '×';
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="automat gehaeuse"><div class="leuchtschild" aria-hidden="true">Zero Deluxe</div><i class="birnen"></i><i class="birnen b"></i><div class="walzen">${WALZEN5.map((w) => html`<div class="walze"><div class="band">${[...w, ...w, ...w, ...w].map(s_)}</div></div>`)}<svg class="linien" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
    <table class="plan5"><thead><tr><th>Linie von links</th><th>3</th><th>4</th><th>5</th></tr></thead><tbody>${PLAN5.map((p, s) => p && html`<tr data-s="${s}"><td>${s_(s)}</td>${p.map((n) => html`<td>${x(n)}</td>`)}</tr>`)}</tbody></table></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Walzen starten</button>`);
  $('.pult', el).append(e.el, bau(html`<p class="info">Zehn Linien, alle immer aktiv. Die grüne Null ersetzt jedes Symbol.</p>`), knopf);
  const baender = $$('.band', el), stand = baender.map(() => Math.floor(Math.random() * 20));
  baender.forEach((b, i) => { b.style.transform = lage(20 + stand[i]); $$('img', b).forEach((y) => (y.loading = 'eager')); });
  const kasten = $('.automat', el);
  knopf.onclick = async () => {
    knopf.disabled = true; e.sperre(true);
    $('.linien', el).innerHTML = ''; $$('.an, .sieg', el).forEach((t) => t.classList.remove('an', 'sieg'));
    const r = await ctx.zug('slot5', { einsatz: e.cent }, e.cent);
    if (r) {
      kasten.classList.add('laeuft'); kasten.classList.remove('siegt');
      await Promise.all(baender.map(async (b, i) => { await drehe(b, stand[i], r.stopps[i], 850 + i * 330); stand[i] = r.stopps[i]; }));
      if (!$('.linien', el)) return;
      kasten.classList.remove('laeuft'); kasten.classList.toggle('siegt', r.linien.length > 0);
      $('.linien', el).innerHTML = r.linien.map((l) => html`<polyline pathLength="1" points="${LINIEN5[l.i].slice(0, l.n).map((z, w) => `${50 + w * 100},${50 + z * 100}`).join(' ')}" style="stroke:${FARBEN[l.i]};color:${FARBEN[l.i]}"/>`).join('');
      for (const l of r.linien) { $(`[data-s="${l.sym}"]`, el).classList.add('an'); for (let w = 0; w < l.n; w++) baender[w].children[19 + r.stopps[w] + LINIEN5[l.i][w]].classList.add('sieg'); }
      ctx.fertig(r, r.linien.length ? `${r.linien.length} ${r.linien.length === 1 ? 'Linie' : 'Linien'}, ${komma(r.mult)}×` : 'Keine Linie');
    }
    knopf.disabled = false; e.sperre(false);
  };
}
