import { $, $$, bau, html, roh, dauer, einsatzFeld, komma, ton } from '../ui.js';
import { PFERDE } from '../odds.js';

const TRIKOT = ['#c8202f', '#2f6fb8', '#e8b44a', '#17131c', '#e58fb0', '#f8eed9'], FELL = ['#7a4422', '#4a2a18', '#a8703c', '#2b2430', '#c9a06a', '#8d8a92'];
const pferd = (i) => roh(`<svg viewBox="0 0 90 60" aria-hidden="true"><g fill="${FELL[i]}"><path d="M14 26q14-8 34-3l10-13 4-6 3 5 13 9-3 6-11-1-7 14q-3 9-14 8l-18-2q-12-3-11-17z"/><path class="b1" d="M22 38l-8 9 3 10h-5L9 47l6-13zM52 38l8 8 8 2-1 4-11-2-11-9z"/><path class="b2" d="M27 38l4 9-4 10h-5l3-10-5-9zM48 38l2 10-5 9h-5l4-10-3-9z"/></g><path d="M14 27Q3 27 2 40q6-7 14-7zM46 22L58 9l3 3-9 13z" fill="#1c1410"/><path d="M34 21l3-13q6-4 10 0l1 8-5 7z" fill="${TRIKOT[i]}"/><circle cx="44" cy="5" r="5" fill="${TRIKOT[i]}" stroke="#0004"/></svg>`);
export default function (el, ctx) {
  let wahl = 0, laeuft = false;
  el.append(bau(html`<div class="rennen"><div class="buehne filz wiese"><div class="bahnen">${PFERDE.map(([n], i) => html`<div class="bahn"><span class="nr" style="background:${TRIKOT[i]};color:${[2, 4, 5].includes(i) ? '#17131c' : '#fff'}">${i + 1}</span><div class="lauf"><div class="gaul" aria-label="${n}">${pferd(i)}</div></div></div>`)}</div></div>
    <div class="pult"><div class="wahl pferdewahl" role="radiogroup" aria-label="Pferd wählen">${PFERDE.map(([n, c], i) => html`<button role="radio" data-p="${i}">${i + 1}. ${n}<small>${komma(100 / c)}×, ${c} %</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Rennen starten</button>`);
  $('.pult', el).append(e.el, knopf);
  const zeige = () => $$('.pferdewahl button', el).forEach((b, i) => { b.setAttribute('aria-checked', i === wahl); b.disabled = laeuft; });
  $('.pferdewahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { wahl = +b.dataset.p; ton.chip(); zeige(); } };
  knopf.onclick = async () => {
    knopf.disabled = laeuft = true; e.sperre(true); zeige();
    $$('.platz1', el).forEach((b) => b.classList.remove('platz1'));
    const r = await ctx.zug('rennen', { einsatz: e.cent, pferd: wahl }, e.cent);
    if (r) {
      $('.bahnen', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('.bahnen', el).classList.add('galopp');
      const tick = setInterval(() => ton.spiel([[130, 0, 0.05], [110, 0.08, 0.05]], 'square', 0.03), 230);
      await Promise.all($$('.gaul', el).map((g, i) => {
        const platz = r.platz.indexOf(i), bild = [{ left: '0%', offset: 0 }];
        // Unterwegs wechselt die Führung zufällig, im Ziel stimmt die Reihenfolge.
        for (let s = 1; s < 6; s++) bild.push({ left: `${s * 15.5 + (Math.random() - 0.5) * 13 + (s > 4 ? (2.5 - platz) * 1.6 : 0)}%`, offset: s / 6 });
        bild.push({ left: `${100 - platz * 5.5}%`, offset: 1 });
        return g.animate(bild, { duration: dauer(6200), fill: 'forwards' }).finished.catch(() => {});
      }));
      clearInterval(tick);
      $('.bahnen', el).classList.remove('galopp');
      $$('.bahn', el)[r.platz[0]]?.classList.add('platz1');
      ctx.fertig(r, r.platz[0] === wahl ? `${PFERDE[wahl][0]} gewinnt` : `${PFERDE[r.platz[0]][0]} gewinnt, deins wird ${r.platz.indexOf(wahl) + 1}.`);
    }
    knopf.disabled = laeuft = false; e.sperre(false); zeige();
  };
  zeige();
}
