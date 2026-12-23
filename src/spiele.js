// Spielregeln. Jede Funktion ändert das Spielerdokument p und gibt das Ergebnis zurück.
import { GESCHENKE, aufgaben, festtag, standVon } from '../public/aufgaben.js';
import { FISCHE } from '../public/fische.js';
import { darfBild } from '../public/profilbild.js';
import * as O from '../public/odds.js';
import { randInt, randGross, randUnit, anteil, malFaktor } from './rng.js';

export class Fehler extends Error {}
const muss = (ok, text) => { if (!ok) throw new Fehler(text); };

/** max gilt nur für Nachsetzer: Beim Mitgehen darf mehr dazukommen als der Grundeinsatz. */
export function einsatz(p, cent, max = O.MAX_BET) {
  muss(Number.isSafeInteger(cent) && cent >= O.MIN_BET, 'Mindesteinsatz ist 1 €.');
  muss(cent <= max, `Mehr als ${(max / 100).toLocaleString('de-DE')} € nimmt der Tisch nicht an.`);
  muss(cent <= p.bal, 'So viel Geld hast du nicht.');
  p.bal -= cent;
}
/** Schließt eine Runde ab: Auszahlung buchen, Statistik führen. */
export function ende(p, spiel, gesetzt, zurueck) {
  zurueck = Math.min(zurueck, O.MAX_GEWINN);
  p.bal = Math.min(p.bal + zurueck, O.MAX_BAL);
  const s = (p.stats[spiel] ||= { n: 0, ein: 0, aus: 0 });
  s.n++; s.ein += gesetzt; s.aus += zurueck;
  p.best = Math.max(p.best || 0, zurueck - gesetzt);
  p.serie = zurueck >= gesetzt ? (zurueck === gesetzt ? p.serie || 0 : 0) : (p.serie || 0) + 1;
  return { fertig: true, spiel, gesetzt, zurueck, netto: zurueck - gesetzt, serie: p.serie };
}

/* ---------- Craps ---------- */
/** Ein Wurf. Neue Chips kommen dazu, liegende Wetten bleiben, bis sie entschieden sind. */
function craps(p, d) {
  const punkt = p.craps?.punkt || null, w = { ...p.craps?.w }, neu = Object.entries(d.wetten || {});
  let summe = 0;
  for (const [k, c] of neu) {
    muss(Object.hasOwn(O.CRAPS, k) && Number.isSafeInteger(c) && c >= O.MIN_BET, 'Ungültiger Einsatz.');
    muss(!punkt || (k !== 'pass' && k !== 'gegen'), 'Auf den Würfler kannst du erst wieder setzen, wenn die Runde vorbei ist.');
    w[k] = (w[k] || 0) + c; summe += c;
    muss(w[k] <= O.MAX_BET, 'Mehr als 100.000.000 € nimmt das Feld nicht an.');
  }
  muss(Object.keys(w).length, 'Setz erst etwas auf den Tisch.');
  if (summe) einsatz(p, summe);
  const a = randInt(6) + 1, b = randInt(6) + 1, s = a + b, sieg = [], tot = [];
  let gesetzt = 0, zurueck = 0;
  for (const [k, c] of Object.entries(w)) {
    const x = O.CRAPS[k].wie(punkt, a, b);
    if (x == null) continue;
    (x ? sieg : tot).push(k); gesetzt += c; if (x) zurueck += anteil(c, ...O.CRAPS[k].zahlt);
    delete w[k];
  }
  const jetzt = punkt ? (s === punkt || s === 7 ? null : punkt) : O.CRAPSPUNKT.includes(s) ? s : null;
  p.craps = { punkt: jetzt, w, letzte: [[a, b], ...(p.craps?.letzte || [])].slice(0, 12) };
  return { w: [a, b], vor: punkt, punkt: jetzt, sieg, tot, ...(gesetzt ? ende(p, 'craps', gesetzt, zurueck) : {}) };
}
/** Zahlen und Pasche haben vor jedem Wurf denselben Wert, die Linie nicht. Deshalb bleibt sie liegen. */
function crapsWeg(p) {
  const w = p.craps?.w || {}, frei = Object.keys(w).filter((k) => k !== 'pass' && k !== 'gegen');
  muss(frei.length, 'Hier liegt nichts, was du zurücknehmen kannst.');
  for (const k of frei) { p.bal += w[k]; delete w[k]; }
  return { frei };
}

/** Profilbild: ein freies Symbol, ein eigener Skin oder ein eigener Fang. */
function bild(p, d) {
  muss(d.b === '' || darfBild(p, d.b), 'Das Bild musst du dir erst verdienen.');
  p.bild = d.b;
  return {};
}

/** Lieblingsskin für Profil und Rangliste. Nur, was man selbst gezogen hat. */
function zeig(p, d) {
  muss(typeof d.k === 'string' && Object.hasOwn(p.skins || {}, d.k), 'Den Skin musst du erst ziehen.');
  p.zeig = d.k;
  return {};
}

/* ---------- Roulette ---------- */
/** Prüft die Wetten und liefert ihre Summe. */
export function rouletteSumme(w) {
  const wetten = Object.entries(w || {});
  muss(wetten.length <= 49, 'Ungültiger Einsatz.');
  let summe = 0;
  for (const [k, c] of wetten) {
    muss(Object.hasOwn(O.ROULETTE, k) && Number.isSafeInteger(c) && c >= O.MIN_BET && c <= O.MAX_ROULETTE, 'Ungültiger Einsatz.');
    summe += c;
  }
  return summe;
}
/** Rechnet eine gefallene Zahl ab. Der Einsatz ist vorher schon vom Konto weg. */
export function rouletteEnde(p, wetten, zahl) {
  let zurueck = 0, summe = 0;
  const treffer = [];
  for (const [k, c] of Object.entries(wetten)) {
    summe += c;
    if (!O.ROULETTE[k].includes(zahl)) continue;
    zurueck += anteil(c, ...O.roulettePays(k));
    treffer.push(k);
  }
  p.kugel = [zahl, ...(p.kugel || [])].slice(0, 14);
  return { zahl, treffer, ...ende(p, 'roulette', summe, zurueck) };
}
function roulette(p, d) {
  const summe = rouletteSumme(d.wetten);
  muss(summe, 'Setz erst etwas auf den Tisch.');
  einsatz(p, summe, O.MAX_ROULETTE);
  return rouletteEnde(p, d.wetten, randInt(37));
}

/* ---------- Spielautomat ---------- */
function slot(p, d) {
  einsatz(p, d.einsatz);
  const stopps = [randInt(20), randInt(20), randInt(20)];
  const [a, b, c] = stopps.map((s) => O.WALZE[s]);
  const mult = O.slotPays(a, b, c);
  return { stopps, mult, ...ende(p, 'slot', d.einsatz, d.einsatz * mult) };
}

