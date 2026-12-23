import { $, $$, bau, bild, html, dauer, geld, komma, lauf, merke, ton } from '../ui.js';
import { KISTEN, KISTE_CHANCE, KISTE_STUFE } from '../odds.js';
import { DINGE, KISTENFARBE, STUFEN, STUFENFARBE, zustand } from '../dinge.js';

const ZIEL = 44;
export default function (el, ctx) {
  let kiste = merke('kiste') in KISTEN ? merke('kiste') : 'hinterhof', dreht = false, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="kistenwahl" role="radiogroup" aria-label="Kiste wählen">${Object.entries(KISTEN).map(([k, c]) => html`<button role="radio" data-k="${k}" style="--a:${KISTENFARBE[k][1]}">${bild('kiste/' + k)}<b>${c.name}</b><small>${geld(c.preis)}</small></button>`)}</div>
    <div class="rolle"><ul class="zug"></ul><i class="zeiger"></i></div></div>
    <div class="pult"><h2></h2><p class="info"></p><button class="haupt"></button></div><section class="inhalt"><h2></h2><ul class="skins"></ul></section></div>`));
  const knopf = $('.pult .haupt', el), zug = $('.zug', el), rolle = $('.rolle', el);
  const wert = (i) => (KISTEN[kiste].preis / 100) * KISTEN[kiste].wert[i];
  const zufall = () => { let z = Math.floor(Math.random() * 10000), i = 0; while (z >= KISTE_CHANCE[i]) z -= KISTE_CHANCE[i++]; return i; };
  // Gold ist in der Rolle verdeckt wie im Original.
  const ding = (i) => (KISTE_STUFE[i] === 4 ? html`<li class="geheim" style="--f:${STUFENFARBE[4]}"><b>?</b><span>Messer oder Handschuhe</span></li>` : html`<li style="--f:${STUFENFARBE[KISTE_STUFE[i]]}"><img src="bilder/ding/${kiste}-${i}.webp" alt="" draggable="false"><span><small>${DINGE[kiste][i][0].split(' | ')[0]}</small>${DINGE[kiste][i][0].split(' | ')[1]}</span></li>`);
  function fuelle(ziel) { zug.innerHTML = Array.from({ length: ZIEL + 8 }, (_, i) => ding(i === ZIEL && ziel != null ? ziel : zufall())).join(''); }
  const breite = () => zug.children[1].offsetLeft - zug.children[0].offsetLeft;
  const stelle = (platz) => { zug.style.transform = `translate3d(${rolle.clientWidth / 2 - platz * breite()}px,0,0)`; };
  function zeige() {
    const c = KISTEN[kiste], da = DINGE[kiste].filter((_, i) => ctx.ich.skins[`${kiste}-${i}`]).length;
    $$('.kistenwahl button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.k === kiste); b.disabled = dreht; });
    knopf.textContent = `Für ${geld(c.preis)} öffnen`; knopf.disabled = dreht;
    $('.pult h2', el).textContent = c.name; $('.pult .info', el).textContent = `${da} von 11 Skins gesammelt. Bester Fund: ${geld(wert(10))}.`;
    $('.inhalt h2', el).textContent = `Das steckt in „${c.name}“`;
    $('.inhalt ul', el).innerHTML = c.wert.map((_, i) => html`<li class="${KISTE_STUFE[i] === 4 ? 'gold da' : ''}" style="--f:${STUFENFARBE[KISTE_STUFE[i]]}">${bild(`ding/${kiste}-${i}`)}<span><small>${STUFEN[KISTE_STUFE[i]]}, ${komma(KISTE_CHANCE[i] / 100)} %</small><b>${DINGE[kiste][i][0]}</b><em>${geld(wert(i))}</em></span></li>`).reverse().join('');
  }
  function zeigeFund(r) {
    const i = r.ding, [waffe, titel] = DINGE[kiste][i][0].split(' | '), st = KISTE_STUFE[i];
    const f = bau(html`<div class="fund" style="--f:${STUFENFARBE[st]}">${r.neuerSkin ? html`<span class="neuda">Neu im Lexikon</span>` : ''}${bild(`ding/${kiste}-${i}`, DINGE[kiste][i][0])}<p class="stufe">${waffe}, ${STUFEN[st]}</p><h2>${titel}</h2><p class="wert">${geld(r.zurueck)}</p><div class="abrieb" style="--z:${(r.zustand * 100).toFixed(1)}%"><i></i></div><small>${zustand(r.zustand)}, Abnutzung ${komma(r.zustand)}</small><button class="leise">Weiter</button></div>`);
    $('img', f).loading = 'eager'; $('.buehne', el).append(f); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); $('button', f).onclick = () => f.remove();
  }
  $('.kistenwahl', el).onclick = (e) => { const b = e.target.closest('button'); if (b && !dreht) { kiste = b.dataset.k; merke('kiste', kiste); $('.fund', el)?.remove(); ton.chip(); fuelle(); stelle(3.5); zeige(); } };
  knopf.onclick = async () => {
    dreht = true; zeige(); $('.fund', el)?.remove();
    const r = await ctx.zug('kiste', { kiste }, KISTEN[kiste].preis);
    if (r) {
      fuelle(r.ding);
      if (innerWidth < 1080) rolle.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const von = 3.5, nach = ZIEL + 0.5 + (Math.random() - 0.5) * 0.86, T = dauer(6400) / 1000; let alt = 3;
      await new Promise((ok) => lauf((t) => {
        if (weg) { ok(); return false; }
        const u = Math.min(1, t / T), p = von + (nach - von) * (1 - (1 - u) ** 4.2); stelle(p);
        if (Math.floor(p) !== alt) { alt = Math.floor(p); ton.spiel([[1050 + u * 500, 0, 0.022]], 'square', 0.016); }
        if (u < 1) return true; ok(); return false;
      }));
      if (weg) return;
      // Nachrücken auf die Mitte, dann zeigen
      await new Promise((ok) => lauf((t) => { const u = Math.min(1, t / 0.35); stelle(nach + (ZIEL + 0.5 - nach) * (u * u * (3 - 2 * u))); if (u < 1 && !weg) return true; ok(); return false; }));
      if (weg) return;
      if (KISTE_STUFE[r.ding] >= 3) { ton.gross(); ctx.regen(); }
      zeigeFund(r); ctx.fertig(r, DINGE[kiste][r.ding][0]); $('.betrag', el)?.remove();
    }
    dreht = false; zeige();
  };
  fuelle(); zeige(); stelle(3.5); addEventListener('resize', groesse);
  function groesse() { if (!dreht) stelle(3.5); }
  return { ende() { weg = true; removeEventListener('resize', groesse); } };
}
