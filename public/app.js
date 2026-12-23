import { $, $$, bau, html, roh, geld, plus, zahl, datum, dauer, drehe, frage, radSvg, ton, merke } from './ui.js';
import { api as netz } from './api.js';
import { WHEEL, SPINS_PER_DAY } from './odds.js';
import { bild } from './kunst.js';
import { wahl, flurfunk } from './sprueche.js';
import roulette from './spiele/roulette.js';
import blackjack from './spiele/blackjack.js';
import slot from './spiele/slot.js';
import poker from './spiele/poker.js';
import baccarat from './spiele/baccarat.js';
import plinko from './spiele/plinko.js';
import crash from './spiele/crash.js';
import mines from './spiele/mines.js';
import bus from './spiele/bus.js';
import lose from './spiele/los.js';
import kisten from './spiele/kisten.js';
import slot5 from './spiele/slot5.js';
import rennen from './spiele/rennen.js';
import wuerfel from './spiele/wuerfel.js';
import muenze from './spiele/muenze.js';

const api = globalThis.ZERO_API || netz;
const SPIELE = {
  roulette: { t: 'Roulette', k: 'Echter Kessel mit 37 Fächern', f: 'gruen', bau: roulette },
  blackjack: { t: 'Blackjack', k: 'Der Croupier steht auf 17', f: 'petrol', bau: blackjack },
  slot: { t: 'Einarmiger Bandit', k: 'Drei Siebenen zahlen 500×', f: 'rot', bau: slot },
  crash: { t: 'Crash', k: 'Aussteigen, bevor es knallt', f: 'orange', bau: crash },
  poker: { t: 'Video Poker', k: 'Royal Flush zahlt 976×', f: 'blau', bau: poker },
  mines: { t: 'Mines', k: '25 Felder, du wählst die Minen', f: 'ocker', bau: mines },
  plinko: { t: 'Plinko', k: 'Bis zu 170× am Rand', f: 'pflaume', bau: plinko },
  baccarat: { t: 'Baccarat', k: 'Spieler, Bank oder unentschieden', f: 'blau', bau: baccarat },
  kiste: { t: 'Kisten öffnen', k: 'Vom Kaugummi bis zum Karambit', f: 'nacht', bau: kisten },
  los: { t: 'Rubbellose', k: 'Lose für 5 € bis 5.000 €', f: 'tuerkis', bau: lose },
  bus: { t: 'Ride the Bus', k: 'Vier Karten, vier Fragen', f: 'backstein', bau: bus },
  slot5: { t: 'Zero Deluxe', k: 'Fünf Walzen, zehn Linien', f: 'pink', bau: slot5 },
  rennen: { t: 'Pferderennen', k: 'Setz auf Rüdiger. Oder lieber nicht.', f: 'wiese', bau: rennen },
  wuerfel: { t: 'Würfel', k: 'Du bestimmst das Risiko', f: 'stahl', bau: wuerfel },
  muenze: { t: 'Münzwurf', k: 'Doppelt oder nichts', f: 'ocker', bau: muenze },
};
const haupt = $('#haupt'), kopf = $('#kopf'), rufer = $('#croupier');
let ich = null, feed = [], halt = false, spiel = null, liveAus = null, seite = '', tafelDaten = null, uhr;

