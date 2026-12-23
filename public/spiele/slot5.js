import { $, $$, bau, html, dauer, einsatzFeld, komma, ton } from '../ui.js';
import { SYMBOLE5, WALZEN5, PLAN5, LINIEN5 } from '../odds.js';
import { symbol } from '../kunst.js';

export default function (el, ctx) {
  // Ein Zehntel des Einsatzes liegt auf jeder Linie, der Plan zeigt deshalb Vielfache des ganzen Einsatzes.
  const x = (n) => String(n / 10).replace('.', ',') + '×';
  el.append(bau(html`<div class="slot5"><div class="buehne filz pink"><div class="automat"><div class="walzen">${WALZEN5.map((w) => html`<div class="walze"><div class="band">${[...w, ...w, ...w, ...w].map((s) => symbol(SYMBOLE5[s]))}</div></div>`)}<svg class="linien" viewBox="0 0 500 300" preserveAspectRatio="none" aria-hidden="true"></svg></div></div>
    <table class="plan5"><thead><tr><th>Linie von links</th><th>3</th><th>4</th><th>5</th></tr></thead><tbody>${PLAN5.map((p, s) => p && html`<tr data-s="${s}"><td><span>${symbol(SYMBOLE5[s])}</span></td>${p.map((n) => html`<td>${x(n)}</td>`)}</tr>`)}</tbody></table>
    <p class="joker"><span>${symbol('zero')}</span> Die Null ersetzt jedes Symbol. 10 Linien, alle immer aktiv.</p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Walzen starten</button>`);
  $('.pult', el).append(e.el, knopf);
  const baender = $$('.band', el), lage = (s) => `translateY(${-((s - 1) / 80) * 100}%)`;
  const stand = baender.map(() => 21 + Math.floor(Math.random() * 18));
  baender.forEach((b, i) => (b.style.transform = lage(stand[i])));
  knopf.onclick = async () => {
    knopf.disabled = true; e.sperre(true);
    $('.linien', el).innerHTML = ''; $$('.an', el).forEach((t) => t.classList.remove('an'));
    const r = await ctx.zug('slot5', { einsatz: e.cent }, e.cent);
    if (r) {
      await Promise.all(baender.map(async (b, i) => {
        const rest = stand[i] % 20, von = 60 + rest - (rest > 17 ? 20 : 0), nach = 20 + r.stopps[i];
        await b.animate([{ transform: lage(von) }, { transform: lage(nach) }], { duration: dauer(900 + i * 380), easing: 'cubic-bezier(.2,.7,.25,1.03)' }).finished.catch(() => {});
        b.style.transform = lage(nach); stand[i] = nach; ton.tick();
      }));
      const farben = ['#138a4e', '#c8202f', '#2f6fb8', '#7b3f9b', '#c25312'];
      $('.linien', el).innerHTML = r.linien.map((l) => html`<polyline points="${LINIEN5[l.i].slice(0, l.n).map((z, w) => `${50 + w * 100},${50 + z * 100}`).join(' ')}" stroke="${farben[l.i % 5]}"/>`).join('');
      r.linien.forEach((l) => $(`[data-s="${l.sym}"]`, el).classList.add('an'));
      ctx.fertig(r, r.linien.length ? `${r.linien.length} ${r.linien.length === 1 ? 'Linie' : 'Linien'}, ${komma(r.mult)}×` : 'Keine Linie');
    }
    knopf.disabled = false; e.sperre(false);
  };
}
