// Arena: Rang, Tagesturnier, Herausforderungen und Liga.
import { $, $$, avatar, bau, bild, einsatzFeld, geld, html, plus, roh, ton, warte, zahl } from './ui.js';
import { MESSBAR, PREISE, RAENGE, RUNDEN, TURNIER_RUNDEN, rangVon, summe } from './liga.js';

let zaehler = 0;
/** Wappen eines Ranges, je höher, desto mehr Zacken und Glanz. */
export function wappen(w, art = '') {
  const r = rangVon(w), [name, , f, g] = RAENGE[r], n = ++zaehler;
  const strahlen = r < 3 ? '' : Array.from({ length: 6 + r }, (_, i) => `<path d="M50 50 47 ${r > 4 ? 0 : 4}h6z" transform="rotate(${(i / (6 + r)) * 360} 50 50)"/>`).join('');
  const sterne = Array.from({ length: Math.min(r, 3) }, (_, i) => `<path d="m0-5 1.500 3.200 3.500.4-2.600 2.400.7 3.500L0 2.800-3.100 4.500l.7-3.500L-5-1.400l3.500-.4z" transform="translate(${50 + (i - (Math.min(r, 3) - 1) / 2) * 12} 77)"/>`).join('');
  return html`<span class="wappen r${r} ${art}" style="--f:${f};--g:${g}" role="img" aria-label="Rang ${name}">${roh(`<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="wa${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".22" stop-color="${f}"/><stop offset=".55" stop-color="${g}"/><stop offset=".78" stop-color="${f}"/><stop offset="1" stop-color="${g}"/></linearGradient><radialGradient id="wb${n}" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="${g}"/><stop offset="1" stop-color="#07070b"/></radialGradient></defs><g class="strahlen" fill="${f}">${strahlen}</g>${r > 1 ? `<path d="M22 38C6 40 4 58 14 70c2-9 6-13 13-16zM78 38c16 2 18 20 8 32-2-9-6-13-13-16z" fill="url(#wa${n})" opacity=".9"/>` : ''}<path d="M50 9 82 20v30c0 21-14 34-32 42C32 84 18 71 18 50V20z" fill="url(#wa${n})"/><path d="M50 16 76 25v25c0 17-11 28-26 35-15-7-26-18-26-35V25z" fill="url(#wb${n})"/><ellipse cx="50" cy="46" rx="11" ry="16" fill="none" stroke="url(#wa${n})" stroke-width="7"/><g fill="${f}">${sterne}</g></svg>`)}</span>`;
}
/** Wie weit es bis zum nächsten Rang ist. */
export function rangStand(w) {
  const r = rangVon(w), jetzt = RAENGE[r], dann = RAENGE[r + 1];
  return { name: jetzt[0], dann: dann?.[0], fehlt: dann ? dann[1] - w : 0, p: dann ? Math.max(4, ((w - (r ? jetzt[1] : 700)) / (dann[1] - (r ? jetzt[1] : 700))) * 100) : 100 };
}
const restzeit = (ts) => { const m = Math.max(0, Math.round((ts - Date.now()) / 60e3)); return m >= 60 ? `${Math.floor(m / 60)} Std. ${m % 60} Min.` : `${m} Min.`; };
/** Eine Kerbe je Runde: grau verloren, hell gewonnen, golden ab dem Dreifachen. */
export const kerben = (l, n) => html`<span class="kerben" aria-hidden="true">${Array.from({ length: n }, (_, i) => html`<i class="${i >= l.length ? '' : l[i] >= 300 ? 'super' : l[i] > 100 ? 'gut' : l[i] ? 'mittel' : 'nix'}"></i>`)}</span>`;
const platz = (t, id) => t.liste.findIndex((x) => x.id === id) + 1;