/* ---------- Plinko ---------- */
function plinko(p, d) {
  muss(Object.hasOwn(O.PLINKO, d.risiko), 'Unbekannte Risikostufe.');
  const n = d.anzahl ?? 1;
  muss(Number.isInteger(n) && n >= 1 && n <= O.PLINKO_MAX, `Höchstens ${O.PLINKO_MAX} Bälle auf einmal.`);
  muss(Number.isSafeInteger(d.einsatz) && d.einsatz >= O.MIN_BET && d.einsatz <= O.MAX_BET, 'Zwischen 1 € und 100.000.000 € pro Ball.');
  muss(d.einsatz * n <= p.bal, n > 1 ? 'Für so viele Bälle reicht dein Geld nicht.' : 'So viel Geld hast du nicht.');
  p.bal -= d.einsatz * n;
  const baelle = Array.from({ length: n }, () => {
    const weg = Array.from({ length: 12 }, () => randInt(2)), fach = weg.reduce((a, b) => a + b, 0), m = O.PLINKO[d.risiko][fach];
    return { weg, fach, mult: m / 10, zurueck: anteil(d.einsatz, m, 10) };
  });
  const r = ende(p, 'plinko', d.einsatz * n, baelle.reduce((a, b) => a + b.zurueck, 0));
  p.stats.plinko.n += n - 1;
  return { baelle, ...r };
}

/* ---------- Karten ---------- */
/** Zieht aus einem frisch gemischten Schlitten; used merkt sich die gezogenen Karten. */
function ziehe(used, decks) {
  let k;
  do k = randInt(52 * decks); while (used.includes(k));
  used.push(k);
  return k % 52;
}

/* ---------- Baccarat (Punto Banco, 8 Decks) ---------- */
const BACCARAT_SPIEL = {
  wette(d) { muss(typeof d.auf === 'string' && Object.hasOwn(O.BACCARAT, d.auf), 'Wähle Spieler, Bank oder Unentschieden.'); return [d.einsatz, { auf: d.auf }]; },
  zieh() {
    const used = [];
    const w = (k) => { const r = O.rang(k); return r === 12 ? 1 : r >= 8 ? 0 : r + 2; };
    const s = (h) => h.reduce((a, k) => a + w(k), 0) % 10;
    const S = [], B = [];
    S.push(ziehe(used, 8)); B.push(ziehe(used, 8)); S.push(ziehe(used, 8)); B.push(ziehe(used, 8));
    if (s(S) < 8 && s(B) < 8) {
      let dritte = null;
      if (s(S) <= 5) { S.push(ziehe(used, 8)); dritte = w(S[2]); }
      const b = s(B);
      const zieht = dritte === null ? b <= 5
        : b <= 2 || (b === 3 && dritte !== 8) || (b === 4 && dritte >= 2 && dritte <= 7)
          || (b === 5 && dritte >= 4 && dritte <= 7) || (b === 6 && (dritte === 6 || dritte === 7));
      if (zieht) B.push(ziehe(used, 8));
    }
    const ps = s(S), bs = s(B);
    return { S, B, ps, bs, sieger: ps > bs ? 'spieler' : bs > ps ? 'bank' : 'gleich' };
  },
  werte: (p, bet, { auf }, l) => ({ ...l, auf, ...ende(p, 'baccarat', bet, l.sieger === auf ? anteil(bet, ...O.BACCARAT[auf].pays) : l.sieger === 'gleich' ? bet : 0) }),
  lauf: () => 9_000, kurz: (l) => l.sieger,
};

/* ---------- Mines ---------- */
function minesStart(p, d) {
  muss(!p.mines, 'Es läuft schon eine Runde.');
  muss(Number.isInteger(d.minen) && d.minen >= 1 && d.minen <= 24, 'Wähle 1 bis 24 Minen.');
  einsatz(p, d.einsatz);
  const m = new Set();
  while (m.size < d.minen) m.add(randInt(25));
  p.mines = { bet: d.einsatz, lage: [...m], offen: [] };
  return {};
}
function minesAuf(p, d) {
  const r = p.mines;
  muss(r, 'Starte erst eine Runde.');
  muss(Number.isInteger(d.feld) && d.feld >= 0 && d.feld < 25 && !r.offen.includes(d.feld), 'Dieses Feld geht nicht.');
  if (r.lage.includes(d.feld)) {
    p.mines = null;
    return { boom: d.feld, lage: r.lage, offen: r.offen, ...ende(p, 'mines', r.bet, 0) };
  }
  r.offen.push(d.feld);
  if (r.offen.length === 25 - r.lage.length) return minesCash(p);
  return { sicher: d.feld };
}
function minesCash(p) {
  const r = p.mines;
  muss(r && r.offen.length, 'Decke erst ein Feld auf.');
  p.mines = null;
  return { lage: r.lage, offen: r.offen, ...ende(p, 'mines', r.bet, anteil(r.bet, ...O.minesPays(r.lage.length, r.offen.length))) };
}

/* ---------- Crash ---------- */
function crashStart(p, d, now) {
  muss(!p.crash, 'Es läuft schon eine Runde.');
  let auto = null;
  if (d.auto != null) {
    auto = Number(d.auto);
    muss(auto >= 0.51 && auto <= O.CRASH_MAX, 'Auto-Ausstieg zwischen 0,51x und 10.000x.');
  }
  einsatz(p, d.einsatz);
  p.crash = { bet: d.einsatz, t0: now, punkt: O.crashPunkt(randUnit()), auto };
  return {};
}
/** Wann endet die laufende Runde von selbst? */
export function crashEnde(r) {
  return r.t0 + O.crashMs(Math.min(r.punkt, r.auto || O.CRASH_MAX, O.CRASH_MAX));
}
export function crashPruefen(p, now) {
  const r = p.crash;
  if (!r || now < crashEnde(r)) return null;
  const ziel = r.auto || O.CRASH_MAX;
  return crashFertig(p, r.punkt >= ziel ? ziel : null);
}
function crashFertig(p, mult) {
  const r = p.crash;
  p.crash = null;
  const punkt = Math.min(r.punkt, O.CRASH_MAX);
  p.crashs = [Math.floor(punkt * 100) / 100, ...(p.crashs || [])].slice(0, 12);
  return p.crashLetzte = { mult, punkt, t0: r.t0, ...ende(p, 'crash', r.bet, mult ? malFaktor(r.bet, mult) : 0) };
}
function crashCash(p, d, now) {
  muss(p.crash, 'Zu spät, die Runde ist vorbei.');
  return crashPruefen(p, now) || crashFertig(p, Math.max(O.CRASH_START, O.crashMult(now - p.crash.t0)));
}

/* ---------- Video Poker ---------- */
function pokerDeal(p, d) {
  muss(!p.poker, 'Es läuft schon eine Hand.');
  einsatz(p, d.einsatz);
  const used = [];
  for (let i = 0; i < 5; i++) ziehe(used, 1);
  p.poker = { bet: d.einsatz, used };
  return { karten: [...used] };
}
function pokerDraw(p, d) {
  const r = p.poker;
  muss(r, 'Lass dir erst Karten geben.');
  muss(Array.isArray(d.halten) && d.halten.every((i) => Number.isInteger(i) && i >= 0 && i < 5), 'Ungültige Auswahl.');
  const karten = r.used.slice(0, 5);
  for (let i = 0; i < 5; i++) if (!d.halten.includes(i)) karten[i] = ziehe(r.used, 1);
  const hand = O.pokerHand(karten);
  p.poker = null;
  return { karten, hand, ...ende(p, 'poker', r.bet, hand ? r.bet * O.POKER[hand][1] : 0) };
}

