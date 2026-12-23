import { $, avatar, bau, bild, html, dauer, einsatzFeld, geld, lauf, ton, warte } from '../ui.js';
import { jackpotrad } from '../drei/ring.js';

const FARBE = ['#ff3b52', '#2f8cff', '#ffc21a', '#2fd06a', '#a04aff', '#ff8a1f', '#1fc7d0', '#ff4fb0'];
const prozent = (x) => (x * 100).toLocaleString('de-DE', { maximumFractionDigits: x < 0.1 ? 1 : 0 }) + ' %';
const punkt = (a, r) => [200 + Math.sin(a) * r, 200 - Math.cos(a) * r].map((x) => x.toFixed(2)).join(' ');
/** Ein Topf für alle: Die Chance ist der eigene Anteil am Topf, einer bekommt alles. */
export default function (el, ctx) {
  let warten = false, dreht = false, uhr = 0, ziel = 0, weg = false, rad = null, bogen = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="topfring"><div class="rad3d"></div><i class="topfzeiger"></i><div class="scheibe"></div><div class="topfmitte">${bild('spiel/jackpot', 'Topf voller Münzen')}<b></b><small></small></div></div></div>
    <div class="pult"><button class="haupt">In den Topf werfen</button><button class="haupt" data-t="haus">Gegen das Haus antreten</button><button class="leise" data-t="raus">Zurückholen</button><p class="info"></p><section class="imtopf"><h2>Im Topf</h2><ol></ol></section></div></div>`));
  const e = einsatzFeld(ctx), rein = $('.haupt', el), haus = $('[data-t=haus]', el), raus = $('[data-t=raus]', el), scheibe = $('.scheibe', el); $('.pult', el).prepend(e.el);
  const summe = (l) => l.reduce((a, x) => a + x.cent, 0);
  /** Zeichnet die Anteile als Ring, die Bilder der Spieler sitzen auf ihren Stücken. */
  function male(l) {
    const s = summe(l); let a = 0;
    const st = l.map((x, i) => { const w = (x.cent / s) * Math.PI * 2, von = a; a += w; return { x, i, von, w, m: von + w / 2 }; });
    bogen = st.map(({ i, von, w }) => ({ von, w, farbe: FARBE[i % 8] })); rad?.male(bogen);
    scheibe.innerHTML = html`<svg viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="164" class="leerring"/>${st.map(({ i, von, w }) => (w > 6.28 ? html`<circle cx="200" cy="200" r="164" fill="none" stroke="${FARBE[i % 8]}" stroke-width="52"/>` : html`<path d="M${punkt(von, 164)}A164 164 0 ${w > Math.PI ? 1 : 0} 1 ${punkt(von + w, 164)}" fill="none" stroke="${FARBE[i % 8]}" stroke-width="52"/>`))}${l.length > 1 ? st.map(({ von }) => html`<path d="M${punkt(von, 136)}L${punkt(von, 192)}" stroke="#08080a" stroke-width="4"/>`) : ''}</svg>${st.filter((q) => q.w > 0.3).map(({ x, m }) => html`<span style="left:${50 + Math.sin(m) * 41}%;top:${50 - Math.cos(m) * 41}%">${avatar(x)}</span>`)}`;
  }
  function liste(l, sieger) {
    const s = summe(l);
    $('.imtopf ol', el).innerHTML = l.length ? l.map((x, i) => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''} ${sieger === i ? 'sieger' : ''}" style="--f:${FARBE[i % 8]}">${avatar(x)}<span><b>${x.name}</b><small>${geld(x.cent)}</small></span><em>${prozent(x.cent / s)}</em></li>`).join('') : '<li class="leer">Noch leer. Einer muss ja anfangen.</li>';
  }
  function zeige() {
    const t = ctx.ich.topf, l = t.e, ich = l.find((x) => x.id === ctx.ich.id), allein = l.length === 1 && !!ich, fest = warten || dreht;
    rein.disabled = haus.disabled = raus.disabled = fest; e.sperre(fest); haus.hidden = raus.hidden = !allein;
    rein.textContent = ich ? 'Noch was drauflegen' : 'In den Topf werfen'; rein.className = allein ? 'leise' : 'haupt';
    if (dreht) return;
    $('.info', el).textContent = allein ? 'Sobald ein Zweiter einwirft, laufen 25 Sekunden. Oder du trittst gegen drei vom Haus an, jeder mit deinem Einsatz: Chance 1 zu 4, der Topf zahlt 4×.' : l.length > 1 ? 'Wer mehr einwirft, hat mehr Chancen. Der Topf bleibt trotzdem fair.' : 'Alle werfen in denselben Topf. Dein Anteil ist deine Chance, einer bekommt alles.';
    male(l); liste(l); drehe(0);
    $('.topfmitte b', el).textContent = geld(summe(l)); ziel = t.rest == null ? 0 : performance.now() + t.rest; tick();
  }
  const drehe = (grad) => { scheibe.style.transform = `rotate(${grad}deg)`; return rad?.dreh((grad / 180) * Math.PI); };
  jackpotrad($('.rad3d', el)).then((x) => { if (!x) return; if (weg) return x.ende(); rad = x; $('.topfring', el).classList.add('drei-an'); rad.male(bogen); });
  function tick() {
    if (dreht) return;
    const s = ziel ? Math.max(0, Math.ceil((ziel - performance.now()) / 1000)) : null, k = $('.topfmitte small', el), alt = k.textContent;
    k.textContent = s == null ? (ctx.ich.topf.e.length ? 'Wartet auf Gegner' : 'Der Topf ist leer') : s ? `Ziehung in ${s} s` : 'Wird gezogen';
    el.firstElementChild.classList.toggle('eilig', s != null && s <= 5); if (s && s <= 5 && alt !== k.textContent) ton.tick();
  }
  uhr = setInterval(tick, 200);
  /** Spielt eine gezogene Runde ab, egal ob gegen Spieler oder das Haus. */
  async function runde(r) {
    if (dreht) return;
    dreht = true; zeige(); male(r.teile); liste(r.teile); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    $('.topfmitte b', el).textContent = geld(r.topf); $('.topfmitte small', el).textContent = 'Und der Topf geht an …';
    const T = dauer(6800), ende = 360 * 7 - r.wurf * 360, kurve = (u) => 1 - (1 - u) ** 3.6;
    let alt = 0; rad?.feuer(true);
    await (rad?.spiele ?? ((f) => new Promise((ok) => lauf((t) => { if (f(t) === false) { ok(); return false; } return true; }))))((t) => {
      if (weg) return false;
      const u = Math.min(1, (t * 1000) / T), grad = kurve(u) * ende, kam = drehe(grad), n = Math.floor(grad / 24);
      if (kam) ton.spiel([[900, 0, 0.03]], 'square', 0.03); else if (n !== alt) ton.tick(); alt = n;
      return u < 1;
    });
    rad?.feuer(false); if (weg) return;
    const s = r.teile[r.sieger]; liste(r.teile, r.sieger); $('.topfmitte small', el).textContent = `${s.name} bekommt alles`; $('.topfring', el).classList.add('gezogen');
    if (r.mein) ctx.fertig(r.mein, r.mein.netto > 0 ? 'Der Topf gehört dir' : `${s.name} nimmt den Topf`); else ton.gewinn();
    await warte(dauer(3200)); if (weg) return;
    $('.topfring', el).classList.remove('gezogen'); dreht = false; warten = false; zeige();
  }
  const zug = async (was, daten, c) => {
    if (warten || dreht) return; warten = true; zeige();
    const r = await ctx.zug('topf.' + was, daten, c); warten = false; if (weg) return;
    if (r?.teile) return runde(r); if (r) { ton.chip(); ctx.zeigeGeld(); } zeige();
  };
  rein.onclick = () => { const c = e.cent; zug('rein', { einsatz: c }, c); };
  haus.onclick = () => zug('haus', {}); raus.onclick = () => zug('raus', {});
  zeige();
  return { neu() { if (!warten) zeige(); }, runde, get frei() { return !dreht; }, ende() { weg = true; clearInterval(uhr); rad?.ende(); } };
}
