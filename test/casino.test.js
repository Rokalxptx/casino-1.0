import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen, crashEnde } from '../src/casino.js';
import { mitternacht, montag, tag } from '../src/zeit.js';
import * as O from '../public/odds.js';
import { anteil, randUnit } from '../src/rng.js';

const speicher = () => {
  const m = new Map(), s = new Map();
  return { players: () => [...s.values()], save: (p) => s.set(p.id, structuredClone(p)), remove: (id) => s.delete(id), get: (k) => m.get(k), set: (k, v) => m.set(k, structuredClone(v)) };
};
const T = Date.parse('2026-12-23T10:00:00Z');
const neu = () => { const c = new Casino(speicher()); return [c, c.neu('a', 'Anna', {}, T)]; };

test('Start mit 10.000 €, niemand bekommt dabei Rechte', () => {
  const [c, p] = neu();
  assert.equal(p.bal, 1_000_000);
  assert.ok(!p.chef && !p.admin);
  assert.ok(!c.neu('b', 'Max', {}, T).admin);
});

test('Glücksrad: 3x pro Tag, neu ab 0 Uhr deutscher Zeit, unabhängig vom Kontostand', () => {
  const [c, p] = neu();
  p.bal = 10_000_000;
  for (let i = 0; i < 3; i++) c.spiele(p, 'rad', {}, T);
  assert.throws(() => c.spiele(p, 'rad', {}, T), /0 Uhr/);
  const nacht = mitternacht('2026-12-24');
  assert.equal(new Date(nacht).toISOString(), '2026-12-23T23:00:00.000Z');
  assert.throws(() => c.spiele(p, 'rad', {}, nacht - 1), /0 Uhr/);
  c.spiele(p, 'rad', {}, nacht);
  assert.equal(c.sicht(p, nacht).rad.rest, 2);
});

test('Zeitumstellung: Mitternacht stimmt im Sommer und an Umstellungstagen', () => {
  assert.equal(new Date(mitternacht('2027-07-01')).toISOString(), '2027-06-30T22:00:00.000Z');
  assert.equal(new Date(mitternacht('2027-03-28')).toISOString(), '2027-03-27T23:00:00.000Z');
  assert.equal(new Date(mitternacht('2027-03-29')).toISOString(), '2027-03-28T22:00:00.000Z');
  assert.equal(tag(mitternacht('2027-10-31')), '2027-10-31');
  assert.equal(montag('2026-12-27'), '2026-12-21');
});

test('Tages- und Wochenstand werden festgehalten, auch nach Pausen', () => {
  const [c, p] = neu();
  p.bal = 1_500_000;
  const t = c.tafel(Date.parse('2026-12-29T10:00:00Z')); // Dienstag der Folgewoche
  assert.deepEqual(t.tage.map((x) => x.tag), ['2026-12-28', '2026-12-27', '2026-12-26', '2026-12-25', '2026-12-24', '2026-12-23']);
  assert.equal(t.wochen.length, 1);
  assert.equal(t.wochen[0].montag, '2026-12-21');
  assert.equal(t.wochen[0].liste[0].plus, 500_000);
  assert.equal(t.woche[0].v, 0);
});

test('Ungültige Einsätze werden abgelehnt und kosten nichts', () => {
  const [c, p] = neu();
  for (const e of [0, -100, 1.5, NaN, '500', null, 1_000_001, Infinity]) {
    assert.throws(() => c.spiele(p, 'slot', { einsatz: e }, T));
    assert.throws(() => c.spiele(p, 'roulette', { wetten: { rot: e } }, T));
  }
  assert.throws(() => c.spiele(p, 'roulette', { wetten: { rot: 100, constructor: 100 } }, T));
  assert.throws(() => c.spiele(p, 'constructor', {}, T));
  assert.throws(() => c.spiele(p, 'plinko', { einsatz: 100, risiko: 'toString' }, T));
  assert.equal(p.bal, 1_000_000);
});

test('Verdecktes bleibt verdeckt', () => {
  const [c, p] = neu();
  c.spiele(p, 'mines.start', { einsatz: 100, minen: 5 }, T);
  c.spiele(p, 'crash.start', { einsatz: 100 }, T);
  p.crash.punkt = 50;
  while (!p.bj) c.spiele(p, 'bj.start', { einsatz: 100 }, T);
  c.spiele(p, 'poker.deal', { einsatz: 100 }, T);
  const s = c.sicht(p, T);
  assert.equal(s.mines.lage, undefined);
  assert.equal(s.crash.punkt, undefined);
  assert.equal(s.bj.D.length, 1);
  assert.equal(s.bj.used, undefined);
  assert.equal(s.poker.karten.length, 5);
  assert.equal(s.hash, undefined);
});

test('Crash: zu später Ausstieg verliert, Auto-Ausstieg zahlt', () => {
  const [c, p] = neu();
  c.spiele(p, 'crash.start', { einsatz: 10_000 }, T);
  p.crash.punkt = 2;
  const spaet = crashEnde(p.crash) + 1;
  assert.equal(c.spiele(p, 'crash.cash', {}, spaet).result.zurueck, 0);
  c.spiele(p, 'crash.start', { einsatz: 10_000, auto: 3 }, T);
  p.crash.punkt = 3.5;
  assert.equal(c.sicht(p, crashEnde(p.crash)).crash, null);
  assert.equal(p.crashLetzte.zurueck, 30_000);
});

