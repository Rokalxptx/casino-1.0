import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';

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
  assert.deepEqual(Object.keys(v).sort(), ['erfolge', 'oft', 'runden', 'skins', 'tief', 'top', 'vorn']); assert.equal(c.vitrine('fremd'), null);
});
