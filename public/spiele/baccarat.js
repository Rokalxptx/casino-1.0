import { gemeinsam } from './gemeinsam.js';
import { $, $$, bau, html, dauer, einsatzFeld, karte, ton, warte } from '../ui.js';

const WETTEN = [['spieler', 'Spieler', '2,03×'], ['gleich', 'Unentschieden', '10,51×'], ['bank', 'Bank', '1,97×']];
export default function (el, ctx) {
  let auf = 'spieler', laeuft = false, weg = false;
  el.append(bau(html`<div class="tisch">
    <div class="buehne"><div class="zweiseiten">
      <section class="S"><h2>Spieler <output></output></h2><div class="hand"></div></section>
      <section class="B"><h2>Bank <output></output></h2><div class="hand"></div></section></div></div>
    <div class="pult"><div class="wahl aufwas" role="radiogroup" aria-label="Worauf setzt du?">${WETTEN.map(([k, t, q]) => html`<button role="radio" data-a="${k}">${t}<small>${q}</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Karten geben</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const zeige = () => { $$('.aufwas button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.a === auf); b.disabled = laeuft || g.zu; }); e.sperre(laeuft || g.zu); if (!g.alle) { knopf.disabled = laeuft; knopf.textContent = 'Karten geben'; } g.male(laeuft); };
  const g = gemeinsam(el, ctx, 'baccarat', { knopf, vor: e.el, nach: knopf, wette: () => [e.cent, { einsatz: e.cent, auf }], text: (w) => `auf ${WETTEN.find(([k]) => k === w.auf)[1]}`, orte: (w) => [$(`[data-a=${w.auf}]`, el)], nimm(w, c) { auf = w.auf; e.setze(c); }, zeige, zeig: ablauf });
  $('.aufwas', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { auf = b.dataset.a; zeige(); ton.chip(); } };
  const leer = () => $$('.hand', el).forEach((h) => (h.innerHTML = String(karte(null)) + karte(null)));
  const wert = (h) => h.reduce((a, k) => { const r = k % 13; return a + (r === 12 ? 1 : r >= 8 ? 0 : r + 2); }, 0) % 10;
  /** Gibt die Karten, allein oder für alle. */
  async function ablauf(r) {
    if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    $$('.sieg', el).forEach((s) => s.classList.remove('sieg'));
      $$('.hand', el).forEach((h) => (h.innerHTML = '')); $$('output', el).forEach((o) => (o.textContent = ''));
      const folge = [['S', 0], ['B', 0], ['S', 1], ['B', 1], ['S', 2], ['B', 2]].filter(([s, i]) => i < r[s].length);
      for (const [s, i] of folge) {
        if (i === 2) await warte(dauer(450));
        $(`.${s} .hand`, el).append(bau(karte(r[s][i], { neu: true })));
        $(`.${s} output`, el).textContent = wert(r[s].slice(0, i + 1));
        ton.chip(); await warte(dauer(560)); if (weg) return null;
      }
      if (r.sieger !== 'gleich') $(r.sieger === 'spieler' ? '.S' : '.B', el).classList.add('sieg');
    return { spieler: 'Spieler gewinnt', bank: 'Bank gewinnt', gleich: 'Unentschieden' }[r.sieger];
  }
  knopf.onclick = async () => {
    if (laeuft || g.los()) return; laeuft = true; const c = e.cent; zeige();
    const r = await ctx.zug('baccarat', { einsatz: c, auf }, c);
    if (r) { const t = await ablauf(r); if (weg) return; ctx.fertig(r, t); }
    laeuft = false; zeige();
  };
  leer(); g.neu();
  return { get alle() { return g.alle; }, get frei() { return !g.laeuft; }, runde: g.runde, neu() { if (!laeuft) g.neu(); }, ende() { weg = true; g.ende(); } };
}
