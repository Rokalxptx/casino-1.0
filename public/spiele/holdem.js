import { $, bau, html, dauer, einsatzFeld, geld, karte, ton, warte } from '../ui.js';
import { HOLDEM, besteHand, handName } from '../odds.js';

export default function (el, ctx) {
  let warten = false, da = new Set();
  el.append(bau(html`<div class="tisch holdem"><div class="buehne">
    <section class="seite er"><h2>Croupier <b></b></h2><div class="hand"></div></section>
    <div class="brettkarten"></div>
    <section class="seite ich"><div class="hand"></div><h2>Du <b></b></h2></section><p class="info"></p></div>
    <div class="pult"><ul class="gewinnplan" aria-label="Ante-Gewinn">${HOLDEM.map(([n, m]) => html`<li><span>${n}</span><b>${m}×</b></li>`)}</ul></div></div>`));
  const e = einsatzFeld(ctx), geben = bau(html`<button class="haupt">Karten geben</button>`);
  const zuege = bau(html`<div class="zuege"><button class="haupt" data-z="mit"></button><button class="leise" data-z="raus">Aussteigen</button></div>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(geben, zuege); $('label', e.el).textContent = 'Ante';
  const eine = (k, wo, i, { beste, v = 0 } = {}) => {
    const id = `${wo}${i}:${k}`, neu = !da.has(id), dreh = neu && k != null && da.has(`${wo}${i}:null`); da.add(id);
    return html`<div class="${beste ? (beste.includes(k) ? 'zaehlt' : 'blass') : ''}">${karte(k, { neu: neu && !dreh, dreh, i: v })}</div>`;
  };
  function tisch({ H, B, D, beste, ich = '', er = '' }) {
    const erste = !da.size;
    $('.ich .hand', el).innerHTML = H.map((k, i) => eine(k, 'H', i, { beste, v: erste ? i * 2 : 0 })).join('');
    $('.er .hand', el).innerHTML = (D || [null, null]).map((k, i) => eine(k, 'D', i, { v: erste ? i * 2 + 1 : D ? i : 0, beste: D && beste ? beste : null })).join('');
    $('.brettkarten', el).innerHTML = [0, 1, 2, 3, 4].map((i) => (i < B.length ? eine(B[i], 'B', i, { beste, v: erste ? 4 + i : 0 }) : html`<div class="leerkarte"></div>`)).join('');
    $('.ich h2 b', el).textContent = ich; $('.er h2 b', el).textContent = er;
  }
  function zeige() {
    const r = ctx.ich.holdem;
    e.el.hidden = geben.hidden = !!r; zuege.hidden = !r; geben.disabled = warten; e.sperre(warten);
    for (const b of zuege.children) b.disabled = warten;
    if (r) { zuege.children[0].textContent = `Mitgehen, ${geld(r.bet * 2)}`; $('.info', el).textContent = `${geld(r.bet)} Ante liegen auf dem Tisch. Mitgehen kostet noch einmal ${geld(r.bet * 2)}.`; }
  }
  const offen = (r) => tisch({ H: r.H, B: r.B, ich: handName(besteHand([...r.H, ...r.B]).w) });
  async function start() {
    if (warten) return; warten = true; zeige();
    const c = e.cent, r = await ctx.zug('holdem.start', { einsatz: c }, c);
    if (r) { da = new Set(); ton.chip(); offen(ctx.ich.holdem); ctx.zeigeGeld(); await warte(dauer(1400)); }
    warten = false; zeige();
  }
  async function zug(z) {
    if (warten) return; warten = true; zeige();
    const bet = ctx.ich.holdem.bet, r = await ctx.zug('holdem.zug', { zug: z }, z === 'mit' ? bet * 2 : 0);
    if (r) {
      $('.info', el).textContent = '';
      if (r.raus) { $('.ich .hand', el).classList.add('blass'); ctx.fertig(r, 'Ausgestiegen'); await warte(dauer(500)); $('.ich .hand', el).classList.remove('blass'); } else {
        for (const n of [4, 5]) { tisch({ H: r.H, B: r.B.slice(0, n), ich: handName(besteHand([...r.H, ...r.B.slice(0, n)]).w) }); ton.chip(); await warte(dauer(1000)); }
        tisch({ H: r.H, B: r.B, D: r.D, ich: handName(r.ich.w), er: handName(r.er.w) }); ton.chip(); await warte(dauer(1250));
        tisch({ H: r.H, B: r.B, D: r.D, ich: handName(r.ich.w), er: r.qualifiziert ? handName(r.er.w) : `${handName(r.er.w)}, nicht qualifiziert`, beste: r.qualifiziert && r.sieger === 'er' ? r.er.k : r.ich.k });
        ctx.fertig(r, !r.qualifiziert ? 'Croupier hat nichts' : r.sieger === 'ich' ? `${handName(r.ich.w)} gewinnt` : r.sieger === 'er' ? `Croupier hat ${handName(r.er.w)}` : 'Geteilter Topf');
      }
    }
    warten = false; zeige();
  }
  geben.onclick = start; zuege.onclick = (ev) => { const b = ev.target.closest('button'); if (b) zug(b.dataset.z); };
  function neu() { if (warten) return; if (ctx.ich.holdem) offen(ctx.ich.holdem); zeige(); }
  tisch({ H: [null, null], B: [] }); da = new Set(); $('.info', el).textContent = 'Du brauchst den dreifachen Ante auf dem Konto, damit du mitgehen kannst.'; neu();
  return { neu };
}
