// Pfand sammeln: das kleine Spiel für alle, die pleite sind.
import { $, bau, bild, html, geld, ton, warte } from './ui.js';
import { PFAND_CENT, PFAND_MAX } from './odds.js';

export function pfandSeite(haupt, ctx, spruch) {
  let n = 0, laeuft = false, weg = false, uhr;
  const el = bau(html`<div class="pfand"><header><h1>Pfand sammeln</h1><p class="gross">Pro Flasche ${PFAND_CENT} Cent. Hinter dem Casino liegt genug davon.</p></header><div class="hof"><div class="hofinfo"><b><output>0</output> von ${PFAND_MAX}</b><i><s></s></i></div><div class="start"><p></p><button class="haupt gross">Losgehen</button></div></div></div>`);
  haupt.append(el); const hof = $('.hof', el), start = $('.start', el), knopf = $('button', start), text = $('p', start);
  const darf = () => ctx.ich.bal + ctx.ich.imSpiel < 100;
  const zeige = (t) => { start.hidden = laeuft; text.textContent = t; const a = $('a', start); a?.remove(); knopf.hidden = !darf(); if (!darf()) start.append(bau(html`<a class="knopf haupt gross" href="#">Zurück an die Tische</a>`)); };
  function flasche() {
    const b = bau(html`<button class="flasche" style="left:${(6 + Math.random() * 82).toFixed(1)}%;top:${(16 + Math.random() * 58).toFixed(1)}%;rotate:${(Math.random() * 90 - 45).toFixed(0)}deg" aria-label="Flasche">${bild('teil/flasche')}</button>`); $('img', b).loading = 'eager';
    b.onpointerdown = b.onclick = (e) => { e.preventDefault(); if (b.dataset.weg || !laeuft || fertig) return; b.dataset.weg = 1; n++; $('.hofinfo output', el).textContent = n; ton.spiel([[1500 + n * 60, 0, 0.09], [2300 + n * 60, 0.04, 0.12]], 'sine', 0.06); b.classList.add('hin'); setTimeout(() => b.remove(), 350); if (n >= PFAND_MAX) schluss(); };
    hof.append(b); setTimeout(() => { if (!b.dataset.weg) { b.classList.add('zuspaet'); setTimeout(() => b.remove(), 250); } }, 1500);
  }
  let fertig = false;
  async function los() {
    n = 0; laeuft = true; fertig = false; $('.hofinfo output', el).textContent = 0; zeige(''); const s = $('.hofinfo s', el); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = 'ablauf 12s linear forwards';
    uhr = setInterval(flasche, 430); flasche(); await warte(12000); schluss();
  }
  async function schluss() {
    if (fertig || weg) return; fertig = true; clearInterval(uhr); await warte(400); laeuft = false; hof.querySelectorAll('.flasche').forEach((x) => x.remove()); $('.hofinfo s', el).style.animation = 'none';
    const r = await ctx.zug('pfand', { n }); if (weg) return;
    if (r) { ctx.zeigeGeld(); if (r.plus) ton.gewinn(); ctx.ehre(); zeige(r.plus ? `${n} ${n === 1 ? 'Flasche' : 'Flaschen'}, macht ${geld(r.plus)}. ${spruch('pfand')}` : 'Keine einzige. Selbst dafür braucht man Talent.'); } else zeige('Der Automat klemmt. Versuch es gleich noch mal.');
  }
  knopf.onclick = los;
  zeige(darf() ? 'Du hast zwölf Sekunden. Tipp auf die Flaschen, bevor sie jemand anderes nimmt.' : 'Pfand ist nur für Pleitegeier. Du hast noch Geld.');
  return { ende() { weg = true; clearInterval(uhr); } };
}
