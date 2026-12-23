import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, lauf, merke, ton } from '../ui.js';
import { KISTEN, KISTE_STUFE, UPGRADE_MAX, kistenWert } from '../odds.js';
import { DINGE, STUFENFARBE } from '../dinge.js';
import { funken } from '../funken.js';
import { reaktor } from '../drei/ring.js';

const ALLE = Object.keys(KISTEN).flatMap((k) => KISTEN[k].wert.map((_, i) => ({ k, i, w: kistenWert(k, i), f: STUFENFARBE[KISTE_STUFE[i]] }))).sort((a, b) => a.w - b.w);
const SCHNELL = [0.75, 0.5, 0.25, 0.1, 0.02];
// Winzige Chancen zeigen zwei gültige Stellen, sonst stünde dort 0,00 %.
const proz = (x) => (x >= 0.1 ? komma(x * 100).replace(/,00$/, '') : x < 0.0001 ? (x * 100).toLocaleString('de-DE', { maximumSignificantDigits: 2 }) : komma(x * 100)) + ' %';

export default function (el, ctx) {
  let ziel = ALLE.find((d) => `${d.k}-${d.i}` === merke('upgrade')) || ALLE[30], laeuft = false, weg = false, winkel = 0, rk = null;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="upring"><div class="rad3d"></div><svg viewBox="0 0 400 400" aria-hidden="true"><circle class="bahn" cx="200" cy="200" r="178"/><circle class="gut" cx="200" cy="200" r="178" pathLength="1000"/>${Array.from({ length: 60 }, (_, i) => html`<line x1="200" y1="${i % 5 ? 40 : 34}" x2="200" y2="48" transform="rotate(${i * 6} 200 200)"/>`)}</svg><i class="nadel"></i><div class="upmitte"><img alt="" draggable="false"><b></b><small></small></div></div><output class="upchance"></output></div>
    <div class="pult"><div class="schnell5" role="group" aria-label="Schnellwahl nach Chance">${SCHNELL.map((c) => html`<button class="leise" data-c="${c}">${proz(c)}</button>`)}</div><p class="info"></p><button class="haupt"></button></div>
    <section class="inhalt"><h2>Wunschskin</h2><ul class="skins wahlskins"></ul></section></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), nadel = $('.nadel', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  const cent = () => { const alt = merke('einsatz'), c = e.cent; if (!Number.isFinite(c)) merke('einsatz', alt); return c; };
  const chance = () => cent() / ziel.w, geht = (d, c) => c <= d.w * UPGRADE_MAX;
  function zeige() {
    const c = cent(), p = chance(), ok = Number.isFinite(c) && geht(ziel, c), [waffe, titel] = DINGE[ziel.k][ziel.i][0].split(' | '), r = $('.upring', el);
    r.style.setProperty('--f', ziel.f); $('.gut', el).style.strokeDasharray = `${ok ? Math.max(2, p * 1000) : 0} 1000`; rk?.farbe(ziel.f); rk?.chance(ok ? Math.max(0.004, p) : 0); const im = $('.upmitte img', el), src = `bilder/ding/${ziel.k}-${ziel.i}.webp`; if (im.getAttribute('src') !== src) im.src = src;
    $('.upmitte b', el).textContent = titel; $('.upmitte small', el).textContent = `${waffe}, ${geld(ziel.w)}`; $('.upchance', el).textContent = ok ? proz(p) : 'Zu billig';
    $('.info', el).textContent = ok ? `Landet die Nadel im leuchtenden Bogen, bekommst du ${geld(ziel.w)}. Das wäre das ${komma(ziel.w / c).replace(/,00$/, '')}-Fache.` : 'Der Wunschskin muss mehr wert sein als dein Einsatz. Nimm einen teureren oder setz weniger.';
    knopf.textContent = ok ? `${geld(c)} riskieren` : 'Anderen Skin wählen'; knopf.disabled = laeuft || !ok; e.sperre(laeuft); $$('.schnell5 button', el).forEach((b) => { b.disabled = laeuft; });
    $$('.wahlskins button', el).forEach((b, j) => { const d = ALLE[j]; b.parentElement.hidden = !geht(d, c || 100); b.setAttribute('aria-pressed', d === ziel); b.disabled = laeuft; $('em', b).textContent = proz(Math.min(1, (c || 100) / d.w)); });
  }
  $('.wahlskins', el).innerHTML = ALLE.map((d, j) => html`<li class="da" style="--f:${d.f}"><button data-j="${j}">${bild(`ding/${d.k}-${d.i}`)}<span><small>${geld(d.w)}</small><b>${DINGE[d.k][d.i][0].split(' | ')[1]}</b><em></em></span></button></li>`).join('');
  const waehle = (d) => { ziel = d; merke('upgrade', `${d.k}-${d.i}`); ton.chip(); };
  async function los() {
    laeuft = true; zeige(); const c = e.cent, z = ziel, r = await ctx.zug('upgrade', { kiste: z.k, ding: z.i, einsatz: c }, c);
    if (r) {
      const ring = $('.upring', el); ring.classList.remove('ja', 'nein'); if (innerWidth < 1080) ring.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const von = winkel % 360, bis = 360 * 6 + r.lage * 360, T = dauer(5600) / 1000; let alt = 0;
      await new Promise((ok) => lauf((t) => { if (weg) { ok(); return false; } const u = Math.min(1, t / T); winkel = von + (bis - von) * (1 - (1 - u) ** 4); nadel.style.transform = `rotate(${winkel}deg)`; rk?.nadel((winkel / 180) * Math.PI); const s = Math.floor(winkel / 12); if (s !== alt) { alt = s; ton.spiel([[700 + 500 * u, 0, 0.018]], 'square', 0.014); } if (u < 1) return true; ok(); return false; }));
      if (weg) return; winkel %= 360; ring.classList.add(r.ok ? 'ja' : 'nein'); rk?.treffer(r.ok); const bu = $('.buehne', el);
      if (r.ok) { f.knall(bu.clientWidth / 2, bu.clientHeight / 2, z.f, 120, 560); if (r.chance <= 0.25) ctx.regen(); }
      const daneben = r.ok ? 0 : Math.min(r.lage - r.chance, 1 - r.lage);
      ctx.fertig(r, r.ok ? `Upgrade auf ${DINGE[z.k][z.i][0].split(' | ')[1]}` : daneben < 0.02 ? `Um ${komma(Math.max(0.01, daneben * 100))} % vorbei` : 'Verpufft');
    }
    laeuft = false; zeige();
  }
  e.el.addEventListener('click', () => zeige()); e.el.addEventListener('input', () => zeige()); e.el.addEventListener('change', () => zeige());
  $('.schnell5', el).onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const w = cent() / +b.dataset.c, l = ALLE.filter((d) => geht(d, cent())); if (l.length) waehle(l.reduce((a, d) => (Math.abs(Math.log(d.w / w)) < Math.abs(Math.log(a.w / w)) ? d : a))); zeige(); };
  $('.wahlskins', el).onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; waehle(ALLE[+b.dataset.j]); zeige(); if (innerWidth < 1080) $('.upring', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  knopf.onclick = () => { if (!laeuft) los(); };
  if (!geht(ziel, cent() || 100)) ziel = ALLE.find((d) => geht(d, cent() * 2)) || ALLE.at(-1);
  zeige();
  reaktor($('.rad3d', el)).then((x) => { if (!x) return; if (weg) return x.ende(); rk = x; $('.upring', el).classList.add('drei-an'); zeige(); });
  return { neu() { if (!laeuft) zeige(); }, ende() { weg = true; f.ende(); rk?.ende(); } };
}
