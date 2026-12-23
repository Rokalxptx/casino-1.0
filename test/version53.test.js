import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';

const T = Date.parse('2026-12-23T12:00:00Z');
test('Lieblingsskin: der teuerste von allein, sonst der gewählte, nie ein fremder', () => {
  const m = {}, c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }), a = c.neu('a', 'Anna', {}, T), b = c.neu('b', 'Ben', {}, T);
  assert.equal(c.sicht(a, T).zeig, ''); a.skins = { 'hinterhof-0': { n: 1, z: 0.4, t: T }, 'olymp-3': { n: 1, z: 0.1, t: T } }; assert.equal(c.sicht(a, T).zeig, 'olymp-3');
  for (const k of ['olymp-9', '', null, 'toString', '__proto__']) assert.throws(() => c.spiele(a, 'zeig', { k }, T));
  c.spiele(a, 'zeig', { k: 'hinterhof-0' }, T); assert.equal(c.tafel(T).jetzt.find((p) => p.id === 'a').zeig, 'hinterhof-0'); const v = c.vitrine('a', b); assert.deepEqual([v.zeig, v.z, v.vorn], ['hinterhof-0', 0.4, ['olymp-3']]); assert.equal(c.vitrine('b', a).zeig, '');
});
test('Erfolge für Battle gegen Spieler und die Rakete für alle', async () => {
  const { ERFOLGE } = await import('../public/erfolge.js'), p = { skins: {}, stats: {} }, b = { fertig: true, spiel: 'battle', gesetzt: 1, zurueck: 5, leute: [{ name: 'A' }, { name: 'B' }] };
  assert.ok(ERFOLGE.battleecht.pruefe(p, b)); assert.ok(!ERFOLGE.battleecht.pruefe(p, { ...b, leute: [{ name: 'A' }, null] })); assert.ok(!ERFOLGE.battleecht.pruefe(p, { ...b, leute: undefined })); assert.ok(!ERFOLGE.battleecht.pruefe(p, { ...b, zurueck: 0 }));
  assert.ok(ERFOLGE.rakete3.pruefe(p, { spiel: 'crash', alle: true, mult: 3.2 })); assert.ok(!ERFOLGE.rakete3.pruefe(p, { spiel: 'crash', mult: 9 }));
});
test('Zurufe: nur feste Sprüche, nur an gemeinsamen Tischen, mit Pause', () => {
  const m = {}, c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }), a = c.neu('a', 'Anna', {}, T), rufe = (d, t = T) => c.spiele(a, 'zuruf', d, t);
  assert.deepEqual(rufe({ i: 0, wo: 'crash' }).ruf, { id: 'a', name: 'Anna', bild: a.bild, i: 0, wo: 'crash' }); assert.throws(() => rufe({ i: 1, wo: 'crash' }, T + 1000), /Luft/); rufe({ i: 1, wo: 'battle' }, T + 2500);
  for (const d of [{ i: 99, wo: 'crash' }, { i: -1, wo: 'crash' }, { i: '0', wo: 'crash' }, { i: 0, wo: 'mines' }, { i: 0 }, {}]) assert.throws(() => rufe(d, T + 9e3));
});
