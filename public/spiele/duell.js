import { $, avatar, bau, bild, html, einsatzFeld, geld, ton } from '../ui.js';
import { muenzwurf } from '../drei/muenzwurf.js';

/** Zwei Spieler, ein Topf, eine Münze. Die Krone gehört immer dem, der gefordert hat. */
export default function (el, ctx) {
  let wer = [], warten = false, letzte = null, an = ctx.gegen || '';
  ctx.gegen = '';
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="ecke links"><span class="avatar"></span><b></b><small>Krone</small></div><output class="topf"></output><div class="ecke rechts"><span class="avatar"></span><b></b><small>Null</small></div><div class="muenzplatz">${bild('spiel/muenze', 'Münze')}</div><p class="info"></p></div>
    <div class="pult"><div class="neu"></div><section class="offen"><h2>Offene Duelle</h2><ul></ul></section></div></div>`));
  const e = einsatzFeld(ctx), wen = bau(html`<label>Gegner<select></select></label>`), start = bau(html`<button class="haupt">Duell anbieten</button>`);
  const haus = bau(html`<button class="haupt">Gegen das Haus spielen</button>`), weg = bau(html`<button class="leise">Zurückziehen</button>`);
  $('.neu', el).append(e.el, wen, start, haus, weg);
  const w = muenzwurf($('.muenzplatz', el), 'arena');
  const ecke = (wo, name) => { const x = $('.ecke.' + wo, el); $('.avatar', x).outerHTML = name ? avatar({ name, bild: name === ctx.ich.name ? ctx.ich.bild : wer.find((p) => p.name === name)?.bild }) : '<span class="avatar">?</span>'; $('b', x).textContent = name || 'Wer will?'; };
  ctx.spieler().then((l) => {
    wer = l;
    $('select', wen).innerHTML = html`<option value="">Jeder darf annehmen</option>${l.map((p) => html`<option value="${p.id}">${p.name}${p.da ? ' (online)' : ''}</option>`)}`;
    $('select', wen).value = an; if ($('select', wen).selectedIndex < 0) $('select', wen).value = '';
  });
  function zeige() {
    const mein = ctx.ich.duelle.find((d) => d.von === ctx.ich.id), andere = ctx.ich.duelle.filter((d) => d !== mein);
    e.el.hidden = wen.hidden = start.hidden = !!mein; haus.hidden = weg.hidden = !mein;
    start.disabled = haus.disabled = weg.disabled = warten; e.sperre(warten);
    $('.offen ul', el).innerHTML = andere.length ? andere.map((d) => html`<li class="${d.fuerMich ? 'mich' : ''}"><span><b>${d.name}</b><small>${d.fuerMich ? 'fordert dich heraus' : 'gegen jeden'}</small></span><button class="leise" data-v="${d.von}" data-b="${d.bet}" ${ctx.ich.bal < d.bet || warten ? 'disabled' : ''}>${geld(d.bet)} annehmen</button></li>`).join('') : '<li class="leer">Gerade keins. Mach den Anfang.</li>';
    if (warten) return;
    el.firstElementChild.classList.toggle('lauert', !!mein);
    if (mein) { letzte = null; ecke('links', ctx.ich.name); ecke('rechts', mein.an); $('.topf', el).textContent = geld(mein.bet * 2); $('.info', el).textContent = mein.an ? `${mein.an} sieht deine Forderung in der Lobby. Du kannst solange weiterspielen.` : 'Warte auf einen Gegner. Du kannst solange weiterspielen, du bekommst Bescheid.'; } else if (!letzte) { ecke('links', ctx.ich.name); ecke('rechts', ''); $('.topf', el).textContent = ''; $('.info', el).textContent = 'Beide legen gleich viel hin, die Münze entscheidet. Der Gewinner bekommt alles.'; }
  }
  /** Spielt ein entschiedenes Duell ab, egal wer es ausgelöst hat. */
  async function zeigeDuell(r) {
    warten = true; letzte = r; zeige(); if (innerWidth < 1080) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const ichKopf = r.kopf === ctx.ich.name, t = el.firstElementChild; t.classList.remove('lauert', 'l', 'r');
    ecke('links', ichKopf ? ctx.ich.name : r.gegner); ecke('rechts', ichKopf ? r.gegner : ctx.ich.name);
    $('.topf', el).textContent = geld(r.gesetzt * 2); $('.info', el).textContent = '';
    await w.wirf(r.seite);
    if (!el.isConnected) return;
    t.classList.add(r.seite === 'kopf' ? 'l' : 'r');
    $('.info', el).textContent = r.netto > 0 ? `${r.gegner} ist ${geld(r.gesetzt)} ärmer.` : `${r.gegner} nimmt dir ${geld(r.gesetzt)} ab.`;
    ctx.fertig(r, r.netto > 0 ? 'Duell gewonnen' : 'Duell verloren'); warten = false; zeige();
  }
  const zug = async (was, daten, c) => { if (warten) return; warten = true; zeige(); const r = await ctx.zug('duell.' + was, daten, c); warten = false; if (r?.fertig) return zeigeDuell(r); if (r) { ton.chip(); ctx.zeigeGeld(); } zeige(); };
  start.onclick = () => { const c = e.cent; zug('neu', { einsatz: c, an: $('select', wen).value || null }, c); };
  haus.onclick = () => zug('haus', {}); weg.onclick = () => zug('weg', {});
  $('.offen', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x) zug('an', { wer: x.dataset.v, einsatz: +x.dataset.b }, +x.dataset.b); };
  zeige();
  return { neu: zeige, duell: zeigeDuell, get frei() { return !warten; }, ende() { w.ende(); } };
}
