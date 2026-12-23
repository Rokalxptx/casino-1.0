import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import { lage, wahl } from '../public/sprueche.js';
import * as O from '../public/odds.js';
import { DINGE, KISTENFARBE } from '../public/dinge.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
test('Greifautomat: jede Quote ist genau der Kehrwert der Chance', () => {
  const [c, p] = neu();
  for (const [was, q] of Object.entries(O.GREIFER)) { let t = 0; for (let i = 0; i < 8000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'greifer', { einsatz: 1000, was }, T); t += r.ok; assert.equal(r.zurueck, r.ok ? 1000 * q : 0); } assert.ok(Math.abs(t / 8000 - 1 / q) < 0.025, was); }
  for (const was of ['constructor', null, 'x']) assert.throws(() => c.spiele(p, 'greifer', { einsatz: 1000, was }, T));
});
test('Murmelrennen: alle Murmeln gleich gut, Quote mal Chance ist 1', () => {
  const [c, p] = neu();
  for (const [art, [q, f]] of Object.entries(O.MURMELWETTE)) {
    assert.equal([0, 1, 2, 3, 4, 5].filter(f).length * q, 6); const n = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 6000; i++) { p.bal = 1e9; const wer = i % 6, { result: r } = c.spiele(p, 'murmel', { einsatz: 1000, wer, art }, T); assert.deepEqual([...r.ord].sort(), [0, 1, 2, 3, 4, 5]); assert.equal(r.zurueck, f(r.ord.indexOf(wer)) ? 1000 * q : 0); n[r.ord[0]]++; }
    n.forEach((x) => assert.ok(Math.abs(x / 6000 - 1 / 6) < 0.03));
  }
  for (const d of [{ wer: 6, art: 'sieg' }, { wer: 0, art: 'constructor' }, { wer: 1.5, art: 'sieg' }]) assert.throws(() => c.spiele(p, 'murmel', { einsatz: 1000, ...d }, T));
});
test('Vitrine zeigt anderen nur Zahlen zum Angeben', () => {
  const [c, p] = neu(); p.bal = 1e9;
  for (let i = 0; i < 12; i++) c.spiele(p, 'kiste', { kiste: 'hinterhof' }, T);
  for (let i = 0; i < 20; i++) c.spiele(p, 'murmel', { einsatz: 1000, wer: 0, art: 'sieg' }, T);
  const v = c.vitrine('a'); assert.equal(v.runden, 32); assert.equal(v.oft.s, 'murmel'); assert.ok(v.vorn.length && v.vorn.length <= 4 && v.skins >= v.vorn.length);
  assert.deepEqual(Object.keys(v).sort(), ['bilanz', 'erfolge', 'oft', 'pokale', 'runden', 'siege', 'skins', 'tief', 'top', 'vorn', 'w', 'z', 'zeig']); assert.equal(c.vitrine('fremd'), null);
});
test('Mehrere Kisten auf einmal: Preis, Wert und Skins stimmen', () => {
  const [c, p] = neu(), { preis, wert } = O.KISTEN.hinterhof;
  for (const n of O.KISTEN_AUFEINMAL) { p.bal = 1e9; const { result: r } = c.spiele(p, 'kiste', { kiste: 'hinterhof', n }, T); assert.equal(r.gesetzt, preis * n); assert.equal(r.funde.length, n); assert.equal(r.zurueck, r.funde.reduce((a, [i]) => a + (preis / 100) * wert[i], 0)); assert.equal(p.bal, 1e9 - r.gesetzt + r.zurueck); assert.equal(r.ding, Math.max(...r.funde.map(([i]) => i))); }
  for (const n of [0, 4, 6, -1, 1.5, '2', null]) if (n !== null) assert.throws(() => c.spiele(p, 'kiste', { kiste: 'hinterhof', n }, T));
});
test('Teure Kisten: Skins bis mehrere hundert Millionen, auch im Upgrader', () => {
  assert.equal(Object.keys(O.KISTEN).length * 11, 132); assert.deepEqual(Object.keys(O.KISTEN), Object.keys(DINGE)); assert.deepEqual(Object.keys(O.KISTEN), Object.keys(KISTENFARBE));
  assert.equal(O.kistenWert('unendlich', 10), 750_000_000_00); for (const l of Object.values(DINGE)) assert.equal(new Set(l.map(([n]) => n)).size, 11);
  const [c, p] = neu(), wert = O.kistenWert('unendlich', 10); let siege = 0;
  for (let i = 0; i < 400; i++) { p.bal = 1e12; const { result: r } = c.spiele(p, 'upgrade', { kiste: 'unendlich', ding: 10, einsatz: O.MAX_BET }, T); assert.ok(r.lage >= 0 && r.lage < 1 && r.ok === r.lage < r.chance); assert.equal(r.zurueck, r.ok ? wert : 0); siege += r.ok; }
  assert.ok(siege > 25 && siege < 90, `${siege} von 400 bei 13,3 %`); assert.ok(p.erfolge.luxus && p.erfolge.wahnwert);
  p.bal = 1e12; const { result: b } = c.spiele(p, 'battle', { kisten: Array(6).fill('unendlich'), gegner: 3 }, T); assert.ok(Number.isSafeInteger(b.topf) && Number.isSafeInteger(p.bal));
});
test('Croupier erkennt besondere Lagen', () => {
  const r = (netto, gesetzt) => ({ netto, gesetzt });
  assert.equal(lage(r(1000_00, 1000_00), null, 1000_00, 12), 'allin'); assert.equal(lage(r(10_00, 10_00), { netto: -1, gesetzt: 1, serie: 6 }, 5000_00, 12), 'endlich');
  assert.equal(lage(r(-400_00, 400_00), { netto: -200_00, gesetzt: 200_00, serie: 1 }, 9000_00, 12), 'jagd'); assert.equal(lage(r(-1_00, 1_00), null, 9000_00, 12), 'geizig');
  assert.equal(lage(r(-100_00, 100_00), null, 9000_00, 12), null); assert.equal(lage(r(0, 100_00), null, 9000_00, 2), null);
  for (const l of ['nacht', 'geizig', 'jagd', 'endlich', 'allin']) assert.ok(wahl(l, { e: '1 €' }) && !/\{/.test(wahl(l, { e: '1 €' })));
});
