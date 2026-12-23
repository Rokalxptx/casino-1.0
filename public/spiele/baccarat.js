import { $, $$, bau, html, dauer, einsatzFeld, karte, ton, warte } from '../ui.js';

const WETTEN = [['spieler', 'Spieler', '2,03×'], ['gleich', 'Unentschieden', '10,51×'], ['bank', 'Bank', '1,97×']];
export default function (el, ctx) {
  let auf = 'spieler', laeuft = false;
  el.append(bau(html`<div class="tisch">
    <div class="buehne"><div class="zweiseiten">
      <section class="S"><h2>Spieler <output></output></h2><div class="hand"></div></section>
      <section class="B"><h2>Bank <output></output></h2><div class="hand"></div></section></div></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Worauf setzt du?">${WETTEN.map(([k, t, q]) => html`<button role="radio" data-a="${k}">${t}<small>${q}</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Karten geben</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const zeige = () => $$('.wahl button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.a === auf); b.disabled = laeuft; });
  $('.wahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { auf = b.dataset.a; zeige(); ton.chip(); } };
  const leer = () => $$('.hand', el).forEach((h) => (h.innerHTML = String(karte(null)) + karte(null)));
  const wert = (h) => h.reduce((a, k) => { const r = k % 13; return a + (r === 12 ? 1 : r >= 8 ? 0 : r + 2); }, 0) % 10;
  knopf.onclick = async () => {
    knopf.disabled = laeuft = true; e.sperre(true); zeige();
    $$('.sieg', el).forEach((s) => s.classList.remove('sieg'));
    const r = await ctx.zug('baccarat', { einsatz: e.cent, auf }, e.cent);
    if (r) {
      $$('.hand', el).forEach((h) => (h.innerHTML = '')); $$('output', el).forEach((o) => (o.textContent = ''));
      const folge = [['S', 0], ['B', 0], ['S', 1], ['B', 1], ['S', 2], ['B', 2]].filter(([s, i]) => i < r[s].length);
      for (const [s, i] of folge) {
        if (i === 2) await warte(dauer(450));
        $(`.${s} .hand`, el).append(bau(karte(r[s][i], { neu: true })));
        $(`.${s} output`, el).textContent = wert(r[s].slice(0, i + 1));
        ton.chip(); await warte(dauer(560));
      }
      if (r.sieger !== 'gleich') $(r.sieger === 'spieler' ? '.S' : '.B', el).classList.add('sieg');
      ctx.fertig(r, { spieler: 'Spieler gewinnt', bank: 'Bank gewinnt', gleich: 'Unentschieden' }[r.sieger]);
    }
    knopf.disabled = laeuft = false; e.sperre(false); zeige();
  };
  leer(); zeige();
}
