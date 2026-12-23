import { $, $$, bau, bild, chipReihe, html, dauer, einfach, geld, komma, setzLeiste, ton, warte, zuViel } from '../ui.js';
import { SICBO, SICBO_N } from '../odds.js';
import { buehne3d } from '../drei/buehne.js';
import { teehaus } from '../drei/raeume.js';
import { wuerfelwurf } from '../drei/wuerfelwurf.js';
import { gemeinsam } from './gemeinsam.js';
import { kurz } from './roulette.js';

export const PUNKTE = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6, 6], [12, 12], [18, 18]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[6, 6], [18, 6], [12, 12], [6, 18], [18, 18]], 6: [[7, 5.5], [17, 5.5], [7, 12], [17, 12], [7, 18.5], [17, 18.5]] };
export const auge = (n) => html`<svg viewBox="0 0 24 24" class="auge" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5"/>${PUNKTE[n].map(([x, y]) => html`<circle cx="${x}" cy="${y}" r="2.5"/>`)}</svg>`;
const quote = (k) => { const q = 216 / SICBO_N[k]; return (q >= 10 && Number.isInteger(q) ? q : komma(q).replace(/,00$/, '')) + '×'; };
const drei = [1, 2, 3, 4, 5, 6];

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 100, laeuft = false, b = null, w3 = [], weg = false;
  const feld = (k, inhalt, breit, name, art = '') => html`<button class="z ${art}" data-k="${k}" style="grid-column:span ${breit}" aria-label="${name}">${inhalt}<small>${k[0] === 'e' ? '2 bis 21×' : quote(k)}</small></button>`;
  el.append(bau(html`<div class="tisch"><div class="buehne">
      <div class="wurfplatz">${bild('spiel/sicbo', 'Drei Würfel')}<output class="zahl schwarz" hidden></output></div>
      <div class="sictisch">
        ${feld('klein', 'Klein 4–10', 8, 'Klein, 4 bis 10', 'stark leicht')}${feld('ungerade', 'Ungerade', 7, 'Ungerade Summe', 'leicht')}${feld('gerade', 'Gerade', 7, 'Gerade Summe', 'leicht')}${feld('gross', 'Groß 11–17', 8, 'Groß, 11 bis 17', 'stark leicht')}
        ${drei.map((n) => feld('p' + n, html`<span class="augen">${auge(n)}${auge(n)}</span>`, 5, `Paar ${n}`))}
        ${drei.map((n) => feld('t' + n, html`<span class="augen">${auge(n)}${auge(n)}${auge(n)}</span>`, 5, `Drilling ${n}`))}
        ${Array.from({ length: 14 }, (_, i) => i + 4).map((n, i) => feld('s' + n, n, i % 7 === 3 ? 6 : 4, `Summe ${n}`))}
        ${drei.flatMap((n) => drei.filter((m) => m > n).map((m) => feld(`k${n}${m}`, html`<span class="augen">${auge(n)}${auge(m)}</span>`, 6, `${n} und ${m}`)))}
        ${drei.map((n) => feld('e' + n, auge(n), 4, `Mindestens eine ${n}`, 'leicht'))}${feld('drilling', 'Drilling', 6, 'Beliebiger Drilling', 'stark')}
      </div></div>
    <div class="pult">${setzLeiste('los', 'Würfeln')}
      <div class="gewuerfelt"></div></div></div>`));
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0);
  const leicht = einfach(el, $('.sictisch', el), () => Object.keys(wetten));
  function zeige() {
    leicht();
    $$('.z', el).forEach((f) => { const c = wetten[f.dataset.k], j = $('.jeton', f); if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else f.append(bau(html`<span class="jeton">${kurz(c)}</span>`)); });
    chip = chipReihe($('.chips', el), ctx, chip);
    const s = summe(), k = $('[data-t=los]', el);
    const zu = laeuft || g.zu; if (!g.alle) { k.textContent = s ? `${geld(s)} setzen und würfeln` : 'Tipp auf ein Feld'; k.disabled = !s || laeuft; }
    $('[data-t=nochmal]', el).disabled = zu || !summe(letzte); $('[data-t=zurueck]', el).disabled = zu || !verlauf.length; $('[data-t=leer]', el).disabled = $('[data-t=doppelt]', el).disabled = zu || !s; g.male(laeuft); if (g.laeuft) return;
    $('.gewuerfelt', el).innerHTML = ctx.ich.sicbos.length ? html`<p class="info">Letzte Würfe</p><ol class="letzte">${ctx.ich.sicbos.slice(0, 6).map((w) => html`<li>${w.join(' ')} = ${w[0] + w[1] + w[2]}</li>`)}</ol>` : '';
  }
  const ORT = [[-1.75, 0.35, 0.35], [0.15, -0.65, 1.15], [1.95, 0.45, -0.4]];
  buehne3d($('.wurfplatz', el), { fov: 25, von: [0, 8.2, 9], ziel: [0, 0.5, 0.2], weite: 7 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; teehaus(b); $('.wurfplatz img', el).hidden = true;
    w3 = ORT.map(([px, pz, dreh], i) => { const g = b.M.wuerfel('#f7f3e8', '#c8102e'); g.scale.setScalar(0.62); g.position.set(px, 0.62, pz); g.quaternion.setFromAxisAngle(new b.T.Vector3(0, 1, 0), dreh).multiply(b.M.wuerfelLage([5, 6, 3][i])); b.szene.add(g); return g; });
    b.zeichne(); b.leerlauf();
  });
  const rolle = (werte) => (b ? wuerfelwurf(b, w3, werte, { orte: ORT.map(([x, z]) => [x, z]), von: (i) => [-8.5 - i * 0.7, 4 + i * 0.7] }) : warte(dauer(900)));
  const NAME = { klein: 'Klein', gross: 'Groß', gerade: 'Gerade', ungerade: 'Ungerade', drilling: 'Drilling' }, name = (k) => NAME[k] || ({ p: 'Paar ', t: 'Drilling ', s: 'Summe ', e: 'eine ' }[k[0]] ?? '') + (k[0] === 'k' ? `${k[1]} und ${k[2]}` : k.slice(1));
  const g = gemeinsam(el, ctx, 'sicbo', { knopf: $('[data-t=los]', el), vor: $('.setzleiste', el), nach: $('.setzleiste', el), leer: 'Tipp auf ein Feld', wette: () => (summe() ? [summe(), { wetten }] : null), text(w) { const l = Object.keys(w); return l.length > 3 ? `${l.length} Felder` : l.map(name).join(', '); }, orte: (w) => Object.keys(w).map((k) => $(`.z[data-k="${k}"]`, el)), nimm(w) { wetten = { ...w }; verlauf = []; }, danach() { wetten = {}; verlauf = []; }, zeige, zeig: ablauf });
  /** Würfelt, allein oder für alle. */
  async function ablauf(r) {
    $$('.treffer', el).forEach((x) => x.classList.remove('treffer')); $('.zahl', el).hidden = true;
    if (innerWidth < 1080) $('.wurfplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    await rolle(r.w); if (weg) return null;
      const s = r.w[0] + r.w[1] + r.w[2], z = $('.zahl', el); z.textContent = s; z.hidden = false;
      $$('.z', el).forEach((x) => x.classList.toggle('treffer', SICBO[x.dataset.k](s, ...r.w)));
    if (summe()) letzte = { ...wetten };
    return `${r.w.join(', ')} macht ${s}`;
  }
  async function los() {
    if (g.los()) return; laeuft = true; zeige();
    const r = await ctx.zug('sicbo', { wetten: { ...wetten } }, summe());
    if (r) { const t = await ablauf(r); if (weg) return; wetten = {}; verlauf = []; ctx.fertig(r, t); }
    laeuft = false; zeige();
  }
  el.onclick = (e) => {
    const x = e.target.closest('button');
    if (!x || laeuft || 'e' in x.dataset || (g.zu && x.dataset.t !== 'los')) return;
    const lege = (neu) => { const nein = zuViel(summe(neu), ctx.ich.bal); if (nein) return ctx.meldung(nein); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); }
    else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; }
    else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {};
    else if (x.dataset.t === 'doppelt') lege(Object.fromEntries(Object.entries(wetten).map(([k, c]) => [k, c * 2])));
    else if (x.dataset.t === 'nochmal') lege({ ...letzte });
    else if (x.dataset.t === 'los') return los();
    zeige();
  };
  g.neu();
  return { get alle() { return g.alle; }, get frei() { return !g.laeuft; }, runde: g.runde, neu() { if (!laeuft) g.neu(); }, ende() { weg = true; g.ende(); b?.ende(); } };
}