test('Geld geht nie verloren: Kontobewegung = Netto jeder Runde', () => {
  const [c, p] = neu();
  p.bal = 1e11;
  const probe = (a, d) => { const v = vermoegen(p), r = c.spiele(p, a, d, T).result; if (r.fertig) assert.equal(p.bal - v, r.netto); else assert.equal(vermoegen(p), v); return r; };
  for (let i = 0; i < 3000; i++) {
    probe('roulette', { wetten: { rot: 777, n7: 333, d1: 100 } });
    probe('slot', { einsatz: 500 });
    probe('plinko', { einsatz: 333, risiko: 'hoch' });
    probe('baccarat', { einsatz: 999, auf: ['spieler', 'bank', 'gleich'][i % 3] });
    probe('mines.start', { einsatz: 777, minen: 3 });
    for (let f = 0; p.mines && f < 4; f++) probe('mines.auf', { feld: f });
    if (p.mines) probe('mines.cash', {});
    probe('slot5', { einsatz: 777 });
    const l = probe('los', { los: Object.keys(O.LOSE)[i % 12] });
    assert.equal(losWert(l), l.treffer, l.los);
    assert.equal(l.zurueck, l.treffer);
    probe('kiste', { kiste: ['hinterhof', 'neon', 'tresor', 'drachen'][i % 4] });
    assert.equal(new Set(probe('rennen', { einsatz: 777, pferd: i % 6 }).platz).size, 6);
    probe('wuerfel', { einsatz: 777, chance: 1 + (i % 95), hoch: i % 2 === 0 });
    probe('bus.start', { einsatz: 777 });
    while (p.bus) {
      const n = p.bus.k.length, t = O.BUS[n].find((x) => O.busChance(x, p.bus.k)[0] > 0);
      if (n === 3 && i % 2) probe('bus.cash', {}); else probe('bus.tipp', { tipp: t });
    }
    probe('muenze.start', { einsatz: 777 });
    while (p.muenze) if (p.muenze.n === 3) probe('muenze.cash', {}); else probe('muenze.wurf', { seite: 'kopf' });
    probe('poker.deal', { einsatz: 100 }); probe('poker.draw', { halten: [0, 1] });
    probe('bj.start', { einsatz: 500 });
    while (p.bj) {
      const d = c.sicht(p, T).bj.darf;
      probe('bj.zug', { zug: d.teilen ? 'teilen' : d.doppeln && i % 3 === 0 ? 'doppeln' : O.bjSumme(p.bj.H[p.bj.i].k).s < 16 ? 'karte' : 'halten' });
    }
  }
});

/** Liest ein Los so, wie es ein Mensch tut: nur nach dem, was draufsteht. */
function losWert({ los, felder, glueck, mal = 1 }) {
  const { art, plan, preis } = O.LOSE[los];
  assert.equal(felder.length, 9);
  if (glueck) { assert.equal(new Set(felder.map((f) => f.z)).size, 9); return mal * felder.reduce((s, f) => s + (glueck.includes(f.z) ? f.c : 0), 0); }
  const dreier = [...new Set(felder)].filter((x) => felder.filter((y) => y === x).length >= 3);
  assert.ok(dreier.length < 2);
  return !dreier.length ? 0 : art === 'symbol' ? plan[dreier[0]][0] * preis : mal * dreier[0];
}

test('Cent-Bruchteile werden fair ausgelost', () => {
  let s = 0; const n = 200_000;
  for (let i = 0; i < n; i++) s += anteil(100, 37, 18);
  assert.ok(Math.abs(s / n - 3700 / 18) < 0.01);
  for (let i = 0; i < 1000; i++) { const u = randUnit(); assert.ok(u > 0 && u <= 1); }
});

test('Pokerhände', () => {
  const k = (s) => s.split(' ').map((x) => '23456789TJQKA'.indexOf(x[0]) + 13 * 'cdhs'.indexOf(x[1]));
  const f = { 'Ts Js Qs Ks As': 'royal', 'As 2s 3s 4s 5s': 'sflush', '9d 9h 9s 9c 2c': 'vier', '9d 9h 9s 2d 2c': 'full', '2s 5s 9s Js Ks': 'flush', '2c 3d 4h 5s 6s': 'strasse', 'As 2d 3d 4d 5d': 'strasse', '9d 9h 9s 3d 2c': 'drei', '9d 9h 3s 3d 2c': 'zweipaar', 'Jd Jh 3s 4d 2c': 'paar', 'Td Th 3s 4d 2c': null, 'Qs Ks As 2s 3d': null };
  for (const [h, soll] of Object.entries(f)) assert.equal(O.pokerHand(k(h)), soll, h);
});

test('Häufigkeiten im Spiel passen zu den Chancen (Simulation)', () => {
  const [c, p] = neu();
  p.bal = 1e14;
  const n = 40_000, quote = (a, d, ok) => { let t = 0; for (let i = 0; i < n; i++) if (ok(c.spiele(p, a, d, T).result)) t++; return t / n; };
  const nah = (ist, soll, was) => assert.ok(Math.abs(ist - soll) < 5 * Math.sqrt((soll * (1 - soll)) / n), `${was}: ${ist} statt ${soll}`);
  nah(quote('rennen', { einsatz: 100, pferd: 4 }, (r) => r.platz[0] === 4), 0.09, 'Pferd');
  nah(quote('wuerfel', { einsatz: 100, chance: 20, hoch: true }, (r) => r.ok), 0.2, 'Würfel');
  nah(quote('los', { los: 'klee' }, (r) => r.treffer), O.LOSE.klee.plan.reduce((s, [, n]) => s + n, 0) / 1e6, 'Los');
  nah(quote('kiste', { kiste: 'neon' }, (r) => O.KISTE_STUFE[r.ding] === 1), 0.1598, 'Kiste');
  nah(quote('roulette', { wetten: { n0: 100 } }, (r) => r.zahl === 0), 1 / 37, 'Zero');
});
