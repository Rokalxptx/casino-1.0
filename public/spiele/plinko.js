import { $, $$, bau, html, dauer, einsatzFeld, merke, ton } from '../ui.js';
import { PLINKO } from '../odds.js';

const R = 12, DX = 30, DY = 27;
const x = (reihe, i) => 200 + (i - reihe / 2) * DX, y = (reihe) => 24 + reihe * DY;
const farbe = (m) => (m >= 100 ? '#c8202f' : m >= 25 ? '#e0532a' : m >= 11 ? '#e8932f' : m >= 10 ? '#d9b04a' : '#7d6a8f');

export default function (el, ctx) {
  let risiko = merke('plinko') || 'mittel', offen = 0;
  if (!PLINKO[risiko]) risiko = 'mittel';
  el.append(bau(html`<div class="plinko">
    <div class="buehne filz pflaume"><svg viewBox="0 0 400 392" role="img" aria-label="Plinko-Brett">
      ${Array.from({ length: R }, (_, r) => Array.from({ length: r + 1 }, (_, i) => html`<circle cx="${x(r, i)}" cy="${y(r) + 14}" r="3.6" fill="#f8eed9"/>`))}
      <g class="faecher"></g><g class="baelle"></g></svg></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Risiko">${[['niedrig', 'Feige'], ['mittel', 'Normal'], ['hoch', 'Wahnsinnig']].map(([k, t]) => html`<button role="radio" data-r="${k}">${t}</button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Ball fallen lassen</button>`);
  $('.pult', el).append(e.el, knopf);
  function plan() {
    $$('.wahl button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.r === risiko); b.disabled = offen > 0; });
    $('.faecher', el).innerHTML = PLINKO[risiko].map((m, i) => html`<g transform="translate(${x(R, i)} 368)"><rect x="-14" y="-13" width="28" height="26" rx="5" fill="${farbe(m)}"/><text font-size="${m >= 1000 ? 10.5 : 12.5}" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${String(m / 10).replace('.', ',')}</text></g>`).join('');
  }
  $('.wahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b && !offen) { risiko = b.dataset.r; merke('plinko', risiko); plan(); } };
  knopf.onclick = async () => {
    knopf.disabled = true; offen++; plan();
    const r = await ctx.zug('plinko', { einsatz: e.cent, risiko }, e.cent);
    if (r) {
      const ball = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ball.setAttribute('r', 7); ball.setAttribute('fill', '#ffd34d'); ball.setAttribute('stroke', '#8a5a00');
      $('.baelle', el).append(ball);
      let i = 0;
      const bild = [{ transform: `translate(200px,0px)`, easing: 'ease-in' }];
      r.weg.forEach((w, n) => {
        bild.push({ transform: `translate(${x(n, i)}px,${y(n) + 4}px)`, easing: 'ease-out' });
        i += w;
        bild.push({ transform: `translate(${(x(n, i - w) + x(n + 1, i)) / 2}px,${y(n) + 1}px)`, easing: 'ease-in' });
      });
      bild.push({ transform: `translate(${x(R, i)}px,352px)` });
      const t = setInterval(() => ton.tick(), 210);
      await ball.animate(bild, { duration: dauer(2700), fill: 'forwards' }).finished.catch(() => {});
      clearInterval(t);
      ball.remove();
      const f = $$('.faecher g', el)[r.fach];
      f?.firstElementChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], 260);
      ctx.fertig(r, `${String(r.mult).replace('.', ',')}× Einsatz`);
    }
    offen--; knopf.disabled = false; plan();
  };
  plan();
}
