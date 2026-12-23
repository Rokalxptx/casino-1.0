import { $, $$, avatar, bau, bild, html, dauer, geld, lauf, merke, ton, warte } from '../ui.js';
import { BATTLE_GEGNER, BATTLE_MAX, KISTEN, KISTE_CHANCE, KISTE_STUFE, kistenWert } from '../odds.js';
import { DINGE, KISTENFARBE, STUFENFARBE } from '../dinge.js';
import { funken, mitte } from '../funken.js';

const NAMEN = ['Tante Gerda', 'Uwe mit Hut', 'xX_Rüdiger_Xx', 'Der Praktikant', 'Dr. All-in', 'Onkel Kies', 'Bernd das Boot', 'Sparfuchs', 'Kioskkönig', 'Mutti', 'Heinz Ketchup', 'Schlecht Gelaunt', 'Lars Vegas', 'Frau Doktor', 'Pechmarie', 'Hasso', 'Bot Günther', 'Dieter Drei-Prozent'];
const FARBE = ['#2fe08a', '#ff4a5e', '#ffb52e', '#38d9ff'], ZIEL = 22;

export default function (el, ctx) {
  let liste = [], gegner = 1, verrueckt = false, laeuft = false, weg = false, echt = merke('battleart') === 'echt' || !!ctx.ich.raeume.length, wartet = false, nachhall = false, letztes = null;
  try { liste = JSON.parse(merke('battle') || '[]').filter((k) => k in KISTEN).slice(0, BATTLE_MAX); } catch { /* dann eben leer */ }
  if (!liste.length) liste = ['hinterhof', 'hinterhof', 'hinterhof'];
  el.append(bau(html`<div class="tisch"><div class="buehne"><ol class="runden" aria-label="Runden"></ol><div class="arena"></div><div class="kistenwahl" aria-label="Kiste hinzufügen">${Object.entries(KISTEN).map(([k, c]) => html`<button data-k="${k}" style="--a:${KISTENFARBE[k][1]}" aria-label="${c.name} hinzufügen">${bild('kiste/' + k)}<b>${c.name}</b><small>${geld(c.preis)}</small></button>`)}</div></div>
    <div class="pult"><div class="wahl tischwahl" role="radiogroup" aria-label="Gegen wen"><button role="radio" data-m="">Bots</button><button role="radio" data-m="echt">Echte Spieler <i></i></button></div><div class="wahl" role="radiogroup" aria-label="Gegner">${Array.from({ length: BATTLE_GEGNER }, (_, i) => html`<button role="radio" data-g="${i + 1}">1 gegen ${i + 1}</button>`)}</div>
      <label class="schalter"><input type="checkbox"><span><b>Verrückt</b>Der mieseste Fund gewinnt alles</span></label><p class="info"></p><button class="haupt"></button><button class="leise revanche" hidden></button><button class="leise wegda" hidden></button><section class="offen raeume" hidden><h2>Offene Battles</h2><ul></ul></section></div></div>`));
  const arena = $('.arena', el), knopf = $('.pult .haupt', el), wegda = $('.wegda', el), revanche = $('.revanche', el), f = funken($('.buehne', el)); let namen = [], bilder = [];
  const mein = () => ctx.ich.raeume.find((x) => x.e.some((p) => p.id === ctx.ich.id));
  /** leute: echte Mitspieler ab Platz 1, der Rest wird mit Hausnamen aufgefüllt. */
  const mische = (leute = []) => { const l = [...NAMEN]; namen = ['Du', ...Array.from({ length: 3 }, (_, i) => leute[i + 1]?.name || l.splice(Math.floor(Math.random() * l.length), 1)[0])]; bilder = [ctx.ich, ...Array.from({ length: 3 }, (_, i) => leute[i + 1])]; };
  const kosten = () => liste.reduce((a, k) => a + KISTEN[k].preis, 0), zufall = () => { let z = Math.floor(Math.random() * 10000), i = 0; while (z >= KISTE_CHANCE[i]) z -= KISTE_CHANCE[i++]; return i; };
  const ding = (k, i, offen) => (KISTE_STUFE[i] === 4 && !offen ? html`<li class="geheim" style="--f:${STUFENFARBE[4]}"><b>?</b></li>` : html`<li style="--f:${STUFENFARBE[KISTE_STUFE[i]]}"><img src="bilder/ding/${k}-${i}.webp" alt="" draggable="false"></li>`);
  function leer(n = gegner) { arena.className = `arena n${n + 1}`; arena.innerHTML = Array.from({ length: n + 1 }, (_, p) => html`<section style="--p:${FARBE[p]}"><header>${bilder[p] ? avatar(bilder[p]) : html`<i>${namen[p][0]}</i>`}<span><b>${namen[p]}</b><output>0 €</output></span></header><div class="fallrolle"><ul>${Array.from({ length: 4 }, (_, j) => ding(liste[0] || 'hinterhof', (j * 3 + p * 2) % 9))}</ul></div><ol class="beute"></ol></section>`).join(''); }
  /** Vor dem Start: Wer sitzt schon da, welche Plätze sind noch frei? */
  function platz(m) {
    const da = [...m.e.filter((p) => p.id === ctx.ich.id), ...m.e.filter((p) => p.id !== ctx.ich.id)]; arena.className = `arena wartet n${m.plaetze}`;
    arena.innerHTML = Array.from({ length: m.plaetze }, (_, p) => (da[p] ? html`<section style="--p:${FARBE[p]}"><header>${avatar(da[p])}<span><b>${p ? da[p].name : 'Du'}</b><output>bereit</output></span></header><div class="sitz">${bild('kiste/' + m.kisten[p % m.kisten.length])}</div></section>` : html`<section class="frei" style="--p:${FARBE[p]}"><header><i>?</i><span><b>Platz frei</b><output>wartet</output></span></header><div class="sitz"></div></section>`)).join('');
  }
  function runden(j = -1, k = liste) { $('.runden', el).innerHTML = k.map((x, i) => html`<li class="${i === j ? 'dran' : i < j ? 'war' : ''}"><button data-i="${i}" aria-label="${KISTEN[x].name} entfernen" ${laeuft || (echt && mein()) ? html`disabled` : ''}>${bild('kiste/' + x)}</button></li>`).join('') + (laeuft || (echt && mein()) ? '' : Array.from({ length: BATTLE_MAX - k.length }, () => '<li class="frei"></li>').join('')); }
  /** Hat ein Gegner von eben schon wieder aufgemacht, steigt man dort ein. */
  const rueckspiel = () => letztes && ctx.ich.raeume.find((x) => x.von !== ctx.ich.id && letztes.leute.some((p) => p?.name === x.e[0].name) && String(x.kisten) === String(letztes.kisten));
  function zeige() {
    const m = echt && !laeuft ? mein() : null, zu = laeuft || !!m; $$('.tischwahl button', el).forEach((b) => { b.setAttribute('aria-checked', (b.dataset.m === 'echt') === echt); b.disabled = laeuft; });
    $('.tischwahl i', el).textContent = ctx.ich.raeume.length || ''; $('.raeume', el).hidden = !echt || laeuft; wegda.hidden = !m; wegda.disabled = wartet; revanche.hidden = !echt || laeuft || !!m || !letztes; revanche.disabled = wartet || ctx.ich.bal < (letztes?.gesetzt || 0);
    if (letztes) revanche.textContent = rueckspiel() ? `Revanche annehmen, ${geld(letztes.gesetzt)}` : `Revanche für ${geld(letztes.gesetzt)}`; el.firstElementChild.classList.toggle('imraum', !!m); el.firstElementChild.classList.toggle('spielt', laeuft);
    if (echt) $('.raeume ul', el).innerHTML = ctx.ich.raeume.filter((x) => x !== m).map((x) => html`<li><div><span class="koepfe">${x.e.map((p) => avatar(p))}${Array.from({ length: x.plaetze - x.e.length }, () => html`<span class="avatar frei">+</span>`)}</span><span class="kistchen">${x.kisten.map((k) => bild('kiste/' + k))}</span></div><div><span><b>${x.e[0].name}</b><small>${x.verrueckt ? 'Verrückt, ' : ''}${x.e.length} von ${x.plaetze} da</small></span><button class="leise" data-v="${x.von}" ${m || wartet || ctx.ich.bal < x.bet ? html`disabled` : ''}>${geld(x.bet)} mitgehen</button></div></li>`).join('') || (m ? '<li class="leer">Sonst ist gerade nichts offen.</li>' : '<li class="leer">Gerade keins offen. Mach du eins auf, die anderen sehen es sofort.</li>');
    $$('.wahl [data-g]', el).forEach((x) => { x.setAttribute('aria-checked', +x.dataset.g === gegner); x.disabled = zu; }); $$('.kistenwahl button', el).forEach((x) => { x.disabled = zu || liste.length >= BATTLE_MAX; }); $('.schalter input', el).disabled = zu;
    if (m) {
      const ichHost = m.von === ctx.ich.id, frei = m.plaetze - m.e.length; knopf.hidden = !ichHost; knopf.disabled = wartet; knopf.textContent = m.e.length > 1 ? `Rest mit Bots füllen und los` : 'Doch gegen Bots spielen'; wegda.textContent = ichHost ? 'Battle abblasen' : 'Doch lieber gehen';
      $('.pult .info', el).textContent = `${frei === 1 ? 'Noch ein Platz' : `Noch ${frei} Plätze`}, dann geht es von allein los. Du kannst solange woanders spielen.`; return;
    }
    knopf.hidden = false;
    if (echt && !laeuft) {
      const c = kosten(); knopf.disabled = wartet || !liste.length; knopf.textContent = liste.length ? `Battle für ${geld(c)} öffnen` : 'Wähle eine Kiste';
      $('.pult .info', el).textContent = `Jeder zahlt gleich viel und öffnet dieselben Kisten. Der Sieger bekommt mindestens ${geld(Math.floor(kosten() * (gegner + 1) * 0.75))} und alle Skins. Deine Chance: 1 zu ${gegner + 1}.`; return;
    }
    const c = kosten(); knopf.disabled = laeuft || !liste.length; knopf.textContent = liste.length ? `Für ${geld(c)} kämpfen` : 'Wähle eine Kiste';
    $('.pult .info', el).textContent = laeuft ? 'Läuft. Anfeuern hilft nicht, schadet aber auch nicht.' : `Der Sieger bekommt mindestens ${geld(Math.floor(c * (gegner + 1) * 0.75))}, im Schnitt ${geld(c * (gegner + 1))}. Deine Chance: 1 zu ${gegner + 1}.`;
  }
  async function los() {
    laeuft = true; zeige(); runden(); const k = [...liste], r = await ctx.zug('battle', { kisten: k, gegner, verrueckt }, kosten());
    if (r) merke('battle', JSON.stringify(k));
    return spiele_(r, k);
  }
  /** Spielt ein entschiedenes Battle ab, egal wer den letzten Platz genommen hat. */
  async function spiele_(r, k = r.kisten) {
    laeuft = true; zeige(); runden(-1, k);
    if (r) {
      mische(r.leute); leer(k.length && r.zuege.length - 1); if (innerWidth < 1080) arena.scrollIntoView({ block: 'center', behavior: 'smooth' });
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
      ctx.fertig(r.leute?.filter(Boolean).length > 1 ? { ...r, unter: 'raum' } : r, r.sieger === 0 ? `Du räumst ${geld(r.topf)} ab` : `${namen[r.sieger]} nimmt alles mit`);
    }
    laeuft = false; nachhall = !!r?.raum; letztes = r?.leute?.filter(Boolean).length > 1 ? r : null; zeige(); runden();
  }
  const zug = async (was, daten, c) => { if (wartet || laeuft) return; wartet = true; nachhall = false, letztes = null; zeige(); const r = await ctx.zug('raum.' + was, daten, c); wartet = false; if (weg || laeuft) return; if (r?.fertig) return spiele_(r); if (r) { ton.chip(); ctx.zeigeGeld(); } neu(); if (r && mein() && innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  /** Neuer Stand von außen: Plätze und offene Battles nachziehen. */
  function neu() { if (laeuft) return; const m = echt && mein(); zeige(); if (m) { nachhall = false, letztes = null; platz(m); runden(-1, m.kisten); } else { if (arena.classList.contains('wartet')) { mische(); leer(); } if (!nachhall) runden(); } }
  el.onclick = (ev) => {
    const x = ev.target.closest('button'); if (!x || laeuft || wartet) return; const d = x.dataset, m = echt && mein();
    if ('m' in d) { echt = d.m === 'echt'; merke('battleart', d.m); ton.chip(); return neu(); }
    if (d.v) { const o = ctx.ich.raeume.find((q) => q.von === d.v); if (o) zug('rein', { wer: o.von, t: o.t }, o.bet); return; }
    if (x === revanche) { const o = rueckspiel(), z = letztes; return o ? zug('rein', { wer: o.von, t: o.t }, o.bet) : zug('neu', { kisten: z.kisten, verrueckt: z.verrueckt, plaetze: z.zuege.length }, z.gesetzt); }
    if (x === wegda) return zug('weg', {});
    if (m) { if (x === knopf) zug('bots', {}); return; }
    if (x === knopf && echt) { merke('battle', JSON.stringify(liste)); return zug('neu', { kisten: liste, verrueckt, plaetze: gegner + 1 }, kosten()); }
    if (d.k && liste.length < BATTLE_MAX) liste.push(d.k); else if (d.i) liste.splice(+d.i, 1); else if (d.g) { gegner = +d.g; leer(); } else if (x === knopf) return los(); else return;
    ton.chip(); runden(); zeige();
  };
  $('.schalter input', el).onchange = (ev) => { verrueckt = ev.target.checked; ton.chip(); };
  mische(); leer(); neu();
  return { neu, raum(r) { nachhall = false, letztes = null; return spiele_(r); }, get frei() { return !laeuft; }, ende() { weg = true; f.ende(); } };
}
