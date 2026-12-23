import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';
import { ende } from '../src/spiele.js';

const T = Date.parse('2026-12-23T12:00:00Z'), M = O.MAX_BET;
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
const EINZEL = {
  slot: {}, slot5: {}, vulkan: {}, plinko: { risiko: 'hoch' }, baccarat: { auf: 'spieler' }, rennen: { pferd: 0 }, wuerfel: { chance: 50 }, keno: { tipps: [1, 2, 3] }, korb: { wo: Object.keys(O.KORB)[0] },
  angeln: { koeder: Object.keys(O.KOEDER)[0] }, darts: { ziel: Object.keys(O.DARTS)[0] }, huetchen: { n: 3, wahl: 0 }, greifer: { was: Object.keys(O.GREIFER)[0] }, tresor: { code: [1, 2, 3] },
  'mines.start': { minen: 12 }, 'crash.start': {}, 'poker.deal': {}, 'bj.start': {}, 'bus.start': {}, 'muenze.start': {}, 'holdem.start': {}, 'turm.start': { stufe: 'irre' }, 'hilo.start': {}, 'huhn.start': { stufe: 'irre' }, 'elfer.start': { liga: Object.keys(O.ELFER)[0] },
};
test('100 Millionen gehen in jedem Spiel, ein Cent mehr nicht', () => {
  assert.equal(M, 1e10);
  for (const [k, d] of Object.entries(EINZEL)) {
    const [c, a] = neu(); a.bal = 1e12;
    assert.throws(() => c.spiele(a, k, { ...d, einsatz: M + 1 }, T), /100\.000\.000/, k); assert.equal(a.bal, 1e12, k);
    c.spiele(a, k, { ...d, einsatz: M }, T); assert.ok(Number.isSafeInteger(a.bal), k); assert.ok(a.bal >= 1e12 - M, k);
  }
  for (const [k, w] of [['roulette', 'rot'], ['sicbo', Object.keys(O.SICBO)[0]], ['craps', 'pass'], ['megarad', String(O.MEGA_QUOTEN[0])]]) {
    const [c, a] = neu(); a.bal = 1e12; assert.throws(() => c.spiele(a, k, { wetten: { [w]: (k === 'roulette' ? O.MAX_ROULETTE : M) + 1 } }, T), undefined, k); c.spiele(a, k, { wetten: { [w]: M } }, T); assert.ok(a.bal >= 1e12 - M, k);
  }
});
test('Mitgehen beim Höchsteinsatz', () => {
  const [c, a] = neu(); a.bal = 1e12;
  for (let i = 0; i < 50; i++) { const vor = a.bal; c.spiele(a, 'holdem.start', { einsatz: M }, T); const { result: r } = c.spiele(a, 'holdem.zug', { zug: 'mit' }, T); assert.equal(r.gesetzt, 3 * M); assert.equal(a.bal, vor + r.netto); }
});
test('Riesengewinne bleiben centgenau und enden bei der Höchstgrenze', () => {
  const [, a] = neu(); a.bal = 0;
  assert.equal(ende(a, 'mines', M, 5.2e16).zurueck, O.MAX_GEWINN); assert.equal(a.bal, O.MAX_GEWINN);
  ende(a, 'mines', M, 5e15); assert.equal(a.bal, O.MAX_BAL); assert.ok(Number.isSafeInteger(a.bal));
});