/** Leiste über einem Spiel: alles, wofür diese Runden gerade zählen. */
export function spielleiste(ich, spiel) {
  const a = ich.arena, t = a.turnier, l = [];
  if (t.spiel === spiel) {
    if (!t.meine) l.push(html`<button class="kampfzeile ruf" data-rein><span><b>Heute Turnier in diesem Spiel</b><small>Deine nächsten ${TURNIER_RUNDEN} Runden zählen. Platz 1 bringt ${geld(PREISE[0])}.</small></span><em>Mitmachen</em></button>`);
    else l.push(html`<a class="kampfzeile" href="#arena"><span><b>Turnier: ${t.meine.length < TURNIER_RUNDEN ? `Runde ${t.meine.length + 1} von ${TURNIER_RUNDEN}` : 'alle Runden gespielt'}</b>${kerben(t.meine, TURNIER_RUNDEN)}</span><em>${zahl(summe(t.meine))} Punkte<small>Platz ${platz(t, ich.id)}</small></em></a>`);
  }
  for (const k of a.kaempfe.filter((x) => x.laeuft && x.spiel === spiel)) l.push(html`<a class="kampfzeile gegen" href="#arena">${avatar(k.gegner)}<span><b>Gegen ${k.gegner.name}: ${k.ich.length < k.runden ? `Runde ${k.ich.length + 1} von ${k.runden}` : `warte auf ${k.gegner.name}`}</b>${kerben(k.ich, k.runden)}</span><em>${zahl(summe(k.ich))} Punkte<small>${k.er ? `${k.gegner.name}: ${zahl(summe(k.er))}` : `${k.gegner.name}: ${k.erN} von ${k.runden}`}</small></em></a>`);
  return l;
}
/** Kurzer Text zu einer Nachricht aus der Arena. */
export function nachricht(m, SPIELE) {
  const s = SPIELE[m.spiel]?.t, b = m.spiel ? 'spiel/' + m.spiel : 'teil/krone', w = m.w ? ` Wertung ${m.w > 0 ? '+' : '−'}${Math.abs(m.w)}.` : '';
  if (m.art === 'ende') return m.e === 1 ? [`${m.wer} besiegt`, html`<b class="plus">${plus(m.cent)}</b>${s}, ${zahl(m.s)} zu ${zahl(m.t)} Punkte.${w}`, b] : m.e === 0 ? [`Verloren gegen ${m.wer}`, html`<b class="minus">${plus(-m.cent)}</b>${s}, ${zahl(m.s)} zu ${zahl(m.t)} Punkte.${w}`, b] : [`Unentschieden gegen ${m.wer}`, html`<b>${zahl(m.s)} zu ${zahl(m.t)}</b>Beide bekommen ihr Geld zurück. Langweiler.`, b];
  if (m.art === 'los') return [`${m.wer} nimmt an`, html`<b>${s}, ${m.runden} Runden um ${geld(m.cent)}</b>Ab jetzt zählt jede Runde.`, b, m.spiel];
  if (m.art === 'mehr') return [`Verlängerung gegen ${m.wer}`, html`<b>${zahl(m.s)} zu ${zahl(m.s)} in ${s}</b>Jeder spielt noch eine Runde. Nerven behalten.`, b, m.spiel];
  if (m.art === 'nein') return [`${m.wer} kneift`, html`<b>${s} abgelehnt</b>Dein Einsatz ist zurück.`, b];
  if (m.art === 'keiner') return ['Niemand hat sich getraut', html`<b>${geld(m.cent)} zurück</b>${s} ist verfallen.`, b];
  if (m.art === 'spitze') return [`${m.wer} hat dich überholt`, html`<b>Platz 1 der Woche ist weg</b>Lässt du dir das gefallen?`, 'teil/krone', 'rangliste'];
  return [`Turnier vorbei: Platz ${m.platz} von ${m.von}`, html`<b class="${m.cent ? 'plus' : ''}">${m.cent ? plus(m.cent) : s}</b>${m.platz === 1 ? 'Der Pokal gehört dir.' : m.cent ? 'Aufs Treppchen geschafft.' : 'Dabei sein ist alles. Sagen die Verlierer.'}`, b];
}

