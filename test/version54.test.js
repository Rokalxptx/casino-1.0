import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import { DERBY_LAUF, DERBY_ZEIT } from '../src/derby.js';
import * as O from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T), c.neu('b', 'Ben', {}, T)]; };
const rein = (c, p, pferd, t = T, einsatz = 100_00) => c.spiele(p, 'derby.rein', { nr: c.derby.d.nr, einsatz, pferd }, t);
test('Rennen für alle: ein Einlauf, richtige Quoten, Pause danach', () => {
  const [c, a, b] = neu(); rein(c, a, 0); rein(c, b, 5, T + 3000); assert.equal(vermoegen(a), O.START); assert.equal(c.naechste(), T + DERBY_ZEIT);
  assert.throws(() => rein(c, a, 1), /steht schon/); c.pruefe(T + DERBY_ZEIT); const [{ art, runde, mein }] = c.runden; assert.equal(art, 'derbyRunde'); assert.deepEqual([...runde.platz].sort(), [0, 1, 2, 3, 4, 5]); assert.ok(Number.isInteger(runde.samen));
  for (const [p, r, i] of [[a, mein.a, 0], [b, mein.b, 5]]) { assert.deepEqual(r.platz, runde.platz); assert.equal(p.bal, O.START - 100_00 + r.zurueck); if (runde.platz[0] !== i) assert.equal(r.zurueck, 0); else assert.ok(Math.abs(r.zurueck - 1e6 / O.PFERDE[i][1]) <= 1); }
  const t = T + DERBY_ZEIT + 1000; assert.throws(() => c.spiele(a, 'derby.rein', { nr: 1, einsatz: 100, pferd: 0 }, t), /laufen schon/); rein(c, a, 2, t); assert.equal(c.derby.d.ende, T + DERBY_ZEIT + DERBY_LAUF + DERBY_ZEIT); assert.throws(() => c.spiele(a, 'derby.bereit', {}, t), /Bahn/);
});
test('Rennen für alle: zurückziehen, sofort starten, falsche Eingaben, Löschen', () => {
  const [c, a, b] = neu(); for (const x of [-1, 6, 1.5, '0', undefined]) assert.throws(() => rein(c, a, x)); for (const x of [0, 99, 1.5, 1e12]) assert.throws(() => rein(c, a, 0, T, x)); assert.equal(a.bal, O.START); assert.ok(!a.derby);
  rein(c, a, 0); c.spiele(a, 'derby.weg', {}, T); assert.equal(a.bal, O.START); assert.equal(c.derby.d.ende, null); rein(c, a, 0); rein(c, b, 1); c.spiele(a, 'derby.bereit', {}, T); assert.equal(c.runden.length, 0); c.spiele(b, 'derby.bereit', {}, T); assert.equal(c.runden.length, 1);
  rein(c, a, 0, T + 20_000); c.entferne('a'); assert.equal(c.derby.d.ende, null);
});
test('Rennen für alle ist auf jedem Pferd fair', () => {
  const [c, a, b] = neu(); a.bal = b.bal = 1e13; let t = T; const ein = [0, 0], aus = [0, 0];
  for (let i = 0; i < 6000; i++) { rein(c, a, 0, t); rein(c, b, 3, t); t += 60_000; c.pruefe(t); const { mein } = c.runden.pop(); for (const [k, r] of [mein.a, mein.b].entries()) { ein[k] += r.gesetzt; aus[k] += r.zurueck; } }
  assert.ok(Math.abs(aus[0] / ein[0] - 1) < 0.1, aus[0] / ein[0]); assert.ok(Math.abs(aus[1] / ein[1] - 1) < 0.16, aus[1] / ein[1]);
});
