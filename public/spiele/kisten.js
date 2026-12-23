import { $, $$, bau, bild, html, dauer, geld, komma, lauf, merke, ton } from '../ui.js';
import { KISTEN, KISTEN_AUFEINMAL, KISTE_CHANCE, KISTE_STUFE } from '../odds.js';
import { DINGE, KISTENFARBE, STUFEN, STUFENFARBE, zustand } from '../dinge.js';

const ZIEL = 44;
export default function (el, ctx) {
  let kiste = merke('kiste') in KISTEN ? merke('kiste') : 'hinterhof', dreht = false, weg = false, n = KISTEN_AUFEINMAL.includes(+merke('kistenzahl')) ? +merke('kistenzahl') : 1, zuege = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="kistenwahl" role="radiogroup" aria-label="Kiste wählen">${Object.entries(KISTEN).map(([k, c]) => html`<button role="radio" data-k="${k}" style="--a:${KISTENFARBE[k][1]}">${bild('kiste/' + k)}<b>${c.name}</b><small>${geld(c.preis)}</small></button>`)}</div>
    <div class="rollen"></div></div>
    <div class="pult"><h2></h2><p class="info"></p><div class="wahl" role="radiogroup" aria-label="Wie viele Kisten?">${KISTEN_AUFEINMAL.map((x) => html`<button role="radio" data-n="${x}">${x}×</button>`)}</div><button class="haupt"></button></div><section class="inhalt"><h2></h2><ul class="skins"></ul></section></div>`));
  const knopf = $('.pult .haupt', el), rollen = $('.rollen', el);
  function baue() { rollen.className = `rollen r${n}`; rollen.innerHTML = Array.from({ length: n }, () => html`<div class="rolle"><ul class="zug"></ul><i class="zeiger"></i></div>`).join(''); zuege = $$('.zug', rollen); }
  const wert = (i) => (KISTEN[kiste].preis / 100) * KISTEN[kiste].wert[i];
  const zufall = () => { let z = Math.floor(Math.random() * 10000), i = 0; while (z >= KISTE_CHANCE[i]) z -= KISTE_CHANCE[i++]; return i; };
  // Gold ist in der Rolle verdeckt wie im Original.
  const ding = (i) => (KISTE_STUFE[i] === 4 ? html`<li class="geheim" style="--f:${STUFENFARBE[4]}"><b>?</b><span>Messer?</span></li>` : html`<li style="--f:${STUFENFARBE[KISTE_STUFE[i]]}"><img src="bilder/ding/${kiste}-${i}.webp" alt="" draggable="false"><span><small>${DINGE[kiste][i][0].split(' | ')[0]}</small>${DINGE[kiste][i][0].split(' | ')[1]}</span></li>`);
  function fuelle(ziele = []) { zuege.forEach((zug, j) => { zug.innerHTML = Array.from({ length: ZIEL + 8 }, (_, i) => ding(i === ZIEL && ziele[j] ? ziele[j][0] : zufall())).join(''); }); }
  let schritt = 206, halb = 400;
  const miss = () => { const [a, b] = zuege[0].children; schritt = b.offsetLeft - a.offsetLeft; halb = rollen.clientWidth / 2; };
  const stelle = (platz, j) => { const x = `translate3d(${halb - platz * schritt}px,0,0)`; if (j == null) zuege.forEach((z) => { z.style.transform = x; }); else zuege[j].style.transform = x; };
  const ruhe = () => { miss(); stelle(3.5); };
  function zeige() {
    const c = KISTEN[kiste], da = DINGE[kiste].filter((_, i) => ctx.ich.skins[`${kiste}-${i}`]).length;
    $$('.kistenwahl button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.k === kiste); b.disabled = dreht; });
    $$('.pult .wahl button', el).forEach((b) => { b.setAttribute('aria-checked', +b.dataset.n === n); b.disabled = dreht; }); knopf.textContent = n > 1 ? `${n} für ${geld(c.preis * n)} öffnen` : `Für ${geld(c.preis)} öffnen`; knopf.disabled = dreht;
    $('.pult h2', el).textContent = c.name; $('.pult .info', el).textContent = `${da} von 11 Skins gesammelt. Bester Fund: ${geld(wert(10))}.`;
    $('.inhalt h2', el).textContent = `Das steckt in „${c.name}“`;
    $('.inhalt ul', el).innerHTML = c.wert.map((_, i) => html`<li class="${KISTE_STUFE[i] === 4 ? 'gold da' : ''}" style="--f:${STUFENFARBE[KISTE_STUFE[i]]}"><button class="drehe" data-lupe="${kiste}-${i}" aria-label="${DINGE[kiste][i][0]} in 3D ansehen">${bild(`ding/${kiste}-${i}`)}</button><span><small>${STUFEN[KISTE_STUFE[i]]}, ${komma(KISTE_CHANCE[i] / 100)} %</small><b>${DINGE[kiste][i][0]}</b><em>${geld(wert(i))}</em></span></li>`).reverse().join('');
  }
  function zeigeFund(r) {
    const i = r.ding, [waffe, titel] = DINGE[kiste][i][0].split(' | '), st = KISTE_STUFE[i];
    const f = bau(html`<div class="fund" style="--f:${STUFENFARBE[st]}">${r.neuerSkin ? html`<span class="neuda">Neu im Lexikon</span>` : ''}<span class="stueck">${bild(`gross/${kiste}-${i}`, DINGE[kiste][i][0])}${st ? html`<i style="mask-image:url(bilder/gross/${kiste}-${i}.webp)"></i>` : ''}</span><p class="stufe">${waffe}, ${STUFEN[st]}</p><h2>${titel}</h2><p class="wert">${geld(r.zurueck)}</p><div class="abrieb" style="--z:${(r.zustand * 100).toFixed(1)}%"><i></i></div><small>${zustand(r.zustand)}, Abnutzung ${komma(r.zustand)}</small><div class="fundknopf"><button class="leise" data-lupe="${kiste}-${i}" data-z="${r.zustand}">In 3D ansehen</button><button class="leise" data-weiter>Weiter</button></div></div>`);
    $('img', f).loading = 'eager'; $('.buehne', el).append(f); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); $('[data-weiter]', f).onclick = () => f.remove();
  }
  /** Mehrere Funde auf einmal, die besten zuerst. */
  function zeigeFunde(r) {
    const l = [...r.funde].sort((a, b) => b[0] - a[0]), f = bau(html`<div class="fund viele" style="--f:${STUFENFARBE[KISTE_STUFE[r.ding]]}"><ul>${l.map(([i, z], k) => html`<li style="--f:${STUFENFARBE[KISTE_STUFE[i]]};--i:${k}">${bild(`ding/${kiste}-${i}`, DINGE[kiste][i][0])}<b>${DINGE[kiste][i][0].split(' | ')[1]}</b><small>${zustand(z)}</small><em>${geld(wert(i))}</em></li>`)}</ul><p class="wert">${geld(r.zurueck)}</p><button class="leise">Weiter</button></div>`);
    $$('img', f).forEach((x) => { x.loading = 'eager'; }); $('.buehne', el).append(f); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); $('button', f).onclick = () => f.remove();
  }
  $('.pult .wahl', el).onclick = (e) => { const b = e.target.closest('button'); if (b && !dreht) { n = +b.dataset.n; merke('kistenzahl', n); $('.fund', el)?.remove(); ton.chip(); baue(); fuelle(); ruhe(); zeige(); } };
  $('.kistenwahl', el).onclick = (e) => { const b = e.target.closest('button'); if (b && !dreht) { kiste = b.dataset.k; merke('kiste', kiste); $('.fund', el)?.remove(); ton.chip(); fuelle(); ruhe(); zeige(); } };
  knopf.onclick = async () => {
    dreht = true; zeige(); $('.fund', el)?.remove();
    const r = await ctx.zug('kiste', { kiste, n }, KISTEN[kiste].preis * n);
    if (r) {
      fuelle(r.funde); miss(); if (n === 1) new Image().src = `bilder/gross/${kiste}-${r.ding}.webp`; // liegt bereit, wenn die Rolle steht
      if (innerWidth < 1080) rollen.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const von = 3.5, nach = zuege.map(() => ZIEL + 0.5 + (Math.random() - 0.5) * 0.86), T = zuege.map((_, j) => dauer(6400 + j * 650) / 1000), fertig = zuege.map(() => false); let alt = 3;
      await new Promise((ok) => lauf((t) => {
        if (weg) { ok(); return false; }
        let p = 0, u = 0;
        zuege.forEach((z, j) => { if (fertig[j]) return; u = Math.min(1, t / T[j]); p = von + (nach[j] - von) * (1 - (1 - u) ** 4.2); stelle(p, j); if (u === 1) { fertig[j] = true; const st = KISTE_STUFE[r.funde[j][0]]; z.children[ZIEL].classList.add('da'); if (n > 1) ton.spiel([[500 + st * 170, 0, 0.12], [750 + st * 170, 0.05, 0.16]], 'triangle', 0.06); } });
        if (Math.floor(p) !== alt) { alt = Math.floor(p); ton.spiel([[1050 + u * 500, 0, 0.022]], 'square', 0.016); }
        if (fertig.includes(false)) return true; ok(); return false;
      }));
      if (weg) return;
      // Nachrücken auf die Mitte, dann zeigen
      await new Promise((ok) => lauf((t) => { const u = Math.min(1, t / 0.35); zuege.forEach((_, j) => stelle(nach[j] + (ZIEL + 0.5 - nach[j]) * (u * u * (3 - 2 * u)), j)); if (u < 1 && !weg) return true; ok(); return false; }));
      if (weg) return;
      if (KISTE_STUFE[r.ding] >= 3) { ton.gross(); ctx.regen(); }
      if (n > 1) zeigeFunde(r); else zeigeFund(r); ctx.fertig(r, n > 1 ? `${n} Kisten geöffnet` : DINGE[kiste][r.ding][0]); $('.betrag', el)?.remove();
    }
    dreht = false; zeige();
  };
  baue(); fuelle(); zeige(); ruhe(); addEventListener('resize', groesse);
  function groesse() { if (!dreht) ruhe(); }
  return { ende() { weg = true; removeEventListener('resize', groesse); } };
}
