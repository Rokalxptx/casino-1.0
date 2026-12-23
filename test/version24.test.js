import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';
import { FISCHE } from '../public/fische.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
test('Nachtangeln: jeder Köder zahlt über 1.000 Würfe etwas mehr als 1.000 Einsätze', () => {
  for (const [k, { n, q }] of Object.entries(O.KOEDER)) { assert.equal(n.reduce((a, b) => a + b), 1000); assert.equal(n.reduce((a, x, i) => a + x * q[i], 0), { wurm: 10_450, blinker: 10_290, dynamit: 10_350 }[k]); }
  const [c, p] = neu();
  for (const [k, { n }] of Object.entries(O.KOEDER)) {
    const z = [0, 0, 0, 0, 0];
    for (let i = 0; i < 8000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'angeln', { einsatz: 1000, koeder: k }, T); z[r.stufe]++; assert.equal(r.fisch >> 2, r.stufe); assert.ok(r.g >= FISCHE[r.fisch][1] && r.g <= FISCHE[r.fisch][2]); assert.equal(r.zurueck, 100 * O.KOEDER[k].q[r.stufe]); }
    z.forEach((x, i) => assert.ok(Math.abs(x / 8000 - n[i] / 1000) < 0.025, `${k} ${i}: ${x}`));
  }
  assert.equal(Object.values(p.fische).reduce((a, f) => a + f.n, 0), 24000); assert.equal(FISCHE.length, 20);
  for (const k of ['__proto__', 'x', null, {}]) assert.throws(() => c.spiele(p, 'angeln', { einsatz: 1000, koeder: k }, T));
});
test('Darts: jedes Ziel ist genau fair', () => {
  for (const { p, q } of Object.values(O.DARTS)) assert.equal(3 * (p - 1) ** 2 * q[1] + 3 * (p - 1) * q[2] + q[3], 10 * p ** 3);
  const [c, p] = neu();
  for (const [k, z] of Object.entries(O.DARTS)) { let t = 0; for (let i = 0; i < 6000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'darts', { einsatz: 1000, ziel: k }, T); t += r.n; assert.equal(r.zurueck, z.q[r.n] * 100); } assert.ok(Math.abs(t / 18000 - 1 / z.p) < 0.015); }
  assert.throws(() => c.spiele(p, 'darts', { einsatz: 1000, ziel: 'constructor' }, T));
});