/* ---------- Blackjack: 6 Decks, Dealer steht auf jeder 17, BJ zahlt 3:2 ---------- */
function bjStart(p, d) {
  muss(!p.bj, 'Es läuft schon eine Hand.');
  einsatz(p, d.einsatz);
  const used = [];
  const k = () => ziehe(used, 6);
  const h = [k()], D = [k()];
  h.push(k()); D.push(k());
  p.bj = { bet: d.einsatz, used, D, i: 0, H: [{ k: h, bet: d.einsatz, zu: false }] };
  if (O.istBJ(h) || O.istBJ(D)) return bjEnde(p);
  return {};
}
const bjGesetzt = (r) => r.H.reduce((a, h) => a + h.bet, 0);
export function bjDarf(p) {
  const r = p.bj;
  if (!r) return {};
  const h = r.H[r.i];
  const zwei = h.k.length === 2, geld = p.bal >= h.bet;
  return {
    doppeln: zwei && geld && !h.assSplit,
    teilen: zwei && geld && r.H.length < 4 && O.bjWert(h.k[0]) === O.bjWert(h.k[1]) && !h.assSplit,
  };
}
function bjZug(p, d) {
  const r = p.bj;
  muss(r, 'Setz erst, dann gibt es Karten.');
  const h = r.H[r.i], darf = bjDarf(p);
  if (d.zug === 'karte') {
    h.k.push(ziehe(r.used, 6));
    if (O.bjSumme(h.k).s >= 21) h.zu = true;
  } else if (d.zug === 'halten') {
    h.zu = true;
  } else if (d.zug === 'doppeln') {
    muss(darf.doppeln, 'Verdoppeln geht hier nicht.');
    p.bal -= h.bet; h.bet *= 2;
    h.k.push(ziehe(r.used, 6));
    h.zu = true;
  } else if (d.zug === 'teilen') {
    muss(darf.teilen, 'Teilen geht hier nicht.');
    p.bal -= h.bet;
    const ass = O.rang(h.k[0]) === 12;
    const neu = { k: [h.k.pop()], bet: h.bet, zu: false, split: true };
    h.split = true;
    h.k.push(ziehe(r.used, 6)); neu.k.push(ziehe(r.used, 6));
    r.H.splice(r.i + 1, 0, neu);
    for (const x of [h, neu]) {
      if (ass) x.assSplit = true;
      if (ass || O.bjSumme(x.k).s === 21) x.zu = true;
    }
  } else throw new Fehler('Unbekannter Zug.');
  while (r.i < r.H.length && r.H[r.i].zu) r.i++;
  return r.i >= r.H.length ? bjEnde(p) : {};
}
function bjEnde(p) {
  const r = p.bj;
  p.bj = null;
  const eigenerBJ = r.H.length === 1 && !r.H[0].split && O.istBJ(r.H[0].k);
  const lebt = r.H.some((h) => O.bjSumme(h.k).s <= 21);
  if (lebt && !eigenerBJ) while (O.bjSumme(r.D).s < 17) r.D.push(ziehe(r.used, 6));
  const ds = O.bjSumme(r.D).s, dBJ = O.istBJ(r.D);
  let zurueck = 0;
  const H = r.H.map((h) => {
    const s = O.bjSumme(h.k).s;
    let aus, aus$ = 0;
    if (s > 21) aus = 'überkauft';
    else if (eigenerBJ && !dBJ) { aus = 'blackjack'; aus$ = anteil(h.bet, 5, 2); }
    else if (dBJ && !eigenerBJ) aus = 'verloren';
    else if (ds > 21 || s > ds) { aus = 'gewonnen'; aus$ = h.bet * 2; }
    else if (s === ds) { aus = 'unentschieden'; aus$ = h.bet; }
    else aus = 'verloren';
    zurueck += aus$;
    return { k: h.k, bet: h.bet, aus };
  });
  return { D: r.D, H, ...ende(p, 'blackjack', bjGesetzt(r), zurueck) };
}

/* ---------- Automat mit 5 Walzen ---------- */
function slot5(p, d) {
  einsatz(p, d.einsatz);
  const stopps = O.WALZEN5.map(() => randInt(20));
  const linien = [];
  let summe = 0;
  O.LINIEN5.forEach((reihen, i) => {
    const l = O.linie5(reihen.map((r, w) => O.WALZEN5[w][(stopps[w] + r + 19) % 20]));
    if (!l.pay) return;
    summe += l.pay;
    linien.push({ i, ...l });
  });
  return { stopps, linien, mult: summe / 10, ...ende(p, 'slot5', d.einsatz, anteil(d.einsatz, summe, 10)) };
}

/* ---------- Ride the Bus ---------- */
function busStart(p, d) {
  muss(!p.bus, 'Es läuft schon eine Fahrt.');
  einsatz(p, d.einsatz);
  p.bus = { bet: d.einsatz, k: [], num: 1, den: 1 };
  return {};
}
function busTipp(p, d) {
  const r = p.bus;
  muss(r, 'Steig erst ein.');
  muss(O.BUS[r.k.length].includes(d.tipp), 'Dieser Tipp geht hier nicht.');
  const [treffer, rest] = O.busChance(d.tipp, r.k);
  muss(treffer > 0, 'Das kann nicht mehr passieren. Nimm den anderen Tipp.');
  const k = ziehe([...r.k], 1), ok = O.busTrifft(d.tipp, r.k, k);
  r.k.push(k);
  if (!ok) {
    p.bus = null;
    return { karten: r.k, falsch: true, ...ende(p, 'bus', r.bet, 0) };
  }
  r.num *= rest; r.den *= treffer;
  return r.k.length === 4 ? busCash(p) : { karten: r.k };
}
function busCash(p) {
  const r = p.bus;
  muss(r && r.k.length, 'Tippe erst auf eine Karte.');
  p.bus = null;
  return { karten: r.k, mult: r.num / r.den, ...ende(p, 'bus', r.bet, anteil(r.bet, r.num, r.den)) };
}

