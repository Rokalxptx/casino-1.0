import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import { FLUG_PAUSE, FLUG_ZEIT } from '../src/flug.js';
import * as O from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T), c.neu('b', 'Ben', {}, T), c.neu('c', 'Cem', {}, T)]; };
const rein = (c, p, einsatz, auto = null, t = T) => c.spiele(p, 'flug.rein', { nr: c.flug.f.nr, einsatz, auto }, t);

test('Crash für alle: eine Rakete, jeder springt für sich', () => {
  const [c, a, b, d] = neu(); rein(c, a, 100_00); rein(c, b, 200_00, 2, T + 3000); rein(c, d, 300_00, 50, T + 4000);
  assert.equal(vermoegen(b), O.START); assert.throws(() => rein(c, a, 100_00), /schon drin/); assert.equal(c.naechste(), T + FLUG_ZEIT);
  const t0 = T + FLUG_ZEIT; c.pruefe(t0); assert.equal(c.flug.f.t0, t0); c.flug.f.punkt = 5; assert.ok(!JSON.stringify(c.flug.sicht(t0)).includes('punkt'));
  assert.throws(() => c.spiele(a, 'flug.weg', {}, t0), /Luke/); assert.throws(() => rein(c, a, 1_00, null, t0), /schon weg/);
  assert.equal(Math.round(c.naechste()), Math.round(t0 + O.crashMs(2)));
  const { result: r } = c.spiele(a, 'flug.raus', { nr: 1 }, t0 + O.crashMs(3)); assert.ok(Math.abs(r.mult - 3) < 1e-6); assert.ok(Math.abs(r.zurueck - 300_00) <= 1); assert.equal(a.bal, O.START - 100_00 + r.zurueck);
  assert.equal(b.bal, O.START + 200_00); assert.deepEqual(c.flug.f.raus.map((x) => x.id), ['b', 'a']); assert.deepEqual(c.runden.map((x) => x.art), ['flugStart', 'flugRaus', 'flugRaus']); assert.ok(c.runden[1].mein.b && !c.runden[2].mein.a);
  assert.throws(() => c.spiele(a, 'flug.raus', { nr: 1 }, t0 + O.crashMs(4)), /Zu spät/);
  assert.throws(() => c.spiele(d, 'flug.raus', { nr: 1 }, t0 + O.crashMs(5) + 1), /Zu spät/);
  assert.equal(d.bal, O.START - 300_00); assert.equal(vermoegen(d), d.bal); const e = c.runden.at(-1); assert.equal(e.art, 'flugRunde'); assert.equal(e.runde.punkt, 5); assert.equal(e.mein.c.netto, -300_00);
  assert.equal(c.flug.f.nr, 2); assert.deepEqual(c.flug.f.letzte, [5]); assert.equal(c.naechste(), Infinity);
});
test('Crash für alle: aussteigen vor dem Start, sofort starten, Pause, falsche Eingaben, Löschen', () => {
  const [c, a, b] = neu(); rein(c, a, 100_00); c.spiele(a, 'flug.weg', {}, T); assert.equal(a.bal, O.START); assert.equal(c.flug.f.start, null);
  for (const x of [0, 99, 1.5, '100', 1e12]) assert.throws(() => rein(c, a, x)); for (const x of [0.4, 1e5, 'x']) assert.throws(() => rein(c, a, 100, x)); assert.throws(() => c.spiele(a, 'flug.rein', { nr: 9, einsatz: 100 }, T)); assert.equal(a.bal, O.START); assert.ok(!a.flug);
  rein(c, a, 100_00); rein(c, b, 100_00); c.spiele(a, 'flug.bereit', {}, T); assert.equal(c.flug.f.t0, null); c.spiele(b, 'flug.bereit', {}, T); assert.equal(c.flug.f.t0, T); c.flug.f.punkt = 0.6;
  const t = T + 5000; c.pruefe(t); assert.equal(c.flug.f.t0, null); assert.equal(a.bal + b.bal, 2 * O.START - 200_00);
  rein(c, a, 100_00, null, t); assert.equal(c.flug.f.start, t + FLUG_PAUSE + FLUG_ZEIT); assert.throws(() => c.spiele(a, 'flug.bereit', {}, t + 10), /rauchen/);
  c.entferne('a'); assert.equal(c.flug.f.start, null); assert.equal(c.naechste(), Infinity);
});
test('Crash für alle ist ab 1,25× fair, auch mit Auto-Ausstieg', () => {
  const [c, a] = neu(); let ein = 0, aus = 0, t = T; a.bal = 1e12;
  for (let i = 0; i < 6000; i++) { rein(c, a, 100_00, 2, t); t += FLUG_ZEIT + FLUG_PAUSE; c.pruefe(t); t += 70_000; c.pruefe(t); const r = c.runden.splice(0).map((x) => x.mein.a).find(Boolean); ein += r.gesetzt; aus += r.zurueck; }
  assert.ok(Math.abs(aus / ein - 1) < 0.06, aus / ein);
});
