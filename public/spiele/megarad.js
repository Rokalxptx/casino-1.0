import { $, $$, bau, bild, html, dauer, geld, ton, warte } from '../ui.js';
import { MEGARAD, MEGA_QUOTEN } from '../odds.js';
import { gluecksrad } from '../rad.js';
import { funken } from '../funken.js';
import { kurz } from './roulette.js';

const CHIPS = [100, 500, 1000, 5000, 25000, 100000];
const FARBE = { 2: '#1f7dff', 4: '#12b866', 6: '#ff8a1e', 12: '#a23bff', 24: '#ff2f5a', 48: '#ffc93a' };
const mal = MEGA_QUOTEN.map((q) => MEGARAD.filter((x) => x === q).length);

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 500, laeuft = false, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="megaplatz">${bild('spiel/megarad', 'Rad mit 53 Feldern')}<output class="megamal" hidden></output></div>
      <ol class="verlauf mega" aria-label="Letzte Felder"></ol>
      <div class="megafelder">${MEGA_QUOTEN.map((q, i) => html`<button class="z" data-k="${q}" style="--m:${FARBE[q]}" aria-label="Auf ${q} setzen"><b>${q}×</b><small>${mal[i]} von 53</small></button>`)}</div></div>
    <div class="pult"><div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <div class="knoepfe"><button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="leer">Abräumen</button><button class="leise breit" data-t="nochmal">Letzte Wette</button><button class="haupt" data-t="los"></button></div>
      <p class="info">Auf ×2 und ×3 dreht das Rad noch einmal, und deine Quote wird verdoppelt oder verdreifacht.</p></div></div>`));
  const f = funken($('.buehne', el)), rad = gluecksrad($('.megaplatz', el), { n: MEGARAD.length, modell: (M) => M.megarad(MEGARAD), weite: 12.4, runden: 3, dauerMs: 7800 });
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0), taste = (t) => $(`[data-t=${t}]`, el);
  function zeige() {
    $$('.z', el).forEach((x) => { const c = wetten[x.dataset.k], j = $('.jeton', x); if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else x.append(bau(html`<span class="jeton">${kurz(c)}</span>`)); });
    $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip)); const s = summe();
    taste('los').textContent = s ? `${geld(s)} setzen und drehen` : 'Setz auf ein Feld'; taste('los').disabled = !s || laeuft; taste('nochmal').disabled = laeuft || !summe(letzte); taste('zurueck').disabled = laeuft || !verlauf.length; taste('leer').disabled = laeuft || !s;
  }
  const male = () => { $('.verlauf', el).innerHTML = ctx.ich.megas.map((q) => html`<li style="--m:${FARBE[q]}">${q}</li>`).join(''); };
  async function los() {
    laeuft = true; zeige(); $$('.treffer', el).forEach((x) => x.classList.remove('treffer')); const mm = $('.megamal', el); mm.hidden = true;
    const w = { ...wetten }, r = await ctx.zug('megarad', { wetten: w }, summe());
    if (r) {
      letzte = w; if (innerWidth < 1080) $('.megaplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      let m = 1;
      for (const i of r.felder) {
        await rad.drehe(i); if (weg) return; const q = MEGARAD[i];
        if (typeof q === 'string') { m *= +q[1]; mm.textContent = `Alles ×${m}`; mm.hidden = false; mm.classList.remove('huepf'); void mm.offsetWidth; mm.classList.add('huepf'); ton.gross(); const p = $('.megaplatz', el); f.knall(p.clientWidth / 2, p.clientHeight * 0.2, '#ffd24a', 60, 420); await warte(dauer(1300)); if (weg) return; }
      }
      $(`.z[data-k="${r.quote}"]`, el).classList.add('treffer'); male(); wetten = {}; verlauf = [];
      ctx.fertig(r, `${r.quote}${r.mult > 1 ? ` mal ${r.mult}` : ''}`);
    }
    laeuft = false; zeige();
  }
  el.onclick = (ev) => {
    const x = ev.target.closest('button'); if (!x || laeuft) return;
    const lege = (neu) => { if (summe(neu) > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.'); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); } else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; } else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {}; else if (x.dataset.t === 'nochmal') lege({ ...letzte }); else if (x.dataset.t === 'los') return los();
    zeige();
  };
  zeige(); male();
  return { neu() { if (!laeuft) male(); }, ende() { weg = true; rad.ende(); f.ende(); } };
}