/* ---------- Rubbellose ---------- */
const mische = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = randInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const zieh = (a) => a[randInt(a.length)];
/** So kann sich ein Gewinn auf mehrere getroffene Zahlen verteilen, in Hundertsteln. */
const TEILUNG = [[100], [50, 50], [25, 75], [20, 30, 50], [10, 40, 50]];
function los(p, d) {
  muss(Object.hasOwn(O.LOSE, d.los), 'Dieses Los gibt es nicht.');
  const { preis, plan, art } = O.LOSE[d.los];
  einsatz(p, preis);
  let z = randInt(1_000_000), mult = 0;
  for (const [m, n] of plan) { if (z < n) { mult = m; break; } z -= n; }
  // Der Gewinn steht jetzt fest. Ab hier geht es nur noch darum, was auf dem Los steht.
  const schein = { los: d.los, treffer: mult * preis }, mal = art === 'mal' || art === 'alles';
  if (mal) schein.mal = zieh(O.LOS_MAL.filter((f) => !mult || mult % f === 0));
  const grund = mult / (schein.mal || 1);
  if (art === 'zahlen' || art === 'alles') {
    const topf = mische(Array.from({ length: 49 }, (_, i) => i + 1)), cent = grund * preis;
    schein.glueck = topf.splice(0, 3);
    const teile = mult ? zieh(TEILUNG.filter((t) => t.every((x) => (cent * x) % 10_000 === 0))) : [];
    schein.felder = mische(Array.from({ length: 9 }, (_, i) => (i < teile.length ? { z: schein.glueck[i], c: (cent * teile[i]) / 100 } : { z: topf[i], c: zieh(plan)[0] * preis })));
  } else {
    // Der Gewinn steht dreimal auf dem Los, alles andere höchstens zweimal.
    const rest = mische(plan.flatMap(([m]) => (m === grund ? [] : [m, m])));
    const felder = mische([...(mult ? [grund, grund, grund] : []), ...rest].slice(0, 9));
    schein.felder = felder.map((m) => (art === 'symbol' ? plan.findIndex(([x]) => x === m) : m * preis));
  }
  return { ...schein, ...ende(p, 'los', preis, mult * preis) };
}

/* ---------- Kisten ---------- */
const ziehKiste = () => { let z = randInt(10_000), i = 0; while (z >= O.KISTE_CHANCE[i]) z -= O.KISTE_CHANCE[i++]; return i; };
function kiste(p, d) {
  muss(Object.hasOwn(O.KISTEN, d.kiste), 'Diese Kiste gibt es nicht.');
  const n = d.n ?? 1; muss(O.KISTEN_AUFEINMAL.includes(n), 'So viele Kisten auf einmal gehen nicht.');
  const { preis, wert } = O.KISTEN[d.kiste];
  einsatz(p, preis * n);
  const funde = Array.from({ length: n }, () => [ziehKiste(), randInt(10_000) / 10_000]), [ding, zustand] = funde.reduce((a, b) => (b[0] > a[0] ? b : a));
  return { kiste: d.kiste, anzahl: n, funde, ding, zustand, skins: funde.map(([i, z]) => [d.kiste, i, z]), ...ende(p, 'kiste', preis * n, funde.reduce((a, [i]) => a + (preis / 100) * wert[i], 0)) };
}

/* ---------- Pferderennen ---------- */
/** Lost den Zieleinlauf aus: Jeder Platz geht nach den Siegchancen der Pferde, die noch laufen. */
export function einlauf() {
  const start = O.PFERDE.map((_, i) => i), platz = [];
  while (start.length) {
    let z = randInt(start.reduce((a, i) => a + O.PFERDE[i][1], 0)), j = 0;
    while (z >= O.PFERDE[start[j]][1]) z -= O.PFERDE[start[j++]][1];
    platz.push(start.splice(j, 1)[0]);
  }
  return platz;
}
export const rennenGewinn = (platz, pferd, bet) => (platz[0] === pferd ? anteil(bet, 100, O.PFERDE[pferd][1]) : 0);
function rennen(p, d) {
  muss(Number.isInteger(d.pferd) && d.pferd >= 0 && d.pferd < O.PFERDE.length, 'Wähle ein Pferd.');
  einsatz(p, d.einsatz);
  const platz = einlauf();
  return { platz, ...ende(p, 'rennen', d.einsatz, rennenGewinn(platz, d.pferd, d.einsatz)) };
}

/* ---------- Würfel ---------- */
function wuerfel(p, d) {
  muss(Number.isInteger(d.chance) && d.chance >= O.WUERFEL_MIN && d.chance <= O.WUERFEL_MAX, 'Wähle eine Chance von 1 bis 95 %.');
  einsatz(p, d.einsatz);
  const wurf = randInt(10_000);
  const ok = d.hoch ? wurf >= 10_000 - d.chance * 100 : wurf < d.chance * 100;
  return { wurf, ok, ...ende(p, 'wuerfel', d.einsatz, ok ? anteil(d.einsatz, 100, d.chance) : 0) };
}

/* ---------- Münzwurf: doppelt oder nichts ---------- */
function muenzeStart(p, d) {
  muss(!p.muenze, 'Es läuft schon eine Runde.');
  einsatz(p, d.einsatz);
  p.muenze = { bet: d.einsatz, n: 0 };
  return {};
}
function muenzeWurf(p, d) {
  const r = p.muenze;
  muss(r, 'Setz erst etwas.');
  muss(d.seite === 'kopf' || d.seite === 'zahl', 'Kopf oder Zahl?');
  const seite = randInt(2) ? 'kopf' : 'zahl';
  if (seite !== d.seite) {
    p.muenze = null;
    return { seite, ...ende(p, 'muenze', r.bet, 0) };
  }
  r.n++;
  return r.n >= O.MUENZE_MAX ? { seite, ...muenzeCash(p) } : { seite };
}
function muenzeCash(p) {
  const r = p.muenze;
  muss(r && r.n, 'Wirf erst einmal.');
  p.muenze = null;
  return { mult: 2 ** r.n, ...ende(p, 'muenze', r.bet, r.bet * 2 ** r.n) };
}

/* ---------- Texas Hold'em gegen den Croupier ---------- */
function holdemStart(p, d) {
  muss(!p.holdem, 'Es läuft schon eine Hand.');
  muss(Number.isSafeInteger(d.einsatz) && d.einsatz * 3 <= p.bal, 'Zum Mitgehen brauchst du noch einmal den doppelten Einsatz. Setz weniger.');
  einsatz(p, d.einsatz);
  const used = [];
  for (let i = 0; i < 5; i++) ziehe(used, 1);
  p.holdem = { bet: d.einsatz, used };
  return {};
}
function holdemZug(p, d) {
  const r = p.holdem;
  muss(r, 'Lass dir erst Karten geben.');
  muss(d.zug === 'mit' || d.zug === 'raus', 'Mitgehen oder aussteigen?');
  const H = r.used.slice(0, 2);
  p.holdem = null;
  if (d.zug === 'raus') return { raus: true, H, B: r.used.slice(2, 5), ...ende(p, 'holdem', r.bet, 0) };
  einsatz(p, r.bet * 2, O.MAX_BET * 2);
  for (let i = 0; i < 4; i++) ziehe(r.used, 1);
  const B = r.used.slice(2, 7), D = r.used.slice(7, 9);
  const ich = O.besteHand([...H, ...B]), er = O.besteHand([...D, ...B]);
  const v = O.vergleiche(ich.w, er.w), q = O.holdemQualifiziert(er.w), ante = r.bet * (1 + O.holdemAnte(ich.w));
  const zurueck = !q ? ante + r.bet * 2 : v > 0 ? ante + r.bet * 4 : v === 0 ? r.bet * 3 : 0;
  return { H, B, D, ich, er, qualifiziert: q, sieger: !q || v > 0 ? 'ich' : v === 0 ? 'keiner' : 'er', ...ende(p, 'holdem', r.bet * 3, zurueck) };
}

