import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';
import { LOHN, aufgaben } from '../public/aufgaben.js';

const speicher = () => { const m = new Map(), s = new Map(); return { players: () => [...s.values()], save: (p) => s.set(p.id, structuredClone(p)), remove: (id) => s.delete(id), get: (k) => m.get(k), set: (k, v) => m.set(k, structuredClone(v)) }; };
const T = Date.parse('2026-12-23T10:00:00Z'), TAG = 864e5;
const neu = () => { const c = new Casino(speicher()); return [c, c.neu('a', 'Anna', {}, T)]; };

test('Elfmeter: fair in jeder Liga, Ablauf stimmt', () => {
  for (const [l, d] of Object.entries(O.ELFER)) for (let n = 1; n <= O.ELFER_TORE; n++) { const [a, b] = O.elferPays(l, n); assert.equal(a * BigInt(5 - d) ** BigInt(n), b * 5n ** BigInt(n)); }
  for (const [l, d] of Object.entries(O.ELFER)) {
    const [c, p] = neu(); p.bal = 1e10; let drin = 0; const N = 6000;
    for (let i = 0; i < N; i++) {
      const vor = p.bal; c.spiele(p, 'elfer.start', { einsatz: 1000, liga: l }, T);
      const { result: r } = c.spiele(p, 'elfer.schuss', { ecke: i % 5 }, T);
      assert.equal(new Set(r.deckt).size, d); assert.equal(!!r.gehalten, r.deckt.includes(i % 5));
      if (r.gehalten) assert.equal(p.bal, vor - 1000); else { drin++; assert.throws(() => c.spiele(p, 'elfer.start', { einsatz: 1000, liga: l }, T)); c.spiele(p, 'elfer.cash', {}, T); }
    }
    assert.ok(Math.abs(drin / N - (5 - d) / 5) < 0.03, `${l} ${drin / N}`);
  }
  const [c, p] = neu(); c.spiele(p, 'elfer.start', { einsatz: 1000, liga: 'wm' }, T);
  for (const ecke of [-1, 5, 1.5, '1', null, undefined]) assert.throws(() => c.spiele(p, 'elfer.schuss', { ecke }, T));
  assert.throws(() => c.spiele(p, 'elfer.cash', {}, T)); assert.throws(() => neu()[0].spiele(p, 'elfer.start', { einsatz: 1000, liga: 'toString' }, T));
});
test('Tagesaufgaben: zählen, einmal abholen, morgen neu', () => {
  const [c, p] = neu(); p.bal = 1e9;
  for (const i of [-1, 0, 1, 2, 3, 'x', null]) assert.throws(() => c.spiele(p, 'aufgabe', { i }, T));
  const l = aufgaben('2026-12-23'); assert.equal(l.length, 3);
  c.spiele(p, 'wuerfel', { einsatz: 100, chance: 50 }, T); p.aufgaben.n = l.map((a) => a.ziel);
  l.forEach((a, i) => { const vor = p.bal; c.spiele(p, 'aufgabe', { i }, T); assert.equal(p.bal, vor + LOHN[i]); assert.throws(() => c.spiele(p, 'aufgabe', { i }, T)); });
  assert.deepEqual(c.sicht(p, T + TAG).aufgaben, { tag: '2026-12-24', n: [0, 0, 0], geholt: [false, false, false], sah: [] });
  assert.throws(() => c.spiele(p, 'aufgabe', { i: 0 }, T + TAG));
});
test('Jede Aufgabe kommt vor und zählt nur passende Runden', () => {
  const alle = new Map(); for (let d = 0; d < 400; d++) for (const a of aufgaben(new Date(T + d * TAG).toISOString().slice(0, 10))) alle.set(a.text, a);
  assert.equal(alle.size, 22);
  for (const a of alle.values()) if (a.f) { const n = a.f({ spiel: a.spiel || 'x', netto: 100, gesetzt: 10, zurueck: 110, n: 2, ok: true, chance: 0.5 }) + a.f({ spiel: a.spiel || 'x', netto: -10, gesetzt: 10, zurueck: 0, n: 2 }); assert.ok(n >= 1 && Number.isInteger(n), a.text); if (a.spiel) assert.equal(a.f({ spiel: 'anders', netto: 9, gesetzt: 1, zurueck: 10 }), 0); }
});
test('Weihnachtsgeschenk: nur an den drei Tagen, einmal am Tag', () => {
  const [c, p] = neu(); assert.throws(() => c.spiele(p, 'geschenk', {}, T));
  for (const d of [1, 2, 3]) { assert.equal(c.sicht(p, T + d * TAG).geschenk, true); const vor = p.bal, { result: r } = c.spiele(p, 'geschenk', {}, T + d * TAG); assert.ok(r.plus > 0); assert.equal(p.bal, vor + r.plus); assert.equal(c.sicht(p, T + d * TAG).geschenk, false); assert.throws(() => c.spiele(p, 'geschenk', {}, T + d * TAG)); }
  assert.throws(() => c.spiele(p, 'geschenk', {}, T + 4 * TAG));
});
