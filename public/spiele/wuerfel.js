import { $, $$, bau, html, dauer, einsatzFeld, komma, merke, ton } from '../ui.js';
import { WUERFEL_MIN, WUERFEL_MAX } from '../odds.js';

export default function (el, ctx) {
  let chance = Math.min(WUERFEL_MAX, Math.max(WUERFEL_MIN, +merke('chance') || 50)), hoch = false;
  el.append(bau(html`<div class="wuerfel"><div class="buehne filz stahl"><output class="mult">50,00</output><div class="skala"><i class="gut"></i><i class="nadel"></i></div><div class="striche"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Richtung"><button role="radio" data-h=""></button><button role="radio" data-h="1"></button></div><div class="regler"><label for="chance">Gewinnchance: <output class="ch"></output></label><input type="range" id="chance" min="${WUERFEL_MIN}" max="${WUERFEL_MAX}"></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Würfeln</button>`), regler = $('#chance', el);
  $('.pult', el).append(e.el, knopf);
  regler.value = chance;
  function zeige() {
    $('.ch', el).textContent = `${chance} %, zahlt ${komma(100 / chance)}×`;
    const [a, b] = $$('.wahl button', el);
    a.textContent = `Unter ${chance}`; b.textContent = `Ab ${100 - chance}`;
    a.setAttribute('aria-checked', !hoch); b.setAttribute('aria-checked', hoch);
    $('.gut', el).style.cssText = `left:${hoch ? 100 - chance : 0}%;width:${chance}%`;
  }
  regler.oninput = () => { chance = +regler.value; merke('chance', chance); zeige(); };
  $('.wahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b && !knopf.disabled) { hoch = !!b.dataset.h; ton.chip(); zeige(); } };
  knopf.onclick = async () => {
    knopf.disabled = regler.disabled = true; e.sperre(true);
    const anz = $('.mult', el); anz.className = 'mult';
    const r = await ctx.zug('wuerfel', { einsatz: e.cent, chance, hoch }, e.cent);
    if (r) {
      const flackern = setInterval(() => { anz.textContent = komma(Math.random() * 100); ton.tick(); }, 60), n = $('.nadel', el);
      await n.animate([{ left: n.style.left || '50%' }, { left: `${Math.random() * 100}%` }, { left: `${r.wurf / 100}%` }], { duration: dauer(900), easing: 'ease-out' }).finished.catch(() => {});
      clearInterval(flackern);
      n.style.left = `${r.wurf / 100}%`; anz.textContent = komma(r.wurf / 100); anz.classList.add(r.ok ? 'ja' : 'nein');
      ctx.fertig(r, komma(r.wurf / 100));
    }
    knopf.disabled = regler.disabled = false; e.sperre(false);
  };
  zeige();
}