/* ---------- Sic Bo ---------- */
const SICBO_SPIEL = {
  wette(d) {
    const wetten = Object.entries(d.wetten || {}); let summe = 0;
    muss(wetten.length > 0 && wetten.length <= 60, 'Setz erst etwas auf den Tisch.');
    for (const [k, c] of wetten) {
      muss(Object.hasOwn(O.SICBO, k) && Number.isSafeInteger(c) && c >= O.MIN_BET && c <= O.MAX_BET, 'Ungültiger Einsatz.');
      summe += c;
    }
    return [summe, Object.fromEntries(wetten)];
  },
  zieh: () => ({ w: [1 + randInt(6), 1 + randInt(6), 1 + randInt(6)] }),
  werte(p, bet, wetten, { w }) {
    let zurueck = 0;
    for (const [k, c] of Object.entries(wetten)) { const [a, b] = O.sicboPays(k, w); if (a) zurueck += anteil(c, a, b); }
    p.sicbos = [w, ...(p.sicbos || [])].slice(0, 10);
    return { w, ...ende(p, 'sicbo', bet, zurueck) };
  },
  lauf: () => 9_000, kurz: (l) => l.w,
};

/* ---------- Keno ---------- */
const KENO_SPIEL = {
  wette(d) {
    const t = d.tipps;
    muss(Array.isArray(t) && t.length >= 1 && t.length <= O.KENO_MAX && new Set(t).size === t.length && t.every((n) => Number.isInteger(n) && n >= 1 && n <= 80), 'Wähle 1 bis 10 Zahlen.');
    return [d.einsatz, { tipps: [...t] }];
  },
  zieh() {
    const zahlen = [];
    while (zahlen.length < 20) { const n = 1 + randInt(80); if (!zahlen.includes(n)) zahlen.push(n); }
    return { zahlen };
  },
  werte(p, bet, { tipps: t }, { zahlen }) {
    const treffer = t.filter((n) => zahlen.includes(n)).length;
    return { zahlen, treffer, mult: O.kenoMult(t.length, treffer), ...ende(p, 'keno', bet, anteil(bet, ...O.kenoPays(t.length, treffer))) };
  },
  lauf: () => 11_000, kurz: () => 0,
};

/* ---------- Turm ---------- */
function turmStart(p, d) {
  muss(!p.turm, 'Es läuft schon ein Aufstieg.');
  muss(Object.hasOwn(O.TURM, d.stufe), 'Unbekannte Schwierigkeit.');
  einsatz(p, d.einsatz);
  p.turm = { bet: d.einsatz, stufe: d.stufe, weg: [] };
  return {};
}
function turmAuf(p, d) {
  const r = p.turm;
  muss(r, 'Starte erst einen Aufstieg.');
  const [felder, fallen] = O.TURM[r.stufe];
  muss(Number.isInteger(d.feld) && d.feld >= 0 && d.feld < felder, 'Dieses Feld gibt es nicht.');
  const f = new Set();
  while (f.size < fallen) f.add(randInt(felder));
  r.weg.push({ feld: d.feld, fallen: [...f] });
  if (f.has(d.feld)) { p.turm = null; return { weg: r.weg, stufe: r.stufe, boom: true, ...ende(p, 'turm', r.bet, 0) }; }
  return r.weg.length === O.TURM_HOCH ? turmCash(p) : { sicher: true };
}
function turmCash(p) {
  const r = p.turm;
  muss(r && r.weg.length, 'Nimm erst eine Etage.');
  p.turm = null;
  return { weg: r.weg, stufe: r.stufe, ...ende(p, 'turm', r.bet, anteil(r.bet, ...O.turmPays(r.stufe, r.weg.length))) };
}

/* ---------- Hi-Lo ---------- */
const hiloMult = (r) => { const [a, b] = O.hiloPays(r.s); return Number((a * 10_000n) / b) / 10_000; };
function hiloStart(p, d) {
  muss(!p.hilo, 'Es läuft schon eine Runde.');
  einsatz(p, d.einsatz);
  p.hilo = { bet: d.einsatz, k: [randInt(52)], s: [] };
  return {};
}
function hiloTipp(p, d) {
  const r = p.hilo;
  muss(r, 'Starte erst eine Runde.');
  muss(['hoeher', 'tiefer', 'gleich'].includes(d.tipp), 'Höher, tiefer oder gleich?');
  const alt = r.k.at(-1), n = O.hiloChance(d.tipp, alt), k = randInt(52);
  muss(n > 0, 'Das kann nicht passieren. Nimm einen anderen Tipp.');
  r.k.push(k);
  if (!O.hiloTrifft(d.tipp, alt, k)) { p.hilo = null; return { karten: r.k, falsch: true, ...ende(p, 'hilo', r.bet, 0) }; }
  r.s.push(n);
  return hiloMult(r) >= O.HILO_MAX ? hiloCash(p) : { karte: k };
}
function hiloCash(p) {
  const r = p.hilo;
  muss(r && r.s.length, 'Tippe erst einmal richtig.');
  p.hilo = null;
  return { karten: r.k, mult: hiloMult(r), ...ende(p, 'hilo', r.bet, anteil(r.bet, ...O.hiloPays(r.s))) };
}
export const hiloSicht = (r) => r && { bet: r.bet, k: r.k, n: r.s.length, mult: hiloMult(r) };

/* ---------- Vulkan ---------- */
function vulkanSpin(frei) {
  const summe = O.VULKAN_CHANCE.reduce((a, b) => a + b, 0) - (frei ? O.VULKAN_CHANCE[6] : 0), stufen = frei ? O.VULKAN_FREI : O.VULKAN_STUFEN;
  const zieh = () => { let z = randInt(summe), i = 0; while (z >= O.VULKAN_CHANCE[i]) z -= O.VULKAN_CHANCE[i++]; return i; };
  // Spaltenweise von oben nach unten: Platz = Spalte * 5 + Zeile.
  let feld = Array.from({ length: 30 }, zieh), zehntel = 0;
  const start = feld, wellen = [];
  for (;;) {
    const n = Array(7).fill(0);
    for (const x of feld) n[x]++;
    const weg = O.VULKAN.map((_, i) => i).filter((i) => O.vulkanPlan(i, n[i]));
    if (!weg.length) return { feld: start, wellen, zehntel, bonus: n[6] >= O.VULKAN_BONUS };
    const mult = stufen[Math.min(wellen.length, stufen.length - 1)], plus = weg.reduce((a, i) => a + O.vulkanPlan(i, n[i]), 0) * mult, neu = [];
    for (let s = 0; s < 6; s++) { const rest = feld.slice(s * 5, s * 5 + 5).filter((x) => !weg.includes(x)); while (rest.length < 5) rest.unshift(zieh()); neu.push(...rest); }
    zehntel += plus; feld = neu; wellen.push({ weg, mult, plus, feld });
  }
}
function vulkan(p, d) {
  einsatz(p, d.einsatz);
  const spins = [vulkanSpin(false)];
  if (spins[0].bonus) for (let i = 0; i < O.VULKAN_SPINS; i++) spins.push(vulkanSpin(true));
  const zehntel = spins.reduce((a, s) => a + s.zehntel, 0);
  return { spins, mult: zehntel / 10, ...ende(p, 'vulkan', d.einsatz, anteil(d.einsatz, zehntel, 10)) };
}

