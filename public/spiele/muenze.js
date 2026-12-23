import { $, bau, html, einsatzFeld, geld, zahl, ton } from '../ui.js';

export default function (el, ctx) {
  let warten = false, lage = 'kopf';
  el.append(bau(html`<div class="muenzwurf"><div class="buehne filz ocker"><div class="muenze"><div class="kopf"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="36" r="17" fill="#9a6410"/><path d="M20 84q2-28 30-28t30 28z" fill="#9a6410"/><path d="M31 23l5-13 8 8 6-11 6 11 8-8 5 13z" fill="#fff3c9"/></svg></div><div class="zahlseite">0</div></div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), start = bau(html`<button class="haupt">Einsatz hinlegen</button>`), zuege = bau(html`<div class="zuege drei"><button class="haupt" data-s="kopf">Kopf</button><button class="haupt" data-s="zahl">Zahl</button><button class="leise" data-s=""></button></div>`);
  $('.pult', el).append(e.el, start, zuege);
  const m = $('.muenze', el);
  function zeige() {
    const r = ctx.ich.muenze;
    e.el.hidden = start.hidden = !!r; zuege.hidden = !r;
    start.disabled = warten; e.sperre(warten);
    for (const b of zuege.children) b.disabled = warten;
    if (!r) { $('.info', el).textContent = 'Jeder richtige Tipp verdoppelt. Ein falscher, und alles ist weg.'; return; }
    const da = r.bet * 2 ** r.n;
    zuege.children[2].textContent = r.n ? `${geld(da)} mitnehmen` : 'Erst werfen'; zuege.children[2].disabled = warten || !r.n;
    $('.info', el).textContent = r.n ? `${r.n} richtig in Folge, ${zahl(2 ** r.n)}× Einsatz. Nächster Wurf: ${geld(da * 2)} oder nichts.` : `${geld(r.bet)} liegen auf dem Tisch. Kopf oder Zahl?`;
  }
  start.onclick = async () => { if (warten) return; warten = true; zeige(); const c = e.cent, r = await ctx.zug('muenze.start', { einsatz: c }, c); if (r) { ton.chip(); ctx.zeigeGeld(); } warten = false; zeige(); };
  zuege.onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b || warten) return;
    warten = true; for (const x of zuege.children) x.disabled = true;
    const r = await ctx.zug(b.dataset.s ? 'muenze.wurf' : 'muenze.cash', { seite: b.dataset.s });
    if (r?.seite) {
      ton.spiel([[2100, 0, 0.25], [3150, 0, 0.3]], 'sine', 0.05);
      const von = lage === 'kopf' ? 0 : 180, nach = 360 * 5 + (r.seite === 'kopf' ? 0 : 180);
      const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1500;
      await m.animate([{ transform: `translateY(0) rotateX(${von}deg)` }, { transform: `translateY(-90px) rotateX(${(von + nach) / 2}deg)`, easing: 'ease-in' }, { transform: `translateY(0) rotateX(${nach}deg)` }], { duration: ms, easing: 'ease-out' }).finished.catch(() => {});
      lage = r.seite; m.style.transform = `rotateX(${lage === 'kopf' ? 0 : 180}deg)`;
    }
    if (r?.fertig) ctx.fertig(r, r.zurueck ? `${zahl(r.mult)}× mitgenommen` : `Es ist ${r.seite === 'kopf' ? 'Kopf' : 'Zahl'}`);
    else if (r) { ton.gewinn(); ctx.zeigeGeld(); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); } };
}
