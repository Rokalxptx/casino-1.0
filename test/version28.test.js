import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
test('Bowling: jeder Stil zahlt über 1.000 Runden genau 1.000 Einsätze', () => {
  const [c, p] = neu();
  for (const [stil, { n, q }] of Object.entries(O.BOWLING)) {
    assert.equal(n.reduce((a, b) => a + b), 1000); assert.equal(n.reduce((a, x, i) => a + x * q[i], 0), 10_000);
    const z = [0, 0, 0, 0, 0];
    for (let i = 0; i < 6000; i++) {
      p.bal = 1e9; const { result: r } = c.spiele(p, 'bowling', { einsatz: 1000, stil }, T); z[r.art]++;
      assert.equal(r.zurueck, 100 * q[r.art]); const s = r.wurf.reduce((a, b) => a + b);
      assert.ok(r.wurf.every((x) => x >= 0 && x <= 10) && (r.art < 4 ? s === [10, 10, 9, 8][r.art] : s <= 7) && (r.art === 1 ? r.wurf[0] < 10 : true), JSON.stringify(r));
    }
    z.forEach((x, i) => assert.ok(Math.abs(x / 6000 - n[i] / 1000) < 0.03));
  }
  for (const stil of ['constructor', null, 'x']) assert.throws(() => c.spiele(p, 'bowling', { einsatz: 1000, stil }, T));
});
test('Hütchenspiel: Chance 1 zu n, Quote n', () => {
  const [c, p] = neu();
  for (const n of O.HUETCHEN) { let t = 0; for (let i = 0; i < 6000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'huetchen', { einsatz: 1000, n, wahl: i % n }, T); t += r.ok; assert.equal(r.zurueck, r.ok ? 1000 * n : 0); } assert.ok(Math.abs(t / 6000 - 1 / n) < 0.03); }
  for (const d of [{ n: 3, wahl: 3 }, { n: 2, wahl: 0 }, { n: 3, wahl: -1 }, { n: 3, wahl: 0.5 }, { n: 3 }]) assert.throws(() => c.spiele(p, 'huetchen', { einsatz: 1000, ...d }, T));
});
test('Lieblingsspiele: nur kurze Kürzel, ohne Doppelte', () => {
  const [c, p] = neu(), z = (l) => c.spiele(p, 'lieb', { l }, T);
  z(['turm', 'craps', 'turm']); assert.deepEqual(c.sicht(p, T).lieb, ['turm', 'craps']); z([]); assert.deepEqual(p.lieb, []);
  for (const l of [null, 'turm', ['<b>'], [5], Array(61).fill('turm')]) assert.throws(() => z(l));
});