export function arenaSeite(haupt, ctx, { SPIELE, tafel }) {
  let spiel = MESSBAR.includes(ctx.kampfspiel) ? ctx.kampfspiel : ctx.ich.arena.turnier.spiel, runden = 5, wer = [], warten = false, da = true;
  const an = ctx.gegen || ''; ctx.gegen = ctx.kampfspiel = '';
  const el = bau(html`<div class="wettkampf"><header class="rangkopf"></header>
    <section class="turnier"></section>
    <div class="kampfplatz"><section class="fordern"><h2>Jemanden herausfordern</h2><p>Ihr spielt beide gleich viele Runden, jeder wann er will. Wer mehr Punkte holt, bekommt beide Einsätze. Bei Gleichstand geht es weiter.</p>
      <label>Gegner<select class="wen"><option value="">Wer sich traut</option></select></label>
      <label>Spiel<select class="was">${MESSBAR.map((k) => html`<option value="${k}">${SPIELE[k].t}</option>`)}</select></label>
      <div><h3>Runden</h3><div class="wahl" role="radiogroup" aria-label="Runden">${RUNDEN.map((n) => html`<button role="radio" data-n="${n}">${n}</button>`)}</div></div><div class="um"></div><button class="haupt" data-los>Herausfordern</button></section>
      <section class="kaempfe"><h2>Deine Kämpfe</h2><ul></ul></section></div>
    <section class="ligaliste"><h2>Liga</h2><p>Jeder startet mit 1.000. Siege gegen Stärkere bringen mehr, Niederlagen kosten.</p><ol class="liste"></ol></section>
    <section class="gestern"></section></div>`);
  haupt.append(el);
  const e = einsatzFeld(ctx), los = $('[data-los]', el); $('label', e.el).textContent = 'Um wie viel?'; $('.um', el).append(e.el); $('.was', el).value = spiel;
  ctx.spieler().then((l) => { if (!el.isConnected) return; wer = l; $('.wen', el).innerHTML = html`<option value="">Wer sich traut</option>${l.map((p) => html`<option value="${p.id}">${p.name}${p.da ? ' (online)' : ''}</option>`)}`; $('.wen', el).value = an; if ($('.wen', el).selectedIndex < 0) $('.wen', el).value = ''; liga(); });
  function kopf() {
    const a = ctx.ich.arena, s = rangStand(a.w), b = Object.values(a.bilanz).reduce((x, y) => ({ s: x.s + y.s, n: x.n + y.n }), { s: 0, n: 0 });
    $('.rangkopf', el).innerHTML = html`${wappen(a.w, 'gross')}<div><h1>Arena</h1><p class="rangname"><b>${s.name}</b><span>${zahl(a.w)} Wertung</span></p><i class="balken"><s style="width:${s.p.toFixed(1)}%"></s></i><small>${s.dann ? `Noch ${s.fehlt} bis ${s.dann}.` : 'Höher geht es nicht.'}</small></div><dl><div><dt>Siege</dt><dd>${b.s}</dd></div><div><dt>Niederlagen</dt><dd>${b.n}</dd></div><div><dt>Turniersiege</dt><dd>${a.pokale}</dd></div></dl>`;
  }
  function turnier() {
    const t = ctx.ich.arena.turnier, m = t.meine, s = SPIELE[t.spiel], voll = m?.length >= TURNIER_RUNDEN;
    $('.turnier', el).style.setProperty('--a', s.a);
    $('.turnier', el).innerHTML = html`<div class="tbild">${bild('spiel/' + t.spiel)}</div><div class="ttext"><h2>Turnier des Tages: ${s.t}</h2><p>${TURNIER_RUNDEN} Runden. Bekommst du deinen Einsatz einmal zurück, sind das 100 Punkte, das Doppelte sind 200. Wie viel du setzt, ist egal.</p>
      <ol class="preise">${PREISE.map((c, i) => html`<li class="p${i + 1}"><b>${i + 1}.</b>${geld(c)}</li>`)}</ol>
      ${m ? html`<p class="meinstand">${kerben(m, TURNIER_RUNDEN)}<b>${zahl(summe(m))} Punkte, Platz ${platz(t, ctx.ich.id)}</b></p>` : ''}
      ${voll ? html`<p class="info">Du bist durch. Abgerechnet wird um Mitternacht, in ${restzeit(ctx.ich.rad.naechste)}</p>` : m ? html`<a class="knopf haupt" href="#${t.spiel}">Runde ${m.length + 1} spielen</a>` : html`<button class="haupt" data-rein>Mitmachen</button>`}</div>
      <ol class="tliste">${t.liste.map((x, i) => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''}"><span class="platz p${i + 1}">${i + 1}</span>${avatar(x)}<span class="name"><b>${x.name}</b><small>${x.haus ? 'Vom Haus' : x.n < TURNIER_RUNDEN ? `${x.n} von ${TURNIER_RUNDEN} Runden` : 'Fertig'}</small></span><em>${zahl(x.s)}</em></li>`)}</ol>`;
  }
  function kaempfe() {
    const l = ctx.ich.arena.kaempfe, bal = ctx.ich.bal;
    $('.kaempfe ul', el).innerHTML = l.length ? l.map((k) => {
      const s = SPIELE[k.spiel], kopf = html`${bild('spiel/' + k.spiel)}<span class="was"><b>${s.t}</b><small>${k.runden} Runden um ${geld(k.bet)}</small></span>`;
      if (k.laeuft) { const durch = k.ich.length >= k.runden; return html`<li class="laeuft" style="--a:${s.a}">${kopf}<div class="gegenueber"><div>${avatar(ctx.ich)}<b>${zahl(summe(k.ich))}</b>${kerben(k.ich, k.runden)}</div><i>gegen</i><div>${avatar(k.gegner)}<b>${k.er ? zahl(summe(k.er)) : '?'}</b>${k.er ? kerben(k.er, k.runden) : html`<small>${k.gegner.name}: ${k.erN} von ${k.runden}</small>`}</div></div>${durch ? html`<p class="info">Warte auf ${k.gegner.name}, höchstens noch ${restzeit(k.bis)}</p>` : html`<a class="knopf haupt" href="#${k.spiel}">Runde ${k.ich.length + 1} spielen</a>`}</li>`; }
      if (k.mein) return html`<li style="--a:${s.a}">${kopf}<p class="info">${k.gegner ? `Wartet auf ${k.gegner.name}` : 'Wartet auf einen Mutigen'}</p><button class="leise" data-weg="${k.id}">Zurückziehen</button></li>`;
      return html`<li class="${k.fuerMich ? 'mich' : ''}" style="--a:${s.a}">${kopf}<p class="info"><b>${k.gegner.name}</b> ${k.fuerMich ? 'fordert dich heraus' : 'sucht einen Gegner'}</p><div class="antwort">${k.fuerMich ? html`<button class="leise" data-weg="${k.id}">Kneifen</button>` : ''}<button class="haupt" data-an="${k.id}" ${roh(bal < k.bet || warten ? 'disabled' : '')}>${bal < k.bet ? 'Zu teuer für dich' : 'Annehmen'}</button></div></li>`;
    }).join('') : html`<li class="leer">Noch kein Kampf. Such dir jemanden aus, der es verdient hat.</li>`;
  }
  function liga() {
    const d = tafel(); if (!d?.liga) return;
    $('.ligaliste ol', el).innerHTML = d.liga.map((p, i) => { const b = ctx.ich.arena.bilanz[p.id]; return html`<li class="${p.id === ctx.ich.id ? 'ich' : ''}"><span class="platz p${i + 1}">${i + 1}</span>${wappen(p.w, 'klein')}${avatar(p)}<span class="name"><span>${p.name}${d.da?.includes(p.id) ? html`<i class="anwesend" title="Online"></i>` : ''}</span><small>${RAENGE[rangVon(p.w)][0]}${p.pokale ? `, ${p.pokale} ${p.pokale === 1 ? 'Turniersieg' : 'Turniersiege'}` : ''}${b ? `, gegen dich ${b.n} zu ${b.s}` : ''}</small></span><b>${zahl(p.w)}</b>${p.id !== ctx.ich.id ? html`<button class="leise fordre" data-gegen="${p.id}">Fordern</button>` : ''}</li>`; }).join('');
    const t = d.turniere?.[0]; $('.gestern', el).innerHTML = t ? html`<h2>Letztes Turnier: ${SPIELE[t.spiel]?.t}</h2><ol class="tliste">${t.liste.slice(0, 5).map((x, i) => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''}"><span class="platz p${i + 1}">${i + 1}</span><span class="name"><b>${x.name}</b></span><em>${zahl(x.s)}</em></li>`)}</ol>` : '';
  }
  const zeige = () => { kopf(); turnier(); kaempfe(); los.disabled = warten; e.sperre(warten); $$('[data-n]', el).forEach((b) => b.setAttribute('aria-checked', +b.dataset.n === runden)); };
  async function zug(was, daten, c) { if (warten) return null; warten = true; zeige(); const r = await ctx.zug(was, daten, c); warten = false; if (!da) return r; ctx.zeigeGeld(); zeige(); if (r) ton.chip(); return r; }
  $('.was', el).onchange = (x) => { spiel = x.target.value; };
  el.onclick = async (x) => {
    const b = x.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.n) { runden = +d.n; ton.chip(); zeige(); }
    else if ('rein' in d) { if (await zug('turnier.rein', {})) { ton.gewinn(); location.hash = ctx.ich.arena.turnier.spiel; } }
    else if (d.gegen) { $('.wen', el).value = d.gegen; $('.fordern', el).scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    else if (d.weg) zug('kampf.weg', { id: +d.weg });
    else if (d.an) { const k = ctx.ich.arena.kaempfe.find((q) => q.id === +d.an), r = await zug('kampf.an', { id: k.id }, k.bet); if (r) { ton.gewinn(); await warte(300); if (da) location.hash = r.spiel; } }
    else if ('los' in d) { const c = e.cent, id = $('.wen', el).value; if (await zug('kampf.neu', { spiel, runden, einsatz: c, an: id || null }, c)) { ctx.meldung(id ? `${wer.find((p) => p.id === id)?.name} bekommt Bescheid. Jetzt gibt es kein Zurück.` : 'Die Herausforderung steht. Mal sehen, wer sich traut.'); $('.kaempfe', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
  };
  zeige(); liga();
  return { neu: () => { if (!warten) zeige(); }, liga, ende() { da = false; } };
}