/* ---------- Hühnerstraße ---------- */
function huhnStart(p, d) {
  muss(!p.huhn, 'Dein Huhn ist schon unterwegs.');
  muss(Object.hasOwn(O.HUHN, d.stufe), 'Unbekannte Schwierigkeit.');
  einsatz(p, d.einsatz);
  p.huhn = { bet: d.einsatz, stufe: d.stufe, n: 0 };
  return {};
}
function huhnLauf(p) {
  const r = p.huhn;
  muss(r, 'Setz erst ein Huhn an die Straße.');
  const [v, u] = O.HUHN[r.stufe];
  if (randInt(v) < u) { p.huhn = null; return { boom: true, n: r.n, stufe: r.stufe, ...ende(p, 'huhn', r.bet, 0) }; }
  r.n++;
  return r.n === O.HUHN_SPUREN ? huhnCash(p) : { n: r.n };
}
function huhnCash(p) {
  const r = p.huhn;
  muss(r && r.n, 'Lauf erst über eine Spur.');
  p.huhn = null;
  return { n: r.n, stufe: r.stufe, ...ende(p, 'huhn', r.bet, anteil(r.bet, ...O.huhnPays(r.stufe, r.n))) };
}

/* ---------- Elfmeter ---------- */
function elferStart(p, d) {
  muss(!p.elfer, 'Der Ball liegt schon auf dem Punkt.');
  muss(typeof d.liga === 'string' && Object.hasOwn(O.ELFER, d.liga), 'Unbekannte Liga.');
  einsatz(p, d.einsatz);
  p.elfer = { bet: d.einsatz, liga: d.liga, n: 0 };
  return {};
}
function elferSchuss(p, d) {
  const r = p.elfer;
  muss(r, 'Leg erst den Ball hin.');
  muss(Number.isInteger(d.ecke) && d.ecke >= 0 && d.ecke < 5, 'Ziel aufs Tor.');
  const ecken = [0, 1, 2, 3, 4], deckt = Array.from({ length: O.ELFER[r.liga] }, () => ecken.splice(randInt(ecken.length), 1)[0]);
  if (deckt.includes(d.ecke)) { p.elfer = null; return { deckt, gehalten: true, n: r.n, liga: r.liga, ...ende(p, 'elfer', r.bet, 0) }; }
  r.n++;
  return { deckt, ...(r.n === O.ELFER_TORE ? elferCash(p) : { n: r.n }) };
}
function elferCash(p) {
  const r = p.elfer;
  muss(r && r.n, 'Schieß erst ein Tor.');
  p.elfer = null;
  return { n: r.n, liga: r.liga, ...ende(p, 'elfer', r.bet, anteil(r.bet, ...O.elferPays(r.liga, r.n))) };
}

/* ---------- Mega-Rad ---------- */
const MEGARAD_SPIEL = {
  wette(d) {
    const wetten = Object.entries(d.wetten || {}); let summe = 0;
    muss(wetten.length > 0 && wetten.length <= O.MEGA_QUOTEN.length, 'Setz erst auf ein Feld.');
    for (const [k, c] of wetten) { muss(O.MEGA_QUOTEN.some((m) => String(m) === k) && Number.isSafeInteger(c) && c >= O.MIN_BET && c <= O.MAX_BET, 'Ungültiger Einsatz.'); summe += c; }
    return [summe, Object.fromEntries(wetten)];
  },
  zieh() {
    const felder = []; let mult = 1, f;
    do { felder.push(randInt(O.MEGARAD.length)); f = O.MEGARAD[felder.at(-1)]; if (typeof f === 'string') mult *= +f[1]; } while (typeof f === 'string');
    return { felder, quote: f, mult };
  },
  werte(p, bet, wetten, l) {
    p.megas = [l.quote, ...(p.megas || [])].slice(0, 16);
    return { ...l, ...ende(p, 'megarad', bet, (wetten[l.quote] || 0) * l.quote * l.mult) };
  },
  lauf: (l) => 4_000 + l.felder.length * 9_200, kurz: (l) => l.quote,
};

/* ---------- Kisten-Battle ---------- */
/** Alle öffnen dieselben Kisten. Alle haben dieselbe Chance: Bei Gleichstand entscheidet das Los, damit das so bleibt. */
/** Der Topf besteht zu drei Vierteln aus allen Einsätzen und zu einem Viertel aus dem Wert aller Funde. So liegt der Sieger immer im Plus, und im Schnitt bleibt es bei null. */
export function kaempfe(k, n, verrueckt) {
  const zuege = Array.from({ length: n }, () => k.map(() => [ziehKiste(), randInt(10_000) / 10_000]));
  const summen = zuege.map((z) => z.reduce((a, [i], j) => a + O.kistenWert(k[j], i), 0)), ziel = verrueckt ? Math.min(...summen) : Math.max(...summen), vorn = summen.flatMap((s, i) => (s === ziel ? [i] : []));
  return { zuege, summen, sieger: vorn[randInt(vorn.length)], topf: battleTopf(n * k.reduce((a, x) => a + O.KISTEN[x].preis, 0), summen.reduce((a, b) => a + b, 0)) };
}
/** Bruchteile eines Cents entscheidet das Los, damit nichts verloren geht. */
function battleTopf(einsaetze, funde) { const x = 3 * einsaetze + funde, rest = x % 4; return (x - rest) / 4 + (randInt(4) < rest ? 1 : 0); }
function battle(p, d) {
  const k = d.kisten;
  muss(Array.isArray(k) && k.length >= 1 && k.length <= O.BATTLE_MAX && k.every((x) => typeof x === 'string' && Object.hasOwn(O.KISTEN, x)), 'Wähle 1 bis 6 Kisten.');
  muss(Number.isInteger(d.gegner) && d.gegner >= 1 && d.gegner <= O.BATTLE_GEGNER, 'Wähle 1 bis 3 Gegner.');
  const kosten = k.reduce((a, x) => a + O.KISTEN[x].preis, 0);
  einsatz(p, kosten);
  const { zuege, summen, sieger, topf } = kaempfe(k, d.gegner + 1, d.verrueckt), ich = sieger === 0;
  return { kisten: k, zuege, summen, sieger, topf, verrueckt: !!d.verrueckt, skins: ich ? zuege.flatMap((z) => z.map(([i, z_], j) => [k[j], i, z_])) : [], ...ende(p, 'battle', kosten, ich ? topf : 0) };
}

/* ---------- Upgrader ---------- */
function upgrade(p, d) {
  muss(typeof d.kiste === 'string' && Object.hasOwn(O.KISTEN, d.kiste) && Number.isInteger(d.ding) && d.ding >= 0 && d.ding < 11, 'Wähle einen Skin.');
  const wert = O.kistenWert(d.kiste, d.ding);
  muss(d.einsatz <= wert * O.UPGRADE_MAX, 'Der Skin muss mehr wert sein als dein Einsatz. Nimm einen teureren oder setz weniger.');
  einsatz(p, d.einsatz);
  const w = randGross(wert), ok = w < d.einsatz; // teure Skins sprengen 32 Bit
  return { kiste: d.kiste, ding: d.ding, chance: d.einsatz / wert, lage: w / wert, ok, skins: ok ? [[d.kiste, d.ding, randInt(10_000) / 10_000]] : [], ...ende(p, 'upgrade', d.einsatz, ok ? wert : 0) };
}

