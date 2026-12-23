import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, TOPF_ZEIT, vermoegen } from '../src/casino.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = (...n) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, ...n.map((x) => c.neu(x, x.toUpperCase() + 'nna', {}, T))]; };
test('Topf: Ziehung nach 25 Sekunden, Geld bleibt erhalten, Chance gleich Anteil', () => {
  const [c, a, b, d] = neu('a', 'b', 'd'); let t = T; const n = { a: 0, b: 0, d: 0 };
  for (let i = 0; i < 4000; i++) {
    a.bal = b.bal = d.bal = 1e9; t += 60_000;
    c.spiele(a, 'topf.rein', { einsatz: 1000 }, t); assert.equal(c.topfEnde, null);
    c.spiele(b, 'topf.rein', { einsatz: 3000 }, t); assert.equal(c.topfEnde, t + TOPF_ZEIT); assert.throws(() => c.spiele(a, 'topf.raus', {}, t), /Zu spät/);
    c.spiele(d, 'topf.rein', { einsatz: 5000 }, t); c.spiele(d, 'topf.rein', { einsatz: 1000 }, t);
    assert.equal([a, b, d].reduce((s, p) => s + vermoegen(p), 0), 3e9);
    c.topfPruefen(t + TOPF_ZEIT - 1); assert.equal(c.runden.length, 0); c.topfPruefen(t + TOPF_ZEIT);
    const { runde, mein } = c.runden.pop(); assert.equal(runde.topf, 10000); n[runde.teile[runde.sieger].id]++;
    let s = 0; for (const [k, x] of runde.teile.entries()) { assert.equal(runde.wurf * 10000 > s && runde.wurf * 10000 < s + x.cent, k === runde.sieger); s += x.cent; }
    assert.equal(Object.values(mein).reduce((x, r) => x + r.netto, 0), 0); assert.equal(a.bal + b.bal + d.bal, 3e9); assert.ok(!a.topf && !b.topf && !d.topf);
  }
  for (const [k, p] of [['a', 0.1], ['b', 0.3], ['d', 0.6]]) assert.ok(Math.abs(n[k] / 4000 - p) < 0.03, `${k} ${n[k]}`);
});
test('Topf gegen das Haus: 1 zu 4 bei 4×, nur allein, Zurückholen und Löschen', () => {
  const [c, a, b] = neu('a', 'b'); let s = 0;
  for (let i = 0; i < 6000; i++) { a.bal = 1e9; c.spiele(a, 'topf.rein', { einsatz: 1000 }, T); const { result: r } = c.spiele(a, 'topf.haus', {}, T); s += r.zurueck > 0; assert.ok(r.zurueck === 0 || r.zurueck === 4000); assert.equal(a.bal, 1e9 + r.netto); }
  assert.ok(Math.abs(s / 6000 - 0.25) < 0.025);
  c.spiele(a, 'topf.rein', { einsatz: 1000 }, T); const v = a.bal; c.spiele(a, 'topf.raus', {}, T); assert.equal(a.bal, v + 1000);
  for (const [x, d] of [['topf.raus', {}], ['topf.haus', {}], ['topf.rein', { einsatz: 5 }], ['topf.rein', { einsatz: 'x' }], ['topf.rein', {}]]) assert.throws(() => c.spiele(a, x, d, T));
  c.spiele(a, 'topf.rein', { einsatz: 1000 }, T); c.spiele(b, 'topf.rein', { einsatz: 1000 }, T); assert.throws(() => c.spiele(a, 'topf.haus', {}, T));
  c.entferne('b'); assert.equal(c.topfEnde, null); c.spiele(a, 'topf.raus', {}, T);
});
