import { $, $$, bau, bild, html, dauer, geld, lauf, merke, ton, warte } from '../ui.js';
import { BATTLE_GEGNER, BATTLE_MAX, KISTEN, KISTE_CHANCE, KISTE_STUFE, kistenWert } from '../odds.js';
import { DINGE, KISTENFARBE, STUFENFARBE } from '../dinge.js';
import { funken, mitte } from '../funken.js';

const NAMEN = ['Tante Gerda', 'Uwe mit Hut', 'xX_Rüdiger_Xx', 'Der Praktikant', 'Dr. All-in', 'Onkel Kies', 'Bernd das Boot', 'Sparfuchs', 'Kioskkönig', 'Mutti', 'Heinz Ketchup', 'Schlecht Gelaunt', 'Lars Vegas', 'Frau Doktor', 'Pechmarie', 'Hasso', 'Bot Günther', 'Dieter Drei-Prozent'];
const FARBE = ['#2fe08a', '#ff4a5e', '#ffb52e', '#38d9ff'], ZIEL = 22;

export default function (el, ctx) {
  let liste = [], gegner = 1, verrueckt = false, laeuft = false, weg = false;
  try { liste = JSON.parse(merke('battle') || '[]').filter((k) => k in KISTEN).slice(0, BATTLE_MAX); } catch { /* dann eben leer */ }
  if (!liste.length) liste = ['hinterhof', 'hinterhof', 'hinterhof'];
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="kistenwahl" aria-label="Kiste hinzufügen">${Object.entries(KISTEN).map(([k, c]) => html`<button data-k="${k}" style="--a:${KISTENFARBE[k][1]}" aria-label="${c.name} hinzufügen">${bild('kiste/' + k)}<b>${c.name}</b><small>${geld(c.preis)}</small></button>`)}</div><ol class="runden" aria-label="Runden"></ol><div class="arena"></div></div>
    <div class="pult"><h2>Gegner</h2><div class="wahl" role="radiogroup" aria-label="Gegner">${Array.from({ length: BATTLE_GEGNER }, (_, i) => html`<button role="radio" data-g="${i + 1}">1 gegen ${i + 1}</button>`)}</div>
      <label class="schalter"><input type="checkbox"><span><b>Verrückt</b>Der mieseste Fund gewinnt alles</span></label><p class="info"></p><button class="haupt"></button></div></div>`));
  const arena = $('.arena', el), knopf = $('.pult .haupt', el), f = funken($('.buehne', el)); let namen = [];
  const mische = () => { const l = [...NAMEN]; namen = ['Du', ...Array.from({ length: 3 }, () => l.splice(Math.floor(Math.random() * l.length), 1)[0])]; };
  const kosten = () => liste.reduce((a, k) => a + KISTEN[k].preis, 0), zufall = () => { let z = Math.floor(Math.random() * 10000), i = 0; while (z >= KISTE_CHANCE[i]) z -= KISTE_CHANCE[i++]; return i; };
  const ding = (k, i, offen) => (KISTE_STUFE[i] === 4 && !offen ? html`<li class="geheim" style="--f:${STUFENFARBE[4]}"><b>?</b></li>` : html`<li style="--f:${STUFENFARBE[KISTE_STUFE[i]]}"><img src="bilder/ding/${k}-${i}.webp" alt="" draggable="false"></li>`);
  function leer(n = gegner) { arena.className = `arena n${n + 1}`; arena.innerHTML = Array.from({ length: n + 1 }, (_, p) => html`<section style="--p:${FARBE[p]}"><header><i>${namen[p][0]}</i><span><b>${namen[p]}</b><output>0 €</output></span></header><div class="fallrolle"><ul>${Array.from({ length: 4 }, (_, j) => ding(liste[0] || 'hinterhof', (j * 3 + p * 2) % 9))}</ul></div><ol class="beute"></ol></section>`).join(''); }
  function runden(j = -1, k = liste) { $('.runden', el).innerHTML = k.map((x, i) => html`<li class="${i === j ? 'dran' : i < j ? 'war' : ''}"><button data-i="${i}" aria-label="${KISTEN[x].name} entfernen" ${laeuft ? html`disabled` : ''}>${bild('kiste/' + x)}</button></li>`).join('') + (laeuft ? '' : Array.from({ length: BATTLE_MAX - k.length }, () => '<li class="frei"></li>').join('')); }
  function zeige() {
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', +x.dataset.g === gegner); x.disabled = laeuft; }); $$('.kistenwahl button', el).forEach((x) => { x.disabled = laeuft || liste.length >= BATTLE_MAX; }); $('.schalter input', el).disabled = laeuft;
    const c = kosten(); knopf.disabled = laeuft || !liste.length; knopf.textContent = liste.length ? `Für ${geld(c)} kämpfen` : 'Wähle eine Kiste';
    $('.pult .info', el).textContent = laeuft ? 'Läuft. Anfeuern hilft nicht, schadet aber auch nicht.' : `Der Sieger bekommt den Wert aller Funde. Im Schnitt sind das ${geld(c * (gegner + 1))}. Deine Chance: 1 zu ${gegner + 1}.`;
  }
  async function los() {
    laeuft = true; zeige(); runden(); const k = [...liste], r = await ctx.zug('battle', { kisten: k, gegner, verrueckt }, kosten());
    if (r) {
      mische(); leer(); merke('battle', JSON.stringify(k)); if (innerWidth < 1080) arena.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const teile = $$('section', arena), sum = teile.map(() => 0);
      for (let j = 0; j < k.length && !weg; j++) {
        runden(j, k); const rollen = teile.map((s, p) => { const u = $('.fallrolle ul', s); u.innerHTML = Array.from({ length: ZIEL + 3 }, (_, i) => ding(k[j], i === ZIEL ? r.zuege[p][j][0] : zufall())).join(''); return u; });
        const h = rollen[0].children[0].offsetHeight, fenster = rollen[0].parentElement.clientHeight, von = 1, T = dauer(j === k.length - 1 ? 3600 : 2500) / 1000, off = teile.map(() => (Math.random() - 0.5) * 0.7); let alt = 0;
        await new Promise((ok) => lauf((t) => {
          if (weg) { ok(); return false; } const u = Math.min(1, t / T), e = 1 - (1 - u) ** 3.6, nach = Math.min(1, Math.max(0, (t - T) / 0.25));
          rollen.forEach((x, p) => { x.style.transform = `translate3d(0,${fenster / 2 - (von + (ZIEL + off[p] * (1 - nach) - von) * e + 0.5) * h}px,0)`; });
          const jetzt = Math.floor(von + (ZIEL - von) * e); if (jetzt !== alt) { alt = jetzt; ton.spiel([[900 + u * 500, 0, 0.02]], 'square', 0.016); } if (nach < 1) return true; ok(); return false;
        }));
        if (weg) return; let best = 0;
        teile.forEach((s, p) => {
          const [i] = r.zuege[p][j], w = kistenWert(k[j], i); sum[p] += w; best = Math.max(best, KISTE_STUFE[i]); const li = bau(ding(k[j], i, true)); li.title = DINGE[k[j]][i][0]; li.append(bau(html`<small>${geld(w)}</small>`)); $('.beute', s).append(li);
          if (KISTE_STUFE[i] === 4) rollen[p].children[ZIEL].replaceWith(bau(ding(k[j], i, true))); rollen[p].children[ZIEL].classList.add('da'); $('output', s).textContent = geld(sum[p]);
          if (KISTE_STUFE[i] >= 2) { const [x, y] = mitte($('.fallrolle', s), $('.buehne', el)); f.knall(x, y, STUFENFARBE[KISTE_STUFE[i]], 20 * KISTE_STUFE[i], 300); }
        });
        const v = r.verrueckt ? Math.min(...sum) : Math.max(...sum); teile.forEach((s, p) => s.classList.toggle('vorn', sum[p] === v)); best >= 3 ? ton.gross() : ton.spiel([[520 + best * 160, 0, 0.12], [780 + best * 160, 0.05, 0.16]], 'triangle', 0.06);
        await warte(dauer(best >= 2 ? 900 : 450));
      }
      if (weg) return;
      teile.forEach((s, p) => { s.classList.remove('vorn'); s.classList.add(p === r.sieger ? 'sieg' : 'raus'); }); runden(k.length, k);
      if (r.sieger === 0) { const [x, y] = mitte(teile[0], $('.buehne', el)); f.knall(x, y, '#ffd24a', 90, 480); }
      ctx.fertig(r, r.sieger === 0 ? `Du räumst ${geld(r.topf)} ab` : `${namen[r.sieger]} nimmt alles mit`);
    }
    laeuft = false; zeige(); runden();
  }
  el.onclick = (ev) => {
    const x = ev.target.closest('button'); if (!x || laeuft) return; const d = x.dataset;
    if (d.k && liste.length < BATTLE_MAX) liste.push(d.k); else if (d.i) liste.splice(+d.i, 1); else if (d.g) { gegner = +d.g; leer(); } else if (x === knopf) return los(); else return;
    ton.chip(); runden(); zeige();
  };
  $('.schalter input', el).onchange = (ev) => { verrueckt = ev.target.checked; ton.chip(); };
  mische(); leer(); runden(); zeige();
  return { ende() { weg = true; f.ende(); } };
}
