import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import * as O from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, ...['Anna', 'Ben', 'Cem', 'Dora'].map((n) => { const p = c.neu(n[0].toLowerCase(), n, {}, T); p.bal = 1_000_000_00; return p; })]; };
const K = ['hinterhof', 'hinterhof'], PREIS = 2 * O.KISTEN.hinterhof.preis;

test('Battle gegen Spieler: aufmachen, mitmachen, beim letzten Platz geht es los', () => {
  const [c, a, b, d] = neu(); assert.ok(c.spiele(a, 'raum.neu', { kisten: K, plaetze: 3 }, T).laut);
  assert.equal(a.bal, 1_000_000_00 - PREIS); assert.equal(vermoegen(a), 1_000_000_00);
  const [r] = c.sicht(b, T).raeume; assert.deepEqual([r.von, r.plaetze, r.bet, r.e.length], ['a', 3, PREIS, 1]);
  assert.throws(() => c.spiele(b, 'raum.rein', { wer: 'a', t: T + 1 }, T), /Zu spät/); assert.throws(() => c.spiele(a, 'raum.rein', { wer: 'a', t: T }, T), /schon/); assert.throws(() => c.spiele(b, 'raum.bots', {}, T));
  c.spiele(b, 'raum.rein', { wer: 'a', t: T }, T); const { result: x } = c.spiele(d, 'raum.rein', { wer: 'a', t: T }, T + 1);
  const [{ art, mein }] = c.runden; assert.equal(art, 'raumZug'); assert.deepEqual(Object.keys(mein), ['a', 'b']); const alle = [mein.a, mein.b, x];
  assert.deepEqual(alle.map((r) => r.leute[0].name), ['Anna', 'Ben', 'Cem']); assert.deepEqual(alle.map((r) => r.leute[r.sieger].name).filter((n, i, l) => n !== l[0]), []);
  assert.equal(alle.filter((r) => r.sieger === 0).length, 1); assert.equal(alle.reduce((s, r) => s + r.zurueck, 0), x.topf);
  for (const r of alle) { assert.equal(r.summen[0], r.zuege[0].reduce((s, [i], j) => s + O.kistenWert(K[j], i), 0)); assert.equal(r.skins.length, r.sieger ? 0 : 6); }
  assert.equal(a.bal + b.bal + d.bal, 3_000_000_00 - 3 * PREIS + x.topf); assert.equal(c.sicht(a, T).raeume.length, 0); assert.ok([a, b, d].every((p) => !p.raum && p.stats.battle.n === 1));
  assert.equal([a, b, d].reduce((s, p) => s + Object.values(p.bilanz || {}).reduce((q, z) => q + z.s, 0), 0), 2);
});
test('Battle gegen Spieler: zurückziehen, verlassen, Bots, Löschen, falsche Eingaben', () => {
  const [c, a, b, d] = neu();
  for (const x of [{ kisten: [], plaetze: 2 }, { kisten: ['toString'], plaetze: 2 }, { kisten: Array(7).fill('hinterhof'), plaetze: 2 }, { kisten: K, plaetze: 1 }, { kisten: K, plaetze: 5 }, { kisten: 'hinterhof', plaetze: 2 }]) assert.throws(() => c.spiele(a, 'raum.neu', x, T));
  assert.throws(() => c.spiele(a, 'raum.weg', {}, T)); assert.throws(() => c.spiele(b, 'raum.rein', { wer: 'zz', t: 0 }, T)); assert.equal(a.bal, 1_000_000_00);
  c.spiele(a, 'raum.neu', { kisten: K, plaetze: 4 }, T); c.spiele(b, 'raum.rein', { wer: 'a', t: T }, T); c.spiele(b, 'raum.weg', {}, T); assert.equal(b.bal, 1_000_000_00); assert.equal(c.raum.sicht()[0].e.length, 1);
  c.spiele(b, 'raum.rein', { wer: 'a', t: T }, T); c.spiele(a, 'raum.weg', {}, T); assert.equal(c.arena.anstoss.get('b'), 'ich'); assert.ok(!a.raum && !b.raum && a.bal === 1_000_000_00 && b.bal === 1_000_000_00);
  c.spiele(a, 'raum.neu', { kisten: K, plaetze: 4, verrueckt: true }, T); c.spiele(b, 'raum.rein', { wer: 'a', t: T }, T); const { result: r } = c.spiele(a, 'raum.bots', {}, T);
  assert.deepEqual(r.leute.map((x) => x?.name), ['Anna', 'Ben', undefined, undefined]); assert.equal(r.summen[r.sieger], Math.min(...r.summen)); assert.equal(c.runden[0].mein.b.leute[0].name, 'Ben'); assert.equal(c.runden[0].mein.b.leute[3].name, 'Anna');
  const vor = b.bal; c.spiele(d, 'raum.neu', { kisten: K, plaetze: 3 }, T); c.spiele(b, 'raum.rein', { wer: 'c', t: T }, T); c.entferne('c'); assert.equal(b.bal, vor); assert.ok(!b.raum);
});
test('Battle gegen Spieler ist fair', () => {
  const [c, a, b] = neu(); let n = 0; a.bal = b.bal = 1e13;
  for (let i = 0; i < 4000; i++) { c.spiele(a, 'raum.neu', { kisten: ['hinterhof'], plaetze: 2 }, T); if (c.spiele(b, 'raum.rein', { wer: 'a', t: T }, T).result.sieger === 0) n++; c.runden.length = 0; }
  assert.ok(Math.abs(n / 4000 - 0.5) < 0.04, n / 4000);
});
