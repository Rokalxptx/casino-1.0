import { $, $$, bau, bild, html, dauer, geld, komma, ton, warte } from '../ui.js';
import { SICBO, SICBO_N } from '../odds.js';
import { buehne3d, klemme } from '../drei/buehne.js';
import { kurz } from './roulette.js';

const CHIPS = [10, 100, 500, 1000, 5000, 25000];
const PUNKTE = { 1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[6, 6], [12, 12], [18, 18]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[6, 6], [18, 6], [12, 12], [6, 18], [18, 18]], 6: [[7, 5.5], [17, 5.5], [7, 12], [17, 12], [7, 18.5], [17, 18.5]] };
const auge = (n) => html`<svg viewBox="0 0 24 24" class="auge" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5"/>${PUNKTE[n].map(([x, y]) => html`<circle cx="${x}" cy="${y}" r="2.5"/>`)}</svg>`;
const quote = (k) => { const q = 216 / SICBO_N[k]; return (q >= 10 && Number.isInteger(q) ? q : komma(q).replace(/,00$/, '')) + '×'; };
const drei = [1, 2, 3, 4, 5, 6];

export default function (el, ctx) {
  let wetten = {}, letzte = {}, verlauf = [], chip = 100, laeuft = false, b = null, w3 = [], weg = false;
  const feld = (k, inhalt, breit, name, art = '') => html`<button class="z ${art}" data-k="${k}" style="grid-column:span ${breit}" aria-label="${name}">${inhalt}<small>${k[0] === 'e' ? '2 bis 21×' : quote(k)}</small></button>`;
  el.append(bau(html`<div class="tisch"><div class="buehne">
      <div class="wurfplatz">${bild('spiel/sicbo', 'Drei Würfel')}<output class="zahl schwarz" hidden></output></div>
      <div class="sictisch">
        ${feld('klein', 'Klein 4–10', 8, 'Klein, 4 bis 10', 'stark')}${feld('ungerade', 'Ungerade', 7, 'Ungerade Summe')}${feld('gerade', 'Gerade', 7, 'Gerade Summe')}${feld('gross', 'Groß 11–17', 8, 'Groß, 11 bis 17', 'stark')}
        ${drei.map((n) => feld('p' + n, html`<span class="augen">${auge(n)}${auge(n)}</span>`, 5, `Paar ${n}`))}
        ${drei.map((n) => feld('t' + n, html`<span class="augen">${auge(n)}${auge(n)}${auge(n)}</span>`, 5, `Drilling ${n}`))}
        ${Array.from({ length: 14 }, (_, i) => i + 4).map((n, i) => feld('s' + n, n, i % 7 === 3 ? 6 : 4, `Summe ${n}`))}
        ${drei.flatMap((n) => drei.filter((m) => m > n).map((m) => feld(`k${n}${m}`, html`<span class="augen">${auge(n)}${auge(m)}</span>`, 6, `${n} und ${m}`)))}
        ${drei.map((n) => feld('e' + n, auge(n), 4, `Mindestens eine ${n}`))}${feld('drilling', 'Drilling', 6, 'Beliebiger Drilling', 'stark')}
      </div></div>
    <div class="pult"><div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <div class="gewuerfelt"></div>
      <div class="knoepfe"><button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="leer">Abräumen</button><button class="leise breit" data-t="nochmal">Letzte Wette</button><button class="haupt" data-t="los">Würfeln</button></div></div></div>`));
  const summe = (w = wetten) => Object.values(w).reduce((x, y) => x + y, 0);
  function zeige() {
    $$('.z', el).forEach((f) => { const c = wetten[f.dataset.k], j = $('.jeton', f); if (!c) j?.remove(); else if (j) j.textContent = kurz(c); else f.append(bau(html`<span class="jeton">${kurz(c)}</span>`)); });
    $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip));
    const s = summe(), k = $('[data-t=los]', el);
    k.textContent = s ? `${geld(s)} setzen und würfeln` : 'Würfeln'; k.disabled = !s || laeuft;
    $('[data-t=nochmal]', el).disabled = laeuft || !summe(letzte); $('[data-t=zurueck]', el).disabled = laeuft || !verlauf.length; $('[data-t=leer]', el).disabled = laeuft || !s;
    $('.gewuerfelt', el).innerHTML = ctx.ich.sicbos.length ? html`<p class="info">Letzte Würfe</p><ol class="letzte">${ctx.ich.sicbos.slice(0, 6).map((w) => html`<li>${w.join(' ')} = ${w[0] + w[1] + w[2]}</li>`)}</ol>` : '';
  }
  const ORT = [[-1.75, 0.35, 0.35], [0.15, -0.65, 1.15], [1.95, 0.45, -0.4]];
  buehne3d($('.wurfplatz', el), { fov: 25, von: [0, 8.2, 9], ziel: [0, 0.5, 0.2], weite: 7 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; b.boden(0, 0.7); $('.wurfplatz img', el).hidden = true;
    w3 = ORT.map(([px, pz, dreh], i) => { const g = b.M.wuerfel('#e01533', '#ffffff'); g.scale.setScalar(0.62); g.position.set(px, 0.62, pz); g.quaternion.setFromAxisAngle(new b.T.Vector3(0, 1, 0), dreh).multiply(b.M.wuerfelLage([5, 6, 3][i])); b.szene.add(g); return g; });
    b.zeichne();
  });
  async function rolle(werte) {
    if (!b) return warte(dauer(900));
    const T = b.T, hoch = new T.Vector3(0, 1, 0);
    const lauf = w3.map((g, i) => {
      const yaw = Math.random() * 6.28, ziel = new T.Quaternion().setFromAxisAngle(hoch, yaw).multiply(b.M.wuerfelLage(werte[i]));
      const [x, z] = [ORT[i][0] + (Math.random() - 0.5) * 0.5, ORT[i][1] + (Math.random() - 0.5) * 0.5];
      return { g, ziel, x, z, von: [-8.5 - i * 0.7, 4 + i * 0.7], achse: new T.Vector3(0.35 + Math.random() * 0.4, 0.2, -1).normalize(), dreh: 13 + Math.random() * 5, ab: i * 0.09, T: 1.75 + i * 0.12, sp: 0 };
    });
    // Drei Aufpraller, jeder flacher. Die Drehung klingt so aus, dass am Ende genau die gezogene Zahl oben liegt.
    const HUEPF = [[0, 0.3, 4.4], [0.3, 0.27, 1.7], [0.57, 0.19, 0.62], [0.76, 0.12, 0.16]], q = new T.Quaternion(), f = dauer(1000) / 1000;
    await b.spiele((t) => {
      let fertig = true;
      for (const l of lauf) {
        const u = klemme((t - l.ab) / (l.T * f)); if (u < 1) fertig = false;
        const e = 1 - (1 - u) ** 2.1; let y = 0;
        for (const [s, d, h] of HUEPF) if (u >= s && u < s + d) { const x = (u - s) / d; y = s === 0 ? h * (1 - x * x) : 4 * h * x * (1 - x); }
        HUEPF.forEach(([s], n) => { if (n && u >= s && l.sp < n) { l.sp = n; ton.spiel([[420 - n * 60 + Math.random() * 90, 0, 0.05], [900, 0, 0.03]], 'triangle', 0.09 / n); } });
        const rest = (1 - u) ** 1.6 * l.dreh; q.setFromAxisAngle(l.achse, rest);
        l.g.quaternion.copy(q).multiply(l.ziel);
        const schraeg = Math.min(1, rest * 1.4) * 0.42; // auf der Kante liegt die Mitte höher
        l.g.position.set(l.von[0] + (l.x - l.von[0]) * e, 0.62 + schraeg * Math.abs(Math.sin(rest * 2)) + y, l.von[1] + (l.z - l.von[1]) * e);
      }
      return !fertig;
    });
  }
  async function los() {
    laeuft = true; zeige(); $$('.treffer', el).forEach((x) => x.classList.remove('treffer')); $('.zahl', el).hidden = true;
    const w = { ...wetten }, r = await ctx.zug('sicbo', { wetten: w }, summe());
    if (r) {
      letzte = w; if (innerWidth < 1080) $('.wurfplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      await rolle(r.w); if (weg) return;
      const s = r.w[0] + r.w[1] + r.w[2], z = $('.zahl', el); z.textContent = s; z.hidden = false;
      $$('.z', el).forEach((x) => x.classList.toggle('treffer', SICBO[x.dataset.k](s, ...r.w)));
      wetten = {}; verlauf = []; ctx.fertig(r, `${r.w.join(', ')} macht ${s}`);
    }
    laeuft = false; zeige();
  }
  el.onclick = (e) => {
    const x = e.target.closest('button');
    if (!x || laeuft) return;
    const lege = (neu) => { if (summe(neu) > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.'); verlauf.push({ ...wetten }); wetten = neu; ton.chip(); };
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); }
    else if (x.dataset.k) lege({ ...wetten, [x.dataset.k]: (wetten[x.dataset.k] || 0) + chip * 100 });
    else if (x.dataset.t === 'leer') { verlauf.push({ ...wetten }); wetten = {}; }
    else if (x.dataset.t === 'zurueck') wetten = verlauf.pop() || {};
    else if (x.dataset.t === 'nochmal') lege({ ...letzte });
    else if (x.dataset.t === 'los') return los();
    zeige();
  };
  zeige();
  return { ende() { weg = true; b?.ende(); } };
}
