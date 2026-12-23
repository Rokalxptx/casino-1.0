import { $, bau, html, dauer, einsatzFeld, geld, karte, ton, warte } from '../ui.js';
import { bjSumme } from '../odds.js';

const summe = (k) => { const { s, soft } = bjSumme(k); return soft && s < 21 ? `${s - 10}/${s}` : s; };
export default function (el, ctx) {
  let warten = false, gelegt = new Set(), deckt = false;
  el.append(bau(html`<div class="tisch"><div class="buehne">
    <section class="dealer"><h2>Croupier <output></output></h2><div class="hand"></div></section>
    <p class="regel">Blackjack zahlt 3 zu 2</p>
    <div class="haende"></div></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), geben = bau(html`<button class="haupt">Karten geben</button>`);
  const zuege = bau(html`<div class="zuege"><button class="haupt" data-z="karte">Karte</button><button class="haupt" data-z="halten">Halten</button><button class="leise" data-z="doppeln">Verdoppeln</button><button class="leise" data-z="teilen">Teilen</button></div>`);
  $('.pult', el).append(e.el, geben, zuege);
  // Nur Karten, die gerade neu dazugekommen sind, werden animiert; beim Geben immer abwechselnd.
  const legen = (karten, wo, erste) => karten.map((k, i) => {
    const id = `${wo}:${i}:${k}`, neu = !gelegt.has(id), umdrehen = neu && wo === 'D' && k != null && gelegt.has(`D:${i}:null`);
    gelegt.add(id);
    return karte(k, { neu: neu && !umdrehen, dreh: umdrehen, i: erste ? i * 2 + (wo === 'D' ? 1 : 0) : 0 });
  });
  function tisch(D, H, aktiv, zu) {
    const erste = !gelegt.size;
    $('.dealer .hand', el).innerHTML = legen(zu ? [...D, null] : D, 'D', erste).join('');
    $('.dealer output', el).textContent = D.length ? summe(D) : '';
    $('.haende', el).innerHTML = H.map((h, i) => html`<section class="${i === aktiv && H.length > 1 ? 'aktiv' : ''} ${h.aus || ''}"><div class="hand">${legen(h.k, 'H' + i, erste)}</div><h2><output>${summe(h.k)}</output>${geld(h.bet)}${h.aus ? html`<b>${h.aus}</b>` : ''}</h2></section>`).join('');
    return erste;
  }
  function zeige() {
    const r = ctx.ich.bj, sp = r && !deckt;
    e.el.hidden = geben.hidden = !!sp; zuege.hidden = !sp;
    geben.disabled = warten; e.sperre(warten);
    if (r) for (const b of zuege.children) b.disabled = warten || (b.dataset.z in r.darf && !r.darf[b.dataset.z]);
  }
  async function schluss(r) {
    const erste = !gelegt.size, offen = r.H.map(({ k, bet }) => ({ k, bet }));
    // Erst liegt die eigene Hand, dann deckt der Croupier Karte für Karte auf.
    tisch(r.D.slice(0, 1), offen, -1, true); ton.chip(); await warte(dauer(erste ? 1250 : 520));
    for (let n = 2; n <= r.D.length; n++) { tisch(r.D.slice(0, n), offen, -1); ton.chip(); await warte(dauer(820)); }
    tisch(r.D, r.H, -1);
    ctx.fertig(r, r.H.length === 1 ? { blackjack: 'Blackjack', 'überkauft': 'Überkauft', gewonnen: 'Gewonnen', verloren: 'Verloren', unentschieden: 'Unentschieden' }[r.H[0].aus] : `${r.H.filter((h) => h.aus === 'gewonnen').length} von ${r.H.length} Händen gewonnen`);
  }
  async function mach(aktion, daten, abzug) {
    if (warten) return;
    warten = true; zeige();
    const r = await ctx.zug(aktion, daten, abzug);
    if (r) {
      ton.chip();
      if (aktion === 'bj.start') gelegt = new Set();
      if (r.fertig) await schluss(r);
      else { const b = ctx.ich.bj, erste = tisch(b.D, b.H, b.i, true); ctx.zeigeGeld(); await warte(dauer(erste ? 900 : 380)); }
    }
    warten = false; zeige();
  }
  geben.onclick = () => { const c = e.cent; mach('bj.start', { einsatz: c }, c); };
  zuege.onclick = (ev) => { const z = ev.target.closest('button')?.dataset.z; if (z) mach('bj.zug', { zug: z }); };
  function neu() { if (warten) return; const b = ctx.ich.bj; if (b) tisch(b.D, b.H, b.i, true); zeige(); }
  $('.dealer .hand', el).innerHTML = String(karte(null)) + karte(null);
  $('.haende', el).innerHTML = html`<section><div class="hand">${karte(null)}${karte(null)}</div></section>`;
  neu();
  return { neu };
}
