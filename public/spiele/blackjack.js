import { $, bau, html, dauer, einsatzFeld, geld, karte, ton, warte } from '../ui.js';
import { bjSumme } from '../odds.js';

const summe = (k) => { const { s, soft } = bjSumme(k); return soft && s < 21 ? `${s - 10}/${s}` : s; };
export default function (el, ctx) {
  let warten = false, gelegt = new Set();
  el.append(bau(html`<div class="blackjack"><div class="buehne filz petrol">
    <section class="dealer"><h2>Croupier <output></output></h2><div class="hand"></div></section>
    <p class="regel">Blackjack zahlt 3 zu 2. Der Croupier steht auf 17.</p>
    <div class="haende"></div></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), geben = bau(html`<button class="haupt">Karten geben</button>`);
  const zuege = bau(html`<div class="zuege"><button class="haupt" data-z="karte">Karte</button><button class="haupt" data-z="halten">Halten</button><button class="leise" data-z="doppeln">Verdoppeln</button><button class="leise" data-z="teilen">Teilen</button></div>`);
  $('.pult', el).append(e.el, geben, zuege);
  // Nur Karten, die gerade neu dazugekommen sind, werden animiert.
  const legen = (karten, wo) => karten.map((k, i) => {
    const id = `${wo}:${i}:${k}`, neu = !gelegt.has(id);
    gelegt.add(id);
    return karte(k, { neu, i: neu ? i % 2 : 0 });
  });
  function tisch(D, H, aktiv, zu) {
    $('.dealer .hand', el).innerHTML = legen(zu ? [...D, null] : D, 'D').join('');
    $('.dealer output', el).textContent = D.length ? summe(D) : '';
    $('.haende', el).innerHTML = H.map((h, i) => html`<section class="${i === aktiv && H.length > 1 ? 'aktiv' : ''} ${h.aus || ''}"><div class="hand">${legen(h.k, 'H' + i)}</div><h2><output>${summe(h.k)}</output> ${geld(h.bet)}${h.aus ? html` <b>${h.aus}</b>` : ''}</h2></section>`).join('');
  }
  function zeige() {
    const r = ctx.ich.bj;
    e.el.hidden = geben.hidden = !!r; zuege.hidden = !r;
    geben.disabled = warten;
    if (r) for (const b of zuege.children) b.disabled = warten || (b.dataset.z in r.darf && !r.darf[b.dataset.z]);
  }
  async function schluss(r) {
    // Croupier deckt Karte für Karte auf.
    for (let n = 2; n <= r.D.length; n++) {
      tisch(r.D.slice(0, n), r.H.map(({ k, bet }) => ({ k, bet })), -1);
      ton.chip(); await warte(dauer(650));
    }
    tisch(r.D, r.H, -1);
    ctx.fertig(r, r.H.length === 1 ? { blackjack: 'Blackjack', 'überkauft': 'Überkauft', gewonnen: 'Gewonnen', verloren: 'Verloren', unentschieden: 'Unentschieden' }[r.H[0].aus] : `${r.H.filter((h) => h.aus === 'gewonnen').length} von ${r.H.length} Händen gewonnen`);
  }
  async function mach(aktion, daten, abzug) {
    if (warten) return;
    warten = true; zeige();
    const r = await ctx.zug(aktion, daten, abzug);
    if (r) {
      ton.chip();
      if (r.fertig) await schluss(r);
      else { const b = ctx.ich.bj; tisch(b.D, b.H, b.i, true); ctx.zeigeGeld(); await warte(dauer(250)); }
    }
    warten = false; zeige();
  }
  geben.onclick = () => { gelegt = new Set(); const c = e.cent; mach('bj.start', { einsatz: c }, c); };
  zuege.onclick = (ev) => { const z = ev.target.closest('button')?.dataset.z; if (z) mach('bj.zug', { zug: z }); };
  function neu() { if (warten) return; const b = ctx.ich.bj; if (b) tisch(b.D, b.H, b.i, true); zeige(); }
  $('.dealer .hand', el).innerHTML = String(karte(null)) + karte(null);
  $('.haende', el).innerHTML = html`<section><div class="hand">${karte(null)}${karte(null)}</div></section>`;
  neu();
  return { neu };
}
