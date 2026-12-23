import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, TISCH_DREHT, TISCH_ZEIT, vermoegen } from '../src/casino.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = (...n) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, ...n.map((x) => c.neu(x, x.toUpperCase() + 'nna', {}, T))]; };
const setz = (c, p, wetten, t = T) => c.spiele(p, 'tisch.setz', { wetten, nr: c.tisch.nr }, t);

test('Roulette für alle: eine Zahl für jeden, richtig abgerechnet, ohne Hausvorteil', () => {
  const [c, a, b, z] = neu('a', 'b', 'z'); let t = T, ein = 0, aus = 0; const zahlen = Array(37).fill(0);
  for (let i = 0; i < 7400; i++) {
    a.bal = b.bal = 1e9; t += 60_000;
    setz(c, a, { rot: 3700 }, t); assert.equal(c.tisch.ende, t + TISCH_ZEIT); setz(c, b, { schwarz: 3700, n32: 100 }, t + 5000); assert.equal(c.tisch.ende, t + TISCH_ZEIT);
    assert.equal(vermoegen(a) + vermoegen(b), 2e9);
    c.pruefe(t + TISCH_ZEIT - 1); assert.equal(c.runden.length, 0); c.pruefe(t + TISCH_ZEIT);
    const { art, runde, mein } = c.runden.pop(), { zahl } = runde; assert.equal(art, 'tischRunde'); assert.equal(mein.a.zahl, zahl); assert.equal(mein.b.zahl, zahl); assert.equal(mein.z, undefined);
    assert.ok(!(mein.a.zurueck && mein.b.treffer.includes('schwarz'))); assert.equal(mein.b.treffer.includes('n32'), zahl === 32); if (zahl === 32) assert.ok(mein.a.zurueck > 7000);
    assert.equal(a.bal, 1e9 + mein.a.netto); assert.equal(b.bal, 1e9 + mein.b.netto); assert.ok(!a.tisch && !b.tisch); assert.equal(c.tisch.kugeln[0], zahl); assert.equal(a.kugel[0], zahl);
    zahlen[zahl]++; ein += mein.a.gesetzt + mein.b.gesetzt; aus += mein.a.zurueck + mein.b.zurueck;
  }
  assert.ok(zahlen.every((n) => n > 130 && n < 280), String(zahlen)); assert.ok(Math.abs(aus / ein - 1) < 0.05, String(aus / ein)); assert.equal(z.bal, 1_000_000);
});
test('Roulette für alle: ändern, abräumen, bereit, zu spät, falsche Wetten, Löschen', () => {
  const [c, a, b] = neu('a', 'b'), nr = c.tisch.nr;
  setz(c, a, { rot: 5000 }); setz(c, a, { n7: 2000 }); assert.equal(a.bal, 998_000); assert.equal(vermoegen(a), 1_000_000);
  for (const w of [{ rot: 50 }, { quatsch: 1000 }, { rot: 1.5 }, { rot: '1000' }, { rot: 99_000_000 }, { __proto__: null, toString: 1000 }]) { assert.throws(() => setz(c, a, w)); assert.equal(a.bal, 998_000); assert.deepEqual(a.tisch.w, { n7: 2000 }); }
  setz(c, a, {}); assert.equal(a.bal, 1_000_000); assert.equal(c.tisch.ende, null); assert.equal(c.naechste(), Infinity); assert.throws(() => c.spiele(a, 'tisch.bereit', { nr }, T), /Setz erst/);
  setz(c, a, { rot: 1000 }); setz(c, b, { gerade: 1000 });
  assert.equal(c.spiele(a, 'tisch.bereit', { nr }, T).result.gezogen, false); setz(c, a, { rot: 2000 }); assert.ok(!c.tischSicht(T).e[0].bereit);
  c.spiele(a, 'tisch.bereit', { nr }, T); assert.equal(c.spiele(b, 'tisch.bereit', { nr }, T).result.gezogen, true); assert.equal(c.runden.length, 1);
  assert.throws(() => c.spiele(a, 'tisch.setz', { wetten: { rot: 1000 }, nr }, T), /Nichts geht mehr/);
  // Während die Kugel noch rollt, darf schon gesetzt werden. Die Uhr läuft erst danach los.
  setz(c, b, { rot: 1000 }, T + 1000); assert.equal(c.tisch.ende, T + TISCH_DREHT + TISCH_ZEIT); assert.throws(() => c.spiele(b, 'tisch.bereit', { nr: nr + 1 }, T + 1000), /rollt noch/);
  c.entferne('b'); assert.equal(c.tisch.ende, null); assert.equal(c.sicht(a, T).tisch.e.length, 0);
});
