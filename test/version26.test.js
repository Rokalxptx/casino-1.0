import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import { CRAPS, CRAPSPUNKT } from '../public/odds.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
const W = []; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) W.push([a, b]);
/** Exakte Gewinnchance: offene Würfe wiederholen sich, also zählt nur, was die Wette entscheidet. */
const chance = (k, punkt) => { let s = 0, t = 0; for (const [a, b] of W) { const x = CRAPS[k].wie(punkt, a, b); if (x === 1) s++; else if (x === 0) t++; } return [s, t]; };
test('Craps: jede Wette ist auf den Bruch genau fair', () => {
  for (const [k, { zahlt: [n, d], einmal }] of Object.entries(CRAPS)) {
    let p;
    if (k === 'pass' || k === 'gegen') { p = chance(k, null)[0] / 36; for (const x of CRAPSPUNKT) { const [s, t] = chance(k, x); p += (W.filter(([a, b]) => a + b === x).length / 36) * (s / (s + t)); } }
    else { const [s, t] = chance(k, null); if (einmal) assert.equal(s + t, 36); p = s / (s + t); }
    assert.ok(Math.abs((p * n) / d - 1) < 1e-12, k);
  }
});
test('Craps: Geld bleibt erhalten, Linie ist nach dem Punkt gesperrt', () => {
  const [c, p] = neu(), z = (a, d) => c.spiele(p, a, d, T).result;
  let summe = 0; p.bal = 1e9;
  for (let i = 0; i < 3000; i++) {
    const wetten = { p6: 500, h8: 300, feld: 700 }; if (!p.craps?.punkt) { wetten.pass = 1000; wetten.gegen = 900; }
    const r = z('craps', { wetten }); summe += r.netto || 0;
    assert.equal(p.bal + c.sicht(p, T).imSpiel, 1e9 + summe);
    if (p.craps.punkt) assert.throws(() => z('craps', { wetten: { pass: 100 } }), /Würfler/);
  }
  const vorher = p.bal + c.sicht(p, T).imSpiel; z('craps', { wetten: { p4: 100 } }); if (p.craps.w.p4) { z('craps.weg', {}); assert.ok(!p.craps.w.p4); assert.ok(p.bal <= vorher + 1e6); }
  for (const w of [{ constructor: 100 }, { p7: 100 }, { feld: -100 }, { feld: 1.5 }, { feld: 1 }]) assert.throws(() => z('craps', { wetten: w }));
});
test('Profilbild nur aus der eigenen Sammlung, Krone für den Sieger der Vorwoche', () => {
  const [c, p] = neu(), z = (d) => c.spiele(p, 'bild', d, T);
  z({ b: 'teil/huhn' }); assert.equal(c.tafel(T).jetzt[0].bild, 'teil/huhn');
  for (const b of ['ding/tresor-9', 'fang/19', '../x', 'ding/constructor', 5, null]) assert.throws(() => z({ b }));
  p.fische = { 19: { n: 1, g: 1, t: T } }; z({ b: 'fang/19' }); z({ b: '' });
  assert.equal(c.tafel(T).koenig, null); p.bal += 5000;
  assert.equal(c.tafel(T + 7 * 864e5).koenig, 'a'); assert.equal(c.tafel(T + 14 * 864e5).koenig, null);
});
