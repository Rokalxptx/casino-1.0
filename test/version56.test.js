import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import { GEM_ZEIT } from '../src/gemeinsam.js';
import { GEMEINSAM } from '../src/spiele.js';
import * as O from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = (bal = O.START) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, ...['Anna', 'Ben'].map((n, i) => { const p = c.neu('ab'[i], n, {}, T); p.bal = bal; return p; })]; };
const WETTE = { murmel: [{ einsatz: 100_00, wer: 0, art: 'sieg' }, { einsatz: 200_00, wer: 0, art: 'podest' }], megarad: [{ wetten: { 2: 100_00 } }, { wetten: { 4: 100_00, 48: 100_00 } }], baccarat: [{ einsatz: 100_00, auf: 'spieler' }, { einsatz: 200_00, auf: 'bank' }], sicbo: [{ wetten: { klein: 100_00 } }, { wetten: { gross: 150_00, e1: 50_00 } }], keno: [{ einsatz: 100_00, tipps: [1, 2, 3] }, { einsatz: 200_00, tipps: [1, 2, 3] }] };
const rein = (c, p, spiel, d, t = T) => c.spiele(p, 'gem.rein', { spiel, nr: c.gem.stand(spiel).nr, ...d }, t);

test('Runden für alle: ein Ergebnis, jeder bekommt seinen Gewinn, danach Pause', () => {
  assert.deepEqual(Object.keys(WETTE).sort(), Object.keys(GEMEINSAM).sort());
  for (const [s, [x, y]] of Object.entries(WETTE)) {
    const [c, a, b] = neu(); rein(c, a, s, x); rein(c, b, s, y, T + 3000);
    assert.equal(a.bal, O.START - 100_00); assert.equal(vermoegen(b), O.START); assert.equal(c.naechste(), T + GEM_ZEIT); assert.throws(() => rein(c, a, s, x), /steht schon/);
    const e = c.sicht(b, T).gem[s].e; assert.deepEqual(e.map((p) => p.cent), [100_00, 200_00]);
    c.pruefe(T + GEM_ZEIT); const [{ art, runde, mein }] = c.runden; assert.equal(art, 'gemRunde'); assert.equal(runde.spiel, s); assert.ok(Number.isInteger(runde.samen));
    const lage = GEMEINSAM[s].zieh(); for (const k in lage) { assert.deepEqual(mein.a[k], runde[k], k); assert.deepEqual(mein.b[k], runde[k], k); }
    assert.equal(a.bal, O.START - 100_00 + mein.a.zurueck); assert.equal(b.bal, O.START - 200_00 + mein.b.zurueck); assert.equal(vermoegen(a), a.bal); assert.deepEqual(runde.teile.map((p) => p.zurueck), [mein.a.zurueck, mein.b.zurueck]);
    // Nächste Wette geht sofort, die Uhr wartet aber, bis die Runde zu Ende gezeigt ist.
    const t = T + GEM_ZEIT + 1000; assert.throws(() => c.spiele(a, 'gem.rein', { spiel: s, nr: 1, ...x }, t), /läuft schon/); rein(c, a, s, x, t); assert.ok(c.gem.stand(s).ende > t + GEM_ZEIT); assert.throws(() => c.spiele(a, 'gem.bereit', { spiel: s }, t), /läuft noch/);
  }
});
test('Runden für alle: zurücknehmen, bereit, falsche Eingaben, Löschen', () => {
  for (const [s, [x, y]] of Object.entries(WETTE)) {
    const [c, a, b] = neu(); rein(c, a, s, x); c.spiele(a, 'gem.raus', { spiel: s }, T); assert.equal(a.bal, O.START); assert.equal(c.gem.stand(s).ende, null); assert.throws(() => c.spiele(a, 'gem.raus', { spiel: s }, T));
    rein(c, a, s, x); rein(c, b, s, y); c.spiele(a, 'gem.bereit', { spiel: s }, T); assert.equal(c.runden.length, 0); c.spiele(b, 'gem.bereit', { spiel: s }, T); assert.equal(c.runden.length, 1);
    rein(c, a, s, x, T + 100_000); c.entferne('a'); assert.equal(c.gem.stand(s).ende, null);
  }
  const [c, a] = neu(); for (const s of ['blackjack', 'constructor', '__proto__', undefined, 1]) assert.throws(() => c.spiele(a, 'gem.rein', { spiel: s, nr: 1, einsatz: 100 }, T), /nur allein/);
  for (const [s, d] of [['murmel', { einsatz: 100, wer: 6, art: 'sieg' }], ['murmel', { einsatz: 1e12, wer: 1, art: 'sieg' }], ['murmel', { einsatz: 1.5, wer: 1, art: 'sieg' }], ['megarad', { wetten: { 3: 100 } }], ['megarad', { wetten: {} }], ['sicbo', { wetten: { toString: 100 } }], ['baccarat', { auf: 'x', einsatz: 100 }], ['keno', { einsatz: 100, tipps: [1, 1] }]]) assert.throws(() => rein(c, a, s, d));
  assert.equal(a.bal, O.START); assert.ok(!Object.keys(a.gem || {}).length);
});
test('Mehrere Tische gleichzeitig: Kein Cent geht verloren', () => {
  const [c, a, b] = neu(1e12); let t = T;
  for (let i = 0; i < 400; i++) {
    t += 60_000; const vor = [a, b].map(vermoegen); for (const [s, [x, y]] of Object.entries(WETTE)) { rein(c, a, s, x, t); rein(c, b, s, y, t); } assert.deepEqual([a, b].map(vermoegen), vor);
    t += GEM_ZEIT; c.pruefe(t); const l = c.runden.splice(0); assert.equal(l.length, 5);
    for (const [k, p] of [['a', a], ['b', b]]) { assert.equal(vermoegen(p) - vor['ab'.indexOf(k)], l.reduce((s, r) => s + r.mein[k].netto, 0)); assert.equal(p.bal, vermoegen(p)); }
  }
});