/* ---------- Nachtangeln ---------- */
function angeln(p, d, now) {
  muss(typeof d.koeder === 'string' && Object.hasOwn(O.KOEDER, d.koeder), 'Such dir einen Köder aus.');
  einsatz(p, d.einsatz);
  const { n, q } = O.KOEDER[d.koeder]; let w = randInt(1000), stufe = 0;
  while (w >= n[stufe]) w -= n[stufe++];
  // Große Exemplare sind seltener: das kleinere von zwei zufälligen Gewichten zählt.
  const fisch = stufe * 4 + randInt(4), [, von, bis] = FISCHE[fisch], g = von + Math.min(randInt(bis - von + 1), randInt(bis - von + 1));
  const alt = p.fische?.[fisch], rekord = !!alt && g > alt.g;
  (p.fische ||= {})[fisch] = { n: (alt?.n || 0) + 1, g: Math.max(g, alt?.g || 0), t: alt?.t || now };
  return { koeder: d.koeder, stufe, fisch, g, neuFisch: !alt, rekord, ...ende(p, 'angeln', d.einsatz, anteil(d.einsatz, q[stufe], 10)) };
}

/* ---------- Darts ---------- */
function korb(p, d) {
  muss(typeof d.wo === 'string' && Object.hasOwn(O.KORB, d.wo), 'Such dir einen Platz zum Werfen aus.');
  einsatz(p, d.einsatz);
  const [z, n] = O.KORB[d.wo], ok = randInt(n) < z;
  return { wo: d.wo, ok, art: randInt(4), ...ende(p, 'korb', d.einsatz, ok ? anteil(d.einsatz, n, z) : 0) };
}
/** Ein Pumpstoß. Ohne laufenden Ballon beginnt damit ein neuer. */
function ballonPump(p, d) {
  if (!p.ballon) {
    muss(typeof d.art === 'string' && Object.hasOwn(O.BALLON, d.art), 'Such dir einen Ballon aus.');
    einsatz(p, d.einsatz); p.ballon = { bet: d.einsatz, art: d.art, n: 0 };
  }
  const b = p.ballon, N = O.BALLON[b.art];
  if (randInt(N - b.n) === 0) { p.ballon = null; return { knall: true, art: b.art, n: b.n + 1, ...ende(p, 'ballon', b.bet, 0) }; }
  b.n++;
  return b.n === N - 1 ? { max: true, ...ballonCash(p) } : { n: b.n, art: b.art };
}
function ballonCash(p) {
  const b = p.ballon;
  muss(b?.n, 'Da ist kein Ballon.');
  p.ballon = null;
  return { art: b.art, n: b.n, ...ende(p, 'ballon', b.bet, anteil(b.bet, O.BALLON[b.art], O.BALLON[b.art] - b.n)) };
}
function tresor(p, d) {
  muss(Array.isArray(d.code) && d.code.length === 3 && d.code.every((z) => Number.isInteger(z) && z >= 0 && z < 10), 'Der Code braucht drei Ziffern.');
  einsatz(p, d.einsatz);
  const code = [randInt(10), randInt(10), randInt(10)], n = code.filter((z, i) => z === d.code[i]).length;
  return { code, tipp: [...d.code], n, ...ende(p, 'tresor', d.einsatz, anteil(d.einsatz, O.TRESOR[n], 2)) };
}
function greifer(p, d) {
  muss(typeof d.was === 'string' && Object.hasOwn(O.GREIFER, d.was), 'Such dir einen Preis aus.');
  einsatz(p, d.einsatz);
  const q = O.GREIFER[d.was], ok = randInt(q) === 0;
  // Geht es schief, entscheidet art, ob die Kralle sofort abrutscht (0) oder erst auf dem Weg zum Schacht (1).
  return { was: d.was, ok, art: randInt(3) ? 1 : 0, weg: 0.2 + randInt(60) / 100, ...ende(p, 'greifer', d.einsatz, ok ? d.einsatz * q : 0) };
}
const MURMEL_SPIEL = {
  wette(d) {
    muss(Number.isInteger(d.wer) && d.wer >= 0 && d.wer < 6 && typeof d.art === 'string' && Object.hasOwn(O.MURMELWETTE, d.art), 'Such dir eine Murmel aus.');
    return [d.einsatz, { wer: d.wer, art: d.art }];
  },
  zieh: () => ({ ord: mische([0, 1, 2, 3, 4, 5]) }),
  werte(p, bet, { wer, art }, { ord }) {
    const [q, trifft] = O.MURMELWETTE[art];
    return { wer, art, ord, ...ende(p, 'murmel', bet, trifft(ord.indexOf(wer)) ? bet * q : 0) };
  },
  lauf: () => 21_000, kurz: (l) => l.ord[0],
};
function huetchen(p, d) {
  muss(O.HUETCHEN.includes(d.n) && Number.isInteger(d.wahl) && d.wahl >= 0 && d.wahl < d.n, 'Tipp auf einen Becher.');
  einsatz(p, d.einsatz);
  const ort = randInt(d.n), ok = ort === d.wahl;
  return { n: d.n, wahl: d.wahl, ort, ok, ...ende(p, 'huetchen', d.einsatz, ok ? d.einsatz * d.n : 0) };
}
function bowling(p, d) {
  muss(typeof d.stil === 'string' && Object.hasOwn(O.BOWLING, d.stil), 'Wie willst du werfen?');
  einsatz(p, d.einsatz);
  const { n, q } = O.BOWLING[d.stil];
  let x = randInt(1000), art = 0;
  while (x >= n[art]) x -= n[art++];
  // Wie sich die Pins auf zwei Kugeln verteilen, ist nur Anzeige. Bezahlt wird nach art.
  const alle = [10, 10, 9, 8][art] ?? randInt(8), erste = art === 0 ? 10 : art === 4 ? randInt(alle + 1) : alle - randInt(art === 1 ? 5 : 4) - (art === 1 ? 1 : 0);
  return { stil: d.stil, art, wurf: art ? [erste, alle - erste] : [10], ...ende(p, 'bowling', d.einsatz, anteil(d.einsatz, q[art], 10)) };
}
function darts(p, d) {
  muss(typeof d.ziel === 'string' && Object.hasOwn(O.DARTS, d.ziel), 'Worauf willst du werfen?');
  einsatz(p, d.einsatz);
  const { p: chance, q } = O.DARTS[d.ziel], wurf = Array.from({ length: 3 }, () => randInt(chance) === 0), n = wurf.filter(Boolean).length;
  return { ziel: d.ziel, wurf, n, ...ende(p, 'darts', d.einsatz, anteil(d.einsatz, q[n], 10)) };
}

/* ---------- Pfand sammeln ---------- */
function pfand(p, d, now) {
  muss(p.bal + imSpiel(p) < 100, 'Pfand ist nur für Pleitegeier. Du hast noch Geld.');
  muss(Number.isInteger(d.n) && d.n >= 0 && d.n <= O.PFAND_MAX, 'So viele Flaschen gab es gar nicht.');
  muss(now - (p.pfandT || 0) >= 8000, 'Der Automat braucht kurz Pause.');
  p.pfandT = now; p.pfand = (p.pfand || 0) + d.n;
  const plus = d.n * O.PFAND_CENT;
  p.bal += plus;
  return { flaschen: d.n, plus };
}

