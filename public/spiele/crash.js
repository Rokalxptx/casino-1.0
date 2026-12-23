import { $, bau, html, einsatzFeld, geld, komma, ton, warte } from '../ui.js';
import { CRASH_K, crashMult } from '../odds.js';

export default function (el, ctx) {
  let start = 0, lauf = false, weg = false, abbruch;
  el.append(bau(html`<div class="crash"><div class="buehne filz orange">
    <ol class="verlauf" aria-label="Letzte Runden"></ol>
    <output class="mult">1,00×</output>
    <svg viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true"><path class="flaeche"/><path class="kurve"/></svg><div class="rakete"><svg viewBox="-20 -28 40 62" aria-hidden="true"><path d="M0-24c12 10 12 26 8 38H-8C-12 2-12-14 0-24z" fill="#fbf3e2"/><circle cy="-4" r="5" fill="#17131c"/><path d="M-8 4l-9 14 10-4zM8 4l9 14-10-4z" fill="#8f1524"/><path class="feuer" d="M-5 15L0 32 5 15z" fill="#ffd34d"/></svg></div></div>
    <div class="pult"><div class="auto"><label for="auto">Automatisch aussteigen bei</label><div class="feld"><input id="auto" inputmode="decimal" placeholder="aus" autocomplete="off"><span>×</span></div></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Starten</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const anz = $('.mult', el), buehne = $('.buehne', el);
  const historie = () => { $('.verlauf', el).innerHTML = ctx.ich.crashs.map((c) => html`<li class="${c >= 2 ? 'hoch' : ''}">${komma(c)}×</li>`).join(''); };
  function male(ms) {
    const T = Math.max(ms, 5000), M = Math.max(crashMult(ms), 2) - 1;
    let d = 'M0 292';
    const P = (t) => [(t / T) * 540, 292 - ((crashMult(t) - 1) / M) * 240];
    for (let i = 1; i <= 40; i++) { const [a, b] = P((ms * i) / 40); d += `L${a.toFixed(1)} ${b.toFixed(1)}`; }
    const [px, py] = P(ms);
    $('.kurve', el).setAttribute('d', d); $('.flaeche', el).setAttribute('d', d + `L${px.toFixed(1)} 300L0 300Z`);
    const winkel = Math.atan2((buehne.clientWidth / 600) * 540 / T, ((CRASH_K / 1000) * crashMult(ms) / M) * 240 * (buehne.clientHeight / 300)) * 57.3;
    $('.rakete', el).style.cssText = `left:${px / 6}%;top:${py / 3}%;transform:translate(-50%,-60%) rotate(${winkel}deg)`;
  }
  function bild() {
    if (!lauf || weg) return;
    const ms = Math.max(0, performance.now() - start), m = crashMult(ms);
    anz.textContent = komma(Math.floor(m * 100) / 100) + '×';
    knopf.textContent = `Raus mit ${geld(Math.floor(ctx.ich.crash ? ctx.ich.crash.bet * m : 0))}`;
    male(ms);
    requestAnimationFrame(bild);
  }
  function schluss(r) {
    if (!lauf) return;
    lauf = false; abbruch?.abort();
    knopf.disabled = false; knopf.textContent = 'Starten'; e.sperre(false); $('#auto', el).disabled = false;
    historie();
    if (!r) { ctx.zeigeGeld(); return; }
    anz.textContent = komma(Math.floor((r.mult || r.punkt) * 100) / 100) + '×';
    buehne.classList.add(r.mult ? 'raus' : 'geplatzt');
    ctx.fertig(r, r.mult ? `Ausgestiegen bei ${komma(r.mult)}×, Absturz bei ${komma(r.punkt)}×` : `Abgestürzt bei ${komma(r.punkt)}×`);
  }
  async function flieg() {
    lauf = true; start = performance.now() - ctx.ich.crash.seit;
    buehne.classList.remove('raus', 'geplatzt');
    e.sperre(true); $('#auto', el).disabled = true; knopf.disabled = false;
    requestAnimationFrame(bild);
    abbruch = new AbortController();
    const ich = abbruch;
    while (lauf && !weg && ich === abbruch) {
      const a = await ctx.crashEnde(ich.signal);
      if (!lauf || weg || ich !== abbruch) return;
      if (a && !a.ich.crash) return schluss(a.result);
      await warte(1000);
    }
  }
  knopf.onclick = async () => {
    knopf.disabled = true;
    if (lauf) { const r = await ctx.zug('crash.cash'); if (r) schluss(r); else if (lauf) knopf.disabled = false; return; }
    const s = $('#auto', el).value.trim().replace(',', '.');
    const c = e.cent, r = await ctx.zug('crash.start', { einsatz: c, auto: s ? Number(s) : null }, c);
    if (!r) { knopf.disabled = false; return; }
    ton.chip(); ctx.zeigeGeld();
    if (ctx.ich.crash) flieg(); else { lauf = true; const a = await ctx.crashEnde(); schluss(a?.result); }
  };
  historie(); male(0);
  if (ctx.ich.crash) flieg();
  return { ende() { weg = true; abbruch?.abort(); } };
}
