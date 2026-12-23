import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';

const T = Date.parse('2026-12-23T12:00:00Z');
function haus() {
  const doc = {}, meta = {};
  const c = new Casino({ players: () => [], save: (p) => { doc[p.id] = structuredClone(p); }, remove: (id) => { delete doc[id]; }, get: (k) => meta[k], set: (k, v) => { meta[k] = structuredClone(v); } });
  return { c, doc, a: c.neu('a', 'Anna', {}, T), b: c.neu('b', 'Bert', {}, T), x: c.neu('x', 'Xeno', {}, T) };
}
test('Duell: Geld wandert vollständig, beide Seiten gewinnen gleich oft', () => {
  const { c, doc, a, b } = haus(); let sieg = 0;
  for (let i = 0; i < 4000; i++) {
    a.bal = b.bal = 10_000_00;
    c.spiele(a, 'duell.neu', { einsatz: 500_00 }, T + i);
    assert.equal(vermoegen(a), 10_000_00);
    const { result, auch, laut } = c.spiele(b, 'duell.an', { wer: 'a', einsatz: 500_00 }, T + i);
    assert.ok(laut); assert.equal(auch.id, 'a'); assert.equal(result.netto, -auch.duell.netto); assert.equal(a.bal + b.bal, 20_000_00);
    assert.equal(auch.duell.netto > 0, auch.duell.seite === 'kopf'); assert.equal(result.kopf, 'Anna');
    sieg += auch.duell.netto > 0;
  }
  assert.ok(Math.abs(sieg / 4000 - 0.5) < 0.04, `Quote ${sieg / 4000}`);
  assert.equal(doc.a.bal, a.bal); assert.equal(doc.b.bal, b.bal); assert.equal(doc.a.duell, null);
});
test('Duell: nicht gegen sich selbst, nicht doppelt, nur der Geforderte, Einsatz muss passen', () => {
  const { c, a, b, x } = haus();
  assert.throws(() => c.spiele(a, 'duell.neu', { einsatz: 100_00, an: 'a' }, T));
  assert.equal(a.bal, 10_000_00);
  c.spiele(a, 'duell.neu', { einsatz: 100_00, an: 'b' }, T);
  assert.throws(() => c.spiele(a, 'duell.neu', { einsatz: 100_00 }, T));
  assert.throws(() => c.spiele(a, 'duell.an', { wer: 'a', einsatz: 100_00 }, T));
  assert.throws(() => c.spiele(x, 'duell.an', { wer: 'a', einsatz: 100_00 }, T));
  assert.throws(() => c.spiele(b, 'duell.an', { wer: 'a', einsatz: 1_00 }, T));
  assert.equal(c.duelle('x').length, 0); assert.equal(c.duelle('b')[0].fuerMich, true); assert.equal(c.duelle('a').length, 1);
  b.bal = 50_00; assert.throws(() => c.spiele(b, 'duell.an', { wer: 'a', einsatz: 100_00 }, T)); assert.ok(a.duell);
  c.spiele(a, 'duell.weg', {}, T); assert.equal(a.bal, 10_000_00); assert.throws(() => c.spiele(a, 'duell.weg', {}, T));
  c.spiele(a, 'duell.neu', { einsatz: 100_00 }, T); const r = c.spiele(a, 'duell.haus', {}, T).result;
  assert.equal(Math.abs(r.netto), 100_00); assert.equal(a.stats.duell.n, 1);
});
test('Duell: gelöschtes Konto nimmt sein Angebot und seine Spuren mit', () => {
  const { c, a, b } = haus();
  c.spiele(a, 'duell.neu', { einsatz: 100_00 }, T); c.spiele(b, 'duell.an', { wer: 'a', einsatz: 100_00 }, T);
  c.spiele(b, 'duell.neu', { einsatz: 100_00 }, T); c.entferne('b');
  assert.equal(c.duelle('a').length, 0); assert.ok(!JSON.stringify(c.feed).includes('Bert'));
});
test('Sticheln: nur feste Sprüche, mit Pause, abschaltbar', () => {
  const { c, a, b } = haus();
  for (const d of [{ an: 'b', i: 99 }, { an: 'b', i: 'x' }, { an: 'a', i: 0 }, { an: 'q', i: 0 }]) assert.throws(() => c.spiele(a, 'stichel', d, T));
  c.spiele(a, 'stichel', { an: 'b', i: 3 }, T);
  assert.deepEqual(c.sicht(b, T).stiche, [{ v: 'Anna', i: 3 }]);
  assert.throws(() => c.spiele(a, 'stichel', { an: 'b', i: 3 }, T + 5000));
  c.spiele(b, 'stiche.weg', {}, T); assert.equal(c.sicht(b, T).stiche.length, 0);
  c.spiele(b, 'ruhe', { an: true }, T); assert.throws(() => c.spiele(a, 'stichel', { an: 'b', i: 3 }, T + 60e3), /Ohren/);
});