/* ---------- Geldanzeige ---------- */
let gezeigt = 0;
function zeigeGeld(c = ich.bal) {
  halt = false;
  const el = $('#geld');
  if (!el) return;
  const von = gezeigt; gezeigt = c;
  el.classList.toggle('leer', c < 100);
  if (von === c || dauer(1000) < 1000) { el.textContent = geld(c); return; }
  const t0 = performance.now(), lauf = `${t0}`;
  el.dataset.lauf = lauf;
  const schritt = (t) => {
    if (el.dataset.lauf !== lauf) return;
    const x = Math.min(1, (t - t0) / 600), e = 1 - (1 - x) ** 3;
    el.textContent = x < 1 ? zahl((von + (c - von) * e) / 100) + ' €' : geld(c);
    if (x < 1) requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}
function neuerStand(neu, vonAussen) {
  ich = ctx.ich = neu;
  if (!halt) { zeigeGeld(); if (vonAussen) spiel?.neu?.(); }
  if (seite === '' && vonAussen && !$('.radbuehne.dreht')) radInfo();
}

/* ---------- Croupier ---------- */
let rufzeit;
function croupier(text, titel, art = '') {
  rufer.innerHTML = html`<div class="blase ${art}">${titel ? html`<strong>${titel}</strong>` : ''}<p>${text}</p></div>`;
  clearTimeout(rufzeit);
  rufzeit = setTimeout(() => { rufer.innerHTML = ''; }, 4500);
}
rufer.onclick = () => { rufer.innerHTML = ''; };

/* ---------- Was ein Spieltisch benutzen darf ---------- */
const ctx = {
  ich: null,
  meldung: (t) => croupier(t, '', 'hinweis'),
  zeigeGeld: () => zeigeGeld(),
  /** Schickt einen Zug an den Server. Bis fertig() bleibt der neue Kontostand verdeckt. */
  async zug(aktion, daten, abzug = 0) {
    if (Number.isNaN(abzug)) { ctx.meldung('Gib einen Einsatz in Euro ein, zum Beispiel 50.'); return null; }
    const vorher = ich.bal;
    halt = true;
    if (abzug && abzug <= vorher) { $('#geld').dataset.lauf = ''; $('#geld').textContent = geld(gezeigt = vorher - abzug); }
    try {
      const a = await api.ruf('spiel', { aktion, daten });
      ich = ctx.ich = a.ich;
      return a.result;
    } catch (e) {
      if (e.status === 401) { abgemeldet(); return null; }
      zeigeGeld(); ctx.meldung(e.message);
      if (e.status === 0 || e.status === 500) holeStand();
      return null;
    }
  },
  async crashEnde(signal) {
    try { const a = await api.ruf('crash', {}, signal); if (!a.ich.crash) ich = ctx.ich = a.ich; return a; } catch { return null; }
  },
  fertig(r, titel) {
    zeigeGeld();
    const n = r.netto, w = { g: geld(Math.abs(n)), s: r.serie };
    const vorher = ich.bal - n;
    let art, ton_ = 'verlust';
    if (n < 0) {
      if (ich.bal + ich.imSpiel < 100) art = 'pleite';
      else if (r.serie >= 4 && Math.random() < 0.5) art = 'serie';
      else art = -n >= Math.max(200_000, vorher * 0.25) ? 'gross' : 'verlust';
    } else if (n === 0) { art = 'patt'; ton_ = 'chip'; } else { art = n >= Math.max(200_000, vorher * 0.25) || r.zurueck >= r.gesetzt * 20 ? 'jackpot' : 'gewinn'; ton_ = art === 'jackpot' ? 'gross' : 'gewinn'; }
    ton[ton_]();
    croupier(wahl(art, w), html`${titel} <em>${plus(n)}</em>`, n < 0 ? 'minus' : n > 0 ? 'plus' : '');
    if (art === 'jackpot') regen();
  },
};

/** Münzregen bei großen Gewinnen. */
function regen() {
  if (dauer(1000) < 1000) return;
  const el = bau(html`<div class="regen" aria-hidden="true">${Array.from({ length: 36 }, () => html`<i style="left:${(Math.random() * 100).toFixed(1)}%;animation-delay:${(Math.random() * 0.9).toFixed(2)}s;--x:${(Math.random() * 120 - 60).toFixed(0)}px"></i>`)}</div>`);
  document.body.append(el);
  setTimeout(() => el.remove(), 3600);
}

async function holeStand() {
  try {
    const a = await api.ruf('ich');
    if (!a.ich) return abgemeldet();
    neuerStand(a.ich, true);
  } catch { /* nächster Versuch bei der nächsten Aktion */ }
}

/* ---------- Seiten ---------- */
const NAV = [['', 'Spieltische'], ['rangliste', 'Rangliste'], ['quoten', 'Quoten'], ['profil', 'Profil']];
const ICON = {
  '': '<path d="M12 3l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z"/>',
  rangliste: '<path d="M4 20v-7h4v7M10 20V5h4v15M16 20v-10h4v10"/>',
  quoten: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
};
function kopfzeile() {
  kopf.hidden = false;
  kopf.innerHTML = html`<a class="logo" href="#" aria-label="Casino Zero, zu den Spieltischen">Casino <b>Zero</b></a>
    <nav>${NAV.map(([k, t]) => html`<a href="#${k}" data-nav="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${roh(ICON[k])}</svg>${t}</a>`)}</nav>
    <div class="konto"><button id="ton" aria-pressed="${ton.an}" aria-label="Ton"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="welle" d="M16 9c2 2 2 4 0 6M18.5 6.5c4 4 4 7 0 11"/></svg></button><output id="geld" aria-label="Kontostand">${geld(ich.bal)}</output></div>`;
  gezeigt = ich.bal;
  $('#geld').classList.toggle('leer', ich.bal < 100);
  $('#ton').onclick = (e) => { ton.schalte(); e.currentTarget.setAttribute('aria-pressed', ton.an); ton.chip(); };
}
function zeigeSeite() {
  if (!ich) return;
  spiel?.ende?.(); spiel = null; clearInterval(uhr);
  if (halt) zeigeGeld();
  seite = location.hash.slice(1);
  haupt.innerHTML = ''; haupt.onclick = null; rufer.innerHTML = '';
  $$('[data-nav]').forEach((a) => (a.dataset.nav === (SPIELE[seite] ? '' : seite) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  scrollTo(0, 0);
  const s = SPIELE[seite];
  document.title = s ? `${s.t} · Casino Zero` : 'Casino Zero';
  if (s) {
    haupt.append(bau(html`<header class="tischkopf"><h1>${s.t}</h1><a href="#">Zurück zum Saal</a></header>`));
    const el = document.createElement('div');
    haupt.append(el);
    spiel = s.bau(el, ctx) || {};
  } else ({ rangliste, quoten, profil }[seite] || saal)();
}

const radFelder = WHEEL.map((v, i) => ({
  text: v ? zahl(v) : 'Niete', quer: true, tinte: v === 10000 ? '#4a1024' : '#f8eed9',
  farbe: v === 10000 ? '#ffd34d' : v === 0 ? '#17131c' : ['#c8202f', '#0e5f55', '#e0702a', '#54306b'][i % 4],
}));
function saal() {
  const pleite = ich.bal + ich.imSpiel < 100;
  haupt.append(bau(html`<div class="saal">
    <section class="radbuehne">
      <div class="radtext"><h1>${pleite ? 'Pleite? Das Rad hilft.' : 'Dreh dir dein Tagesgeld'}</h1><p class="radinfo"></p><button class="haupt" id="drehen">Rad drehen</button></div>
      <div class="radplatz"><svg viewBox="-215 -215 430 430" role="img" aria-label="Glücksrad mit 16 gleich großen Feldern">
        <circle r="212" fill="#e8b44a"/><circle r="201" fill="#7a4a10"/>
        <g class="gluecksrad">${radSvg(radFelder, { r: 194, schrift: 21, text: 0.7 })}</g>
        ${Array.from({ length: 32 }, (_, i) => html`<circle class="birne" cx="${(Math.sin((i * Math.PI) / 16) * 206).toFixed(1)}" cy="${(-Math.cos((i * Math.PI) / 16) * 206).toFixed(1)}" r="3.6"/>`)}
        <circle r="36" fill="#e8b44a"/><circle r="29" fill="#138a4e"/><text font-size="38" text-anchor="middle" dominant-baseline="central" class="null0" fill="#f8eed9">0</text>
        <path d="M-15-215h30L0-176z" fill="#fbf3e2" stroke="#4a1024" stroke-width="3"/></svg></div>
    </section>
    <section class="tische" aria-label="Spieltische">${Object.entries(SPIELE).map(([k, s]) => html`<a href="#${k}" class="tisch ${s.f} t-${k}">${bild[k]}<span><b>${s.t}</b>${s.k}</span></a>`)}</section>
    <div class="unten"><section class="kurzliste"><h2>Wer hat am meisten?</h2><ol></ol><a href="#rangliste">Ganze Rangliste</a></section>
    <section class="funk"><h2>Flurfunk</h2><ul></ul></section></div></div>`));
  $('#drehen').onclick = radDrehen;
  radInfo(); uhr = setInterval(radInfo, 1000);
  zeigeFunk(); holeTafel();
}
const restzeit = (ts) => { const s = Math.max(0, Math.round((ts - Date.now()) / 1000)); return `${Math.floor(s / 3600)} Std. ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} Min.`; };
function radInfo() {
  const p = $('.radinfo'), b = $('#drehen');
  if (!p || $('.radbuehne.dreht')) return;
  if (ich.rad.naechste <= Date.now()) { ich.rad.naechste = Date.now() + 15e3; holeStand(); }
  const n = ich.rad.rest;
  const t = n ? `Heute noch ${n} von ${SPINS_PER_DAY} Drehungen. Bis zu 10.000 € pro Dreh.` : `Für heute ist Schluss. Neue Drehungen um 0 Uhr, in ${restzeit(ich.rad.naechste)}`;
  if (p.textContent !== t) p.textContent = t;
  b.disabled = !n;
}
async function radDrehen() {
  const buehne = $('.radbuehne'), rad = $('.gluecksrad'), b = $('#drehen');
  buehne.classList.add('dreht'); b.disabled = true;
  const r = await ctx.zug('rad', {});
  if (r) {
    const w = 360 / WHEEL.length, tick = setInterval(() => ton.tick(), 130);
    setTimeout(() => clearInterval(tick), 3000);
    await drehe(rad, -r.feld * w + (Math.random() - 0.5) * w * 0.8, 6, 5000);
    clearInterval(tick);
    zeigeGeld();
    ton[r.plus >= 200_000 ? 'gross' : r.plus ? 'gewinn' : 'verlust']();
    croupier(wahl(!r.plus ? 'niete' : r.plus >= 200_000 ? 'radgross' : 'radklein'), html`Glücksrad <em>${plus(r.plus)}</em>`, r.plus ? 'plus' : 'minus');
    if (r.plus >= 500_000) regen();
  }
  buehne.classList.remove('dreht'); radInfo();
}
function zeigeFunk() {
  const ul = $('.funk ul');
  if (ul) ul.innerHTML = feed.length ? feed.slice(0, 6).map((m) => html`<li class="${m.art}">${flurfunk(m, geld)}<time>${new Date(m.t).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</time></li>`).join('') : '<li>Noch nichts passiert. Fang du an.</li>';
}
async function holeTafel() {
  try { tafelDaten = await api.ruf('tafel'); } catch (e) { if (e.status === 401) abgemeldet(); return; }
  feed = tafelDaten.feed; zeigeFunk();
  const ol = $('.kurzliste ol');
  if (ol) ol.innerHTML = zeilen(tafelDaten.jetzt.slice(0, 5));
  if (seite === 'rangliste' && $('.rangliste')) malTafel();
}
const zeilen = (l, plusZeichen, tun) => l.map((p, i) => html`<li class="${p.id === ich.id ? 'ich' : ''}"><span class="platz">${i + 1}</span><span class="name">${p.name}</span><b class="${plusZeichen && p.v < 0 ? 'minus' : ''}">${plusZeichen ? plus(p.v) : geld(p.v)}</b>${tun ? tun(p) : ''}</li>`).join('');

/* ---------- Rangliste ---------- */
let reiter = 'woche', gewaehlt = 0;
function rangliste() {
  haupt.append(bau(html`<div class="rangliste"><h1>Rangliste</h1>
    <div class="wahl" role="radiogroup" aria-label="Welche Liste?">${[['woche', 'Diese Woche'], ['jetzt', 'Vermögen'], ['tage', 'Tagesstände'], ['wochen', 'Wochensieger']].map(([k, t]) => html`<button role="radio" data-r="${k}">${t}</button>`)}</div><div class="tafel"><p>Wird geladen …</p></div></div>`));
  $('.wahl').onclick = (e) => { const b = e.target.closest('button'); if (b) { reiter = b.dataset.r; gewaehlt = 0; malTafel(); } };
  holeTafel();
}
function malTafel() {
  const d = tafelDaten, el = $('.tafel');
  if (!d || !el) return;
  $$('.wahl button').forEach((b) => b.setAttribute('aria-checked', b.dataset.r === reiter));
  const auswahl = (l, f) => html`<select id="auswahl" aria-label="Zeitraum">${l.map((x, i) => html`<option value="${i}" ${roh(i === gewaehlt ? 'selected' : '')}>${f(x)}</option>`)}</select>`;
  if (reiter === 'woche') {
    el.innerHTML = html`<p>Wer hat seit Montag am meisten dazugewonnen? Abgerechnet wird Sonntag um Mitternacht, in ${tageBis(d.wochenende)}.</p>${podest(d.woche)}<ol class="liste">${roh(zeilen(d.woche, true))}</ol>`;
  } else if (reiter === 'jetzt') {
    el.innerHTML = html`<p>Kontostand plus alles, was gerade auf den Tischen liegt.</p><ol class="liste">${roh(zeilen(d.jetzt))}</ol>`;
  } else if (reiter === 'tage') {
    el.innerHTML = d.tage.length ? html`<p>Der Zwischenstand jeden Tag um Mitternacht.</p>${auswahl(d.tage, (t) => datum(t.tag, { weekday: 'long', day: 'numeric', month: 'long' }))}<ol class="liste">${roh(zeilen(d.tage[gewaehlt].stand))}</ol>`
      : html`<p>Der erste Zwischenstand wird heute um Mitternacht festgehalten.</p>`;
  } else {
    el.innerHTML = d.wochen.length ? html`<p>Abgeschlossene Wochen, sortiert nach Gewinn.</p>${auswahl(d.wochen, (w) => `Woche ab ${datum(w.montag, { day: 'numeric', month: 'long', year: 'numeric' })}`)}${podest(d.wochen[gewaehlt].liste.map((p) => ({ ...p, v: p.plus })))}<ol class="liste">${roh(zeilen(d.wochen[gewaehlt].liste.map((p) => ({ ...p, v: p.plus })), true))}</ol>`
      : html`<p>Der erste Wochensieger steht in ${tageBis(d.wochenende)} fest.</p>`;
  }
  const s = $('#auswahl');
  if (s) s.onchange = () => { gewaehlt = +s.value; malTafel(); };
}
const tageBis = (ts) => { const h = Math.max(0, (ts - Date.now()) / 36e5); return h > 48 ? `${Math.floor(h / 24)} Tagen` : h >= 2 ? `${Math.floor(h)} Stunden` : 'weniger als 2 Stunden'; };
const podest = (l) => (l.length < 2 ? '' : html`<div class="podest">${[1, 0, 2].map((i) => (l[i] ? html`<div class="p${i + 1}"><span>${l[i].name}</span><b>${i + 1}</b></div>` : html`<div></div>`))}</div>`);

/* ---------- Quoten ---------- */
function quoten() {
  const Q = [
    ['Roulette', '37 Fächer wie in jedem europäischen Casino. Ein echtes Casino zahlt auf eine Zahl das 36-Fache, hier ist es das 37-Fache. Rot, Schwarz und Co. zahlen 37/18, also 2,06×.', '0 %'],
    ['Einarmiger Bandit', 'Drei Walzen mit je 20 Stopps, 8.000 Stellungen. Alle Gewinne zusammen ergeben genau 8.000 Einsätze. Etwa jeder fünfte Zug gewinnt.', '0 %'],
    ['Zero Deluxe', 'Fünf Walzen mit je 20 Stopps, 3,2 Millionen Stellungen. Jede der zehn Linien zahlt über alle Stellungen genau ihren Einsatz zurück.', '0 %'],
    ['Rubbellose', 'Von einer Million Losen jeder Sorte steht fest, wie viele was gewinnen. Zusammen zahlen sie genau ihren Preis aus. Echte Lose geben oft nur etwa die Hälfte zurück.', '0 %'],
    ['Kisten', 'Fundraten wie bei CS:GO: 79,92 % blau, 15,98 % lila, 3,2 % pink, 0,64 % rot, 0,26 % gold. Der Inhalt ist im Schnitt genau so viel wert wie die Kiste kostet und wird sofort ausgezahlt.', '0 %'],
    ['Ride the Bus', 'Ein Deck, gezogene Karten kommen nicht zurück. Jeder Tipp zahlt nach den Karten, die wirklich noch im Stapel sind.', '0 %'],
    ['Pferderennen', 'Die Siegchancen stehen an jedem Pferd, die Quote ist 100 geteilt durch die Chance.', '0 %'],
    ['Würfel und Münzwurf', 'Würfel zahlen 100 geteilt durch deine Chance. Die Münze ist fair und verdoppelt.', '0 %'],
    ['Baccarat', 'Acht Decks, echte Ziehregeln. Spieler gewinnt 44,6 %, Bank 45,9 %, unentschieden 9,5 %. Die Quoten sind genau daran angepasst.', '0 %'],
    ['Plinko', '12 Reihen, an jedem Stift 50 zu 50. Die Mitte trifft der Ball in 22,6 % der Fälle, einen Rand in einem von 2.048.', '0 %'],
    ['Crash', 'Die Chance, dass die Rakete x erreicht, ist genau 1/x. 2× klappt also jedes zweite Mal.', '0 %'],
    ['Mines', 'Jedes Feld zahlt genau das, was es an Risiko kostet, egal wie viele Minen du wählst.', '0 %'],
    ['Video Poker', 'Ein Deck mit 52 Karten. Wer jede Hand perfekt spielt, liegt bei null. Jeder Fehler kostet dich Geld.', '0 % bei perfektem Spiel'],
    ['Blackjack', 'Sechs Decks, der Croupier steht auf 17, Blackjack zahlt 3 zu 2, Teilen bis zu vier Hände. Mit guter Strategie verlierst du auf Dauer rund einen halben Cent pro Euro, ohne deutlich mehr.', 'rund 0,5 % bei guter Strategie'],
  ];
  haupt.append(bau(html`<div class="quoten"><h1>Das Haus verdient hier nichts</h1>
    <p class="gross">In echten Casinos bleibt von jedem Euro ein Teil beim Haus. Hier sind die Wahrscheinlichkeiten echt, aber die Quoten so berechnet, dass im Schnitt jeder Euro zurückkommt. Wer verliert, hatte Pech. Oder spielt schlecht Blackjack.</p>
    <dl>${Q.map(([t, x, h]) => html`<div><dt>${t}</dt><dd>${x}</dd><dd class="vorteil">Hausvorteil ${h}</dd></div>`)}</dl>
    <p>Der Server würfelt mit einem kryptografischen Zufallsgenerator. Bruchteile eines Cents werden fair ausgelost, statt sie abzuschneiden.</p>
    <p>Alles hier ist Spielgeld. Wenn dich echtes Glücksspiel belastet: Das Bundesinstitut für Öffentliche Gesundheit berät kostenlos und anonym unter <a href="tel:08001372700">0800 1 37 27 00</a>.</p></div>`));
}

/* ---------- Profil ---------- */
function profil() {
  const s = Object.entries(ich.stats);
  const ges = s.reduce((a, [, x]) => ({ n: a.n + x.n, d: a.d + x.aus - x.ein }), { n: 0, d: 0 });
  haupt.append(bau(html`<div class="profil"><h1>${ich.name}</h1>
    <p class="gross">Dabei seit ${datum(ich.seit, { day: 'numeric', month: 'long', year: 'numeric' })}. ${zahl(ges.n)} ${ges.n === 1 ? 'Runde' : 'Runden'} gespielt, an den Tischen ${plus(ges.d)}, vom Glücksrad ${plus(ich.rad.summe)}. Bester Gewinn in einer Runde: ${geld(ich.best)}.</p>
    ${s.length ? html`<table><thead><tr><th>Spiel</th><th>Runden</th><th>Gesetzt</th><th>Ergebnis</th></tr></thead><tbody>${s.map(([k, x]) => html`<tr><td>${SPIELE[k]?.t || k}</td><td>${zahl(x.n)}</td><td>${zahl(x.ein / 100)} €</td><td class="${x.aus < x.ein ? 'minus' : ''}">${plus(x.aus - x.ein)}</td></tr>`)}</tbody></table>` : html`<p>Noch keine Runde gespielt.</p>`}
    ${api.probe ? '' : html`<section><h2>Als App installieren</h2><p><b>Windows:</b> In Chrome oder Edge oben rechts im Menü auf „Installieren“ klicken. <b>iPhone:</b> In Safari auf Teilen, dann „Zum Home-Bildschirm“. <b>Android:</b> In Chrome im Menü „App installieren“.</p></section>
    <form id="pw"><h2>Passwort ändern</h2><label>Altes Passwort<input type="password" name="alt" autocomplete="current-password" required></label><label>Neues Passwort<input type="password" name="neu" autocomplete="new-password" minlength="6" required></label><button class="leise">Passwort ändern</button></form>
    <button class="leise" id="raus">Abmelden</button>`}
    ${ich.chef && !api.probe ? html`<section class="chef"><h2>Spieler verwalten</h2><p>Du hast das erste Konto angelegt, deshalb kannst nur du das hier sehen.</p><ol class="liste"></ol></section>` : ''}</div>`));
  if (api.probe) return;
  $('#raus').onclick = async () => { try { await api.ruf('logout', {}); } finally { abgemeldet(); } };
  $('#pw').onsubmit = async (e) => {
    e.preventDefault();
    try { await api.ruf('passwort', Object.fromEntries(new FormData(e.target))); e.target.reset(); live(); croupier('Passwort geändert. Deine anderen Geräte sind abgemeldet.', '', 'hinweis'); } catch (x) { croupier(x.message, '', 'hinweis'); }
  };
  if (ich.chef) chefListe();
}
async function chefListe() {
  await holeTafel();
  const ol = $('.chef ol');
  if (!ol || !tafelDaten) return;
  ol.innerHTML = zeilen(tafelDaten.jetzt.filter((p) => p.id !== ich.id), false, (p) => html`<button class="leise" data-id="${p.id}" data-tun="passwort">Neues Passwort</button><button class="leise" data-id="${p.id}" data-tun="loeschen">Löschen</button>`) || '<li>Noch keine anderen Spieler.</li>';
  ol.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { id, tun } = b.dataset, name = tafelDaten.jetzt.find((p) => p.id === id).name;
    const ok = await (tun === 'loeschen' ? frage(`${name} löschen?`, 'Konto und Geld sind dann endgültig weg.', 'Löschen') : frage(`Neues Passwort für ${name}?`, 'Das alte Passwort gilt dann nicht mehr.', 'Neues Passwort'));
    if (!ok) return;
    try {
      const a = await api.ruf('chef', { id, tun });
      if (a.neu) await frage(`Passwort für ${name}`, `Das neue Passwort lautet: ${a.neu}. Gib es ${name} weiter, danach lässt es sich im Profil ändern.`, 'Notiert');
      chefListe();
    } catch (x) { croupier(x.message, '', 'hinweis'); }
  };
}

/* ---------- Anmeldung ---------- */
function abgemeldet() { liveAus?.(); liveAus = null; spiel?.ende?.(); spiel = null; clearInterval(uhr); ich = null; tuer(); }
async function tuer(mitCode) {
  kopf.hidden = true; rufer.innerHTML = '';
  if (mitCode === undefined) { try { mitCode = (await api.ruf('ich')).code; } catch { mitCode = false; } }
  let neu = !merke('name');
  const el = bau(html`<div class="tuer"><div class="schild"><p class="logo">Casino <b>Zero</b></p><p>Das einzige Casino, in dem das Haus nichts verdient. Du leider auch nicht.</p></div>
    <form><h1></h1><label>Name<input name="name" autocomplete="username" autocapitalize="off" spellcheck="false" minlength="3" maxlength="16" required value="${merke('name') || ''}"></label>
    <label>Passwort<input name="pw" type="password" minlength="6" required></label>
    ${mitCode ? html`<label class="code">Einladungscode<input name="code" autocomplete="off"></label>` : ''}
    <p class="fehler" role="alert"></p><button class="haupt"></button><button type="button" class="link"></button></form></div>`);
  const mal = () => {
    $('h1', el).textContent = neu ? 'Konto anlegen' : 'Willkommen zurück';
    $('.haupt', el).textContent = neu ? 'Konto anlegen und 10.000 € abholen' : 'Anmelden';
    $('.link', el).textContent = neu ? 'Ich habe schon ein Konto' : 'Neues Konto anlegen';
    $('[name=pw]', el).autocomplete = neu ? 'new-password' : 'current-password';
    if ($('.code', el)) $('.code', el).hidden = !neu;
    $('.fehler', el).textContent = '';
  };
  $('.link', el).onclick = () => { neu = !neu; mal(); };
  $('form', el).onsubmit = async (e) => {
    e.preventDefault();
    const b = $('.haupt', el);
    b.disabled = true; $('.fehler', el).textContent = '';
    try {
      const d = Object.fromEntries(new FormData(e.target));
      const a = await api.ruf(neu ? 'neu' : 'login', d);
      merke('name', a.ich.name);
      rein(a.ich);
      if (neu) croupier('Hier sind 10.000 €. Mal sehen, wie lange die halten.', `Willkommen, ${a.ich.name}`, 'plus');
    } catch (x) { $('.fehler', el).textContent = x.message; b.disabled = false; }
  };
  haupt.replaceChildren(el); mal();
}
function live() {
  liveAus?.();
  liveAus = api.live((m) => {
    if (m.raus) return abgemeldet();
    if (m.ich) neuerStand(m.ich, true);
    if (m.feed) { feed = m.feed; zeigeFunk(); if (seite === '' || seite === 'rangliste') holeTafel(); }
  }, holeStand);
}
function rein(a) { ich = ctx.ich = a; halt = false; kopfzeile(); live(); zeigeSeite(); }

addEventListener('hashchange', zeigeSeite);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ich && !halt) holeStand(); });
try {
  const a = await api.ruf('ich');
  if (a.ich) rein(a.ich); else tuer(a.code);
} catch (e) {
  haupt.replaceChildren(bau(html`<div class="tuer"><div class="schild"><p class="logo">Casino <b>Zero</b></p><p>${e.message}</p><button class="haupt">Nochmal versuchen</button></div></div>`));
  $('button', haupt).onclick = () => location.reload();
}
