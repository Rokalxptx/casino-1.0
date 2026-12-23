import { $, $$, bau, bild, html, dauer, geld, komma, ton, warte } from '../ui.js';
import { CRAPS, CRAPSPUNKT } from '../odds.js';
import { buehne3d } from '../drei/buehne.js';
import { wuerfelwurf } from '../drei/wuerfelwurf.js';
import { kurz } from './roulette.js';
import { auge } from './sicbo.js';

const CHIPS = [10, 100, 500, 1000, 5000, 25000], LINIE = ['pass', 'gegen'];
const NAME = { pass: 'Mit dem Würfler', gegen: 'Gegen den Würfler', feld: 'Feld', sieben: 'Sieben', elf: 'Elf', zwei: 'Zwei Einsen', zwoelf: 'Zwei Sechsen', craps: '2, 3 oder 12' };
for (const n of CRAPSPUNKT) NAME['p' + n] = `${n} vor der 7`;
for (const n of [4, 6, 8, 10]) NAME['h' + n] = `Pasch ${n / 2} vor der 7`;
const quote = (k) => { const [a, b] = CRAPS[k].zahlt; return (a % b ? komma(a / b) : a / b) + '×'; };

export default function (el, ctx) {
  let neu = {}, verlauf = [], chip = 100, laeuft = false, b = null, w3 = [], weg = false;
  const feld = (k, inhalt, breit, art = '') => html`<button class="z ${art}" data-k="${k}" style="grid-column:span ${breit}" aria-label="${NAME[k]}">${inhalt}<small>${quote(k)}</small></button>`;
  const paar = (n) => html`<span class="augen">${auge(n)}${auge(n)}</span>`;
  el.append(bau(html`<div class="tisch"><div class="buehne">
      <div class="wurfplatz">${bild('spiel/craps', 'Zwei Würfel')}<output class="zahl schwarz" hidden></output><span class="wurfruf"></span></div>
      <div class="sictisch">
        ${CRAPSPUNKT.map((n) => feld('p' + n, html`<b>${n}</b>`, 5, 'punkt'))}
        ${feld('pass', 'Mit dem Würfler', 15, 'stark')}${feld('gegen', 'Gegen den Würfler', 15)}
        <h3>Bleibt liegen: Pasch vor der 7</h3>${feld('h4', paar(2), 8)}${feld('h6', paar(3), 7)}${feld('h8', paar(4), 7)}${feld('h10', paar(5), 8)}
        <h3>Nur der nächste Wurf</h3>${feld('feld', '2, 3, 4, 9, 10, 11, 12', 12, 'stark')}${feld('sieben', '7', 6)}${feld('elf', '11', 6)}${feld('craps', '2, 3, 12', 6)}${feld('zwei', paar(1), 15)}${feld('zwoelf', paar(6), 15)}
      </div></div>
    <div class="pult"><div class="chips" role="radiogroup" aria-label="Chip wählen">${CHIPS.map((c) => html`<button role="radio" class="chip c${c}" data-c="${c}">${c >= 1000 ? c / 1000 + 'k' : c}</button>`)}</div>
      <p class="info"></p><div class="gewuerfelt"></div>
      <div class="knoepfe"><button class="leise" data-t="zurueck">Zurück</button><button class="leise" data-t="weg">Abräumen</button><button class="haupt" data-t="los">Würfeln</button></div></div></div>`));
  const summe = (w = neu) => Object.values(w).reduce((x, y) => x + y, 0);
  function zeige() {
    const c = ctx.ich.craps || { punkt: null, w: {}, letzte: [] };
    $$('.z', el).forEach((f) => {
      const k = f.dataset.k, s = (c.w[k] || 0) + (neu[k] || 0), j = $('.jeton', f);
      if (!s) j?.remove(); else if (j) j.textContent = kurz(s); else f.append(bau(html`<span class="jeton">${kurz(s)}</span>`));
      f.classList.toggle('liegt', !!c.w[k]); f.classList.toggle('an', k === 'p' + c.punkt);
      f.disabled = LINIE.includes(k) && !!c.punkt;
    });
    $$('.chip', el).forEach((x) => x.setAttribute('aria-checked', +x.dataset.c === chip));
    const s = summe(), liegt = summe(c.w), k = $('[data-t=los]', el);
    k.textContent = s ? `${geld(s)} setzen und würfeln` : 'Würfeln'; k.disabled = laeuft || !(s || liegt);
    $('[data-t=zurueck]', el).disabled = laeuft || !verlauf.length;
    $('[data-t=weg]', el).disabled = laeuft || !(s || Object.keys(c.w).some((x) => !LINIE.includes(x)));
    if (!laeuft) $('.wurfruf', el).textContent = c.punkt ? `Punkt ist die ${c.punkt}` : 'Neuer Würfler';
    $('.info', el).textContent = c.punkt ? `Kommt die ${c.punkt} vor der 7, gewinnt der Würfler.` : 'Erster Wurf: 7 und 11 gewinnen für den Würfler, 2, 3 und 12 verlieren. Alles andere wird sein Punkt.';
    $('.gewuerfelt', el).innerHTML = c.letzte?.length ? html`<p class="info">Letzte Würfe</p><ol class="letzte">${c.letzte.slice(0, 10).map(([x, y]) => html`<li class="${x + y === 7 ? 'rot' : ''}">${x + y}</li>`)}</ol>` : '';
  }
  const ORT = [[-1.15, 0.7], [1.15, 1.0]];
  buehne3d($('.wurfplatz', el), { fov: 27, von: [0, 6.4, 10.4], ziel: [0, 0.85, -0.5], weite: 7.6 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; b.szene.add(b.M.verschmelze(b.M.crapstisch())); $('.wurfplatz img', el).hidden = true;
    w3 = ORT.map(([px, pz], i) => { const g = b.M.wuerfel('#e01533', '#ffffff'); g.scale.setScalar(0.62); g.position.set(px, 0.62, pz); g.quaternion.setFromAxisAngle(new b.T.Vector3(0, 1, 0), i ? -0.3 : 0.5).multiply(b.M.wuerfelLage(i ? 3 : 4)); b.szene.add(g); return g; });
    b.zeichne();
  });
  async function los() {
    laeuft = true; zeige(); $$('.treffer, .daneben', el).forEach((x) => x.classList.remove('treffer', 'daneben')); $('.zahl', el).hidden = true;
    const r = await ctx.zug('craps', { wetten: neu }, summe());
    if (r) {
      neu = {}; verlauf = []; if (innerWidth < 1080) $('.wurfplatz', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      $('.wurfruf', el).textContent = 'Die Würfel rollen';
      if (b) await wuerfelwurf(b, w3, r.w, { orte: ORT, von: (i) => [5.4 + i * 0.9, 7.5 + i * 0.5], wand: -2.25 }); else await warte(dauer(900));
      if (weg) return;
      const s = r.w[0] + r.w[1], z = $('.zahl', el); z.textContent = s; z.hidden = false;
      for (const [l, k] of [[r.sieg, 'treffer'], [r.tot, 'daneben']]) l.forEach((x) => $(`.z[data-k=${x}]`, el).classList.add(k));
      const was = r.vor ? (s === r.vor ? `Punkt getroffen, die ${s}` : s === 7 ? 'Sieben, der Würfler ist raus' : `Gewürfelt: ${s}`) : r.punkt ? `Die ${s} ist jetzt der Punkt` : s === 7 || s === 11 ? `${s} im ersten Wurf` : `${s}, Craps`;
      if (r.fertig) ctx.fertig(r, was); else { ctx.zeigeGeld(); ton.chip(); }
      laeuft = false; zeige(); $('.wurfruf', el).textContent = was;
      return;
    }
    laeuft = false; zeige();
  }
  el.onclick = async (e) => {
    const x = e.target.closest('button');
    if (!x || laeuft) return;
    if (x.dataset.c) { chip = +x.dataset.c; ton.chip(); }
    else if (x.dataset.k) {
      if (summe() + chip * 100 > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht. Nimm einen kleineren Chip.');
      verlauf.push({ ...neu }); neu = { ...neu, [x.dataset.k]: (neu[x.dataset.k] || 0) + chip * 100 }; ton.chip();
    } else if (x.dataset.t === 'zurueck') neu = verlauf.pop() || {};
    else if (x.dataset.t === 'weg') {
      neu = {}; verlauf = [];
      if (Object.keys(ctx.ich.craps?.w || {}).some((k) => !LINIE.includes(k))) { laeuft = true; zeige(); await ctx.zug('craps.weg'); laeuft = false; ctx.zeigeGeld(); ton.chip(); }
    } else if (x.dataset.t === 'los') return los();
    zeige();
  };
  zeige();
  return { neu() { if (!laeuft) zeige(); }, ende() { weg = true; b?.ende(); } };
}
