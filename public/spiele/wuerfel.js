import { $, $$, bau, html, dauer, einsatzFeld, komma, merke, ton } from '../ui.js';
import { WUERFEL_MIN, WUERFEL_MAX } from '../odds.js';
import { wuerfelbahn } from '../drei/wuerfelbahn.js';

export default function (el, ctx) {
  let chance = Math.min(WUERFEL_MAX, Math.max(WUERFEL_MIN, +merke('chance') || 50)), hoch = false, bahn = null, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="stadt"></div><output class="mult">50,00</output><div class="skala"><i class="gut"></i><i class="nadel"></i></div><div class="striche"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Richtung"><button role="radio" data-h=""></button><button role="radio" data-h="1"></button></div><div class="regler"><label for="chance"><span>Gewinnchance: <output class="ch"></output></span></label><input type="range" id="chance" min="${WUERFEL_MIN}" max="${WUERFEL_MAX}"></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Würfeln</button>`), regler = $('#chance', el);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  regler.value = chance;
  function zeige() {
    $('.ch', el).textContent = `${chance} %, zahlt ${komma(100 / chance)}×`;
    const [a, b] = $$('.wahl button', el);
    a.textContent = `Unter ${chance}`; b.textContent = `Ab ${100 - chance}`;
    a.setAttribute('aria-checked', !hoch); b.setAttribute('aria-checked', hoch);
    $('.gut', el).style.cssText = `left:${hoch ? 100 - chance : 0}%;width:${chance}%`; bahn?.grenze(chance, hoch);
  }
  regler.oninput = () => { chance = +regler.value; merke('chance', chance); zeige(); };
  $('.wahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b && !knopf.disabled) { hoch = !!b.dataset.h; ton.chip(); zeige(); } };
  knopf.onclick = async () => {
    knopf.disabled = regler.disabled = true; e.sperre(true);
    const anz = $('.mult', el); anz.className = 'mult';
    const r = await ctx.zug('wuerfel', { einsatz: e.cent, chance, hoch }, e.cent);
    if (r) {
      const flackern = setInterval(() => { anz.textContent = komma(Math.random() * 100); ton.tick(); }, 60), n = $('.nadel', el);
      if (bahn) await bahn.wirf(r.wurf / 100, r.ok); else await n.animate([{ left: n.style.left || '50%', transform: 'translateY(0) rotate(0)' }, { left: `${Math.random() * 100}%`, transform: 'translateY(-70px) rotate(420deg)', offset: 0.4 }, { left: `${r.wurf / 100 + (Math.random() - 0.5) * 14}%`, transform: 'translateY(0) rotate(690deg)', offset: 0.7, easing: 'ease-out' }, { transform: 'translateY(-16px) rotate(730deg)', offset: 0.84, easing: 'ease-in' }, { left: `${r.wurf / 100}%`, transform: 'translateY(0) rotate(720deg)' }], { duration: dauer(1250), easing: 'cubic-bezier(.3,.6,.4,1)' }).finished.catch(() => {});
      clearInterval(flackern); if (weg) return;
      n.style.left = `${r.wurf / 100}%`; anz.textContent = komma(r.wurf / 100); anz.classList.add(r.ok ? 'ja' : 'nein');
      ctx.fertig(r, komma(r.wurf / 100));
    }
    knopf.disabled = regler.disabled = false; e.sperre(false);
  };
  zeige();
  wuerfelbahn($('.stadt', el)).then((x) => { if (!x) return; if (weg) return x.ende(); bahn = x; $('.buehne', el).classList.add('mit3d'); zeige(); });
  return { ende() { weg = true; bahn?.ende(); } };
}