/* ---------- Tagesaufgaben und Weihnachten ---------- */
function aufgabe(p, d, now, heute) {
  const s = structuredClone(standVon(p, heute)), a = Number.isInteger(d.i) && aufgaben(heute)[d.i];
  muss(a && s.n[d.i] >= a.ziel, 'Die Aufgabe ist noch nicht geschafft.');
  muss(!s.geholt[d.i], 'Die Belohnung hast du schon.');
  s.geholt[d.i] = true; p.aufgaben = s; p.aufgabenN = (p.aufgabenN || 0) + 1; p.bal += a.lohn;
  return { plus: a.lohn };
}
function geschenk(p, d, now, heute) {
  muss(festtag(heute), 'Heute ist nicht Weihnachten.');
  muss(p.geschenk !== heute, 'Für heute hast du schon ausgepackt.');
  const plus = GESCHENKE[randInt(GESCHENKE.length)] * 100;
  p.geschenk = heute; p.bal += plus;
  return { plus };
}

/* ---------- Duelle ---------- */
// Ein Angebot steht im Spielerdokument, der Einsatz liegt schon auf dem Tisch. Angenommen wird es in casino.js, weil dort zwei Konten beteiligt sind.
function duellNeu(p, d, now) {
  muss(!p.duell, 'Du hast schon ein offenes Duell.');
  const an = d.an == null || d.an === '' ? null : String(d.an).slice(0, 40);
  muss(an !== p.id, 'Gegen dich selbst verlierst du auch so.');
  einsatz(p, d.einsatz);
  p.duell = { bet: d.einsatz, an, t: now };
  return { offen: true };
}
function duellWeg(p) {
  muss(p.duell, 'Da ist kein offenes Duell.');
  p.bal += p.duell.bet; p.duell = null;
  return { offen: false };
}
/** Findet sich niemand, springt das Haus ein. Gleiche Münze, gleiche Chance. */
function duellHaus(p) {
  muss(p.duell, 'Da ist kein offenes Duell.');
  const { bet } = p.duell, sieg = randInt(2) === 0;
  p.duell = null;
  return { gegner: 'Das Haus', kopf: p.name, seite: sieg ? 'kopf' : 'zahl', ...ende(p, 'duell', bet, sieg ? bet * 2 : 0) };
}
function ruhe(p, d) { p.ruhe = !!d.an; return {}; }
/** Lieblingsspiele als Liste von Spielkürzeln. */
function lieb(p, d) {
  muss(Array.isArray(d.l) && d.l.length <= 60 && d.l.every((k) => typeof k === 'string' && /^[a-z0-9]{2,12}$/.test(k)), 'Das geht nicht.');
  p.lieb = [...new Set(d.l)];
  return {};
}
function sticheWeg(p) { p.stiche = []; return {}; }

/* ---------- Glücksrad ---------- */
function rad(p, d, now, heute) {
  if (p.radTag !== heute) { p.radTag = heute; p.radN = 0; }
  muss(p.radN < O.SPINS_PER_DAY, 'Für heute ist das Rad durch. Um 0 Uhr geht es weiter.');
  p.radN++;
  const feld = randInt(O.WHEEL.length);
  const plus = O.WHEEL[feld] * 100;
  p.bal += plus;
  p.radSumme = (p.radSumme || 0) + plus;
  return { feld, plus };
}

/**
 * Spiele, bei denen ein Ergebnis für alle fallen kann. wette prüft die Eingabe und gibt [Einsatz, Wette] zurück,
 * zieh bestimmt das Ergebnis, werte rechnet es für einen Spieler ab, lauf ist die Dauer der Animation, kurz steht in der Liste der letzten Runden.
 */
export const GEMEINSAM = { murmel: MURMEL_SPIEL, megarad: MEGARAD_SPIEL, baccarat: BACCARAT_SPIEL, sicbo: SICBO_SPIEL, keno: KENO_SPIEL };
const solo = ({ wette, zieh, werte }) => (p, d) => { const [bet, w] = wette(d); einsatz(p, bet); return werte(p, bet, w, zieh()); };
export const AKTIONEN = {
  roulette, slot, plinko, baccarat: solo(GEMEINSAM.baccarat),
  'mines.start': minesStart, 'mines.auf': minesAuf, 'mines.cash': minesCash,
  'crash.start': crashStart, 'crash.cash': crashCash,
  'poker.deal': pokerDeal, 'poker.draw': pokerDraw,
  'bj.start': bjStart, 'bj.zug': bjZug,
  slot5, los, kiste, rennen, wuerfel,
  'bus.start': busStart, 'bus.tipp': busTipp, 'bus.cash': busCash,
  'muenze.start': muenzeStart, 'muenze.wurf': muenzeWurf, 'muenze.cash': muenzeCash,
  'holdem.start': holdemStart, 'holdem.zug': holdemZug,
  sicbo: solo(GEMEINSAM.sicbo), keno: solo(GEMEINSAM.keno),
  'turm.start': turmStart, 'turm.auf': turmAuf, 'turm.cash': turmCash,
  'hilo.start': hiloStart, 'hilo.tipp': hiloTipp, 'hilo.cash': hiloCash,
  korb, 'ballon.pump': ballonPump, 'ballon.cash': ballonCash, tresor, greifer, murmel: solo(GEMEINSAM.murmel), craps, 'craps.weg': crapsWeg, bild, zeig, vulkan, megarad: solo(GEMEINSAM.megarad), battle, upgrade, angeln, darts, huetchen, bowling, pfand,
  'huhn.start': huhnStart, 'huhn.lauf': huhnLauf, 'huhn.cash': huhnCash,
  'elfer.start': elferStart, 'elfer.schuss': elferSchuss, 'elfer.cash': elferCash,
  aufgabe, geschenk, rad,
  'duell.neu': duellNeu, 'duell.weg': duellWeg, 'duell.haus': duellHaus, ruhe, lieb, 'stiche.weg': sticheWeg,
};
/** Geld, das gerade auf einem Tisch liegt. */
export const imSpiel = (p) =>
  (p.einlage || 0) + (p.mines?.bet || 0) + (p.crash?.bet || 0) + (p.poker?.bet || 0) + (p.bus?.bet || 0) + (p.muenze?.bet || 0) + (p.holdem?.bet || 0) + (p.turm?.bet || 0) + (p.huhn?.bet || 0) + (p.elfer?.bet || 0) + (p.ballon?.bet || 0) + (p.duell?.bet || 0) + (p.topf?.bet || 0) + (p.tisch?.bet || 0) + (p.flug?.bet || 0) + (p.raum?.bet || 0) + (p.derby?.bet || 0) + Object.values(p.gem || {}).reduce((a, x) => a + x.bet, 0) + (p.hilo?.bet || 0) + Object.values(p.craps?.w || {}).reduce((a, x) => a + x, 0) + (p.bj ? bjGesetzt(p.bj) : 0);
