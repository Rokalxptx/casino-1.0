import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import { KISTEN, MAX_BET, MAX_ROULETTE } from '../public/odds.js';
import { kaempfe } from '../src/spiele.js';

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = (n) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, Array.from({ length: n }, (_, i) => { const p = c.neu('p' + i, 'Spieler' + i, {}, T); p.bal = 1e13; return p; })]; };
test('Battle: Der Sieger macht immer Gewinn, in jeder Kiste und jeder Größe', () => {
  for (const k of Object.keys(KISTEN)) for (const n of [2, 3, 4]) for (let i = 0; i < 60; i++) {
    const r = kaempfe([k, k], n, i % 2 === 0), bet = 2 * KISTEN[k].preis, funde = r.summen.reduce((a, b) => a + b, 0);
    assert.ok(r.topf > bet && r.topf >= n * bet * 0.75 - 1); assert.ok(Math.abs(r.topf - (3 * n * bet + funde) / 4) < 1); assert.ok(Number.isSafeInteger(r.topf));
  }
});
test('Gegeneinander: Genau der Gewinner bekommt das Geld', () => {
  const [c, l] = neu(4), [a, b, d] = l; let t = T;
  const mitte = (f) => { const vor = l.map(vermoegen); f(); return l.map((p, i) => vermoegen(p) - vor[i]); };
  for (let i = 0; i < 300; i++) {
    t += 60e3; const x = 100 * (1 + i * 37 % 5000);
    // Münzduell: 2 Einsätze an den Sieger
    let r; let diff = mitte(() => { c.spiele(a, 'duell.neu', { einsatz: x }, t); r = c.spiele(b, 'duell.an', { wer: 'p0', einsatz: x }, t); });
    assert.deepEqual(diff, r.auch.duell.zurueck ? [x, -x, 0, 0] : [-x, x, 0, 0]);
    // Gemeinsamer Topf: alles an den Gezogenen
    c.runden.length = 0; diff = mitte(() => { l.forEach((p, j) => c.spiele(p, 'topf.rein', { einsatz: x * (j + 1) }, t)); t += 60e3; c.pruefe(t); });
    const { runde } = c.runden.pop(); l.forEach((p, j) => assert.equal(diff[j], (runde.teile[runde.sieger].id === p.id ? 10 * x : 0) - x * (j + 1)));
    // Battle zu dritt: nur der Sieger im Plus
    diff = mitte(() => { c.spiele(a, 'raum.neu', { kisten: ['drachen'], plaetze: 3 }, t); for (const p of [b, d]) r = c.spiele(p, 'raum.rein', { wer: 'p0', t: a.raum.t }, t); }); assert.equal(diff.filter((q) => q > 0).length, 1); assert.equal(diff[[2, 0, 1][r.result.sieger]] > 0, true); c.runden.length = 0;
    // Herausforderung: Wer mehr Punkte hat, bekommt beide Einsätze
    const vor = [a.bal, b.bal], { id } = c.spiele(a, 'kampf.neu', { spiel: 'wuerfel', runden: 3, einsatz: x }, t).result; c.spiele(b, 'kampf.an', { id }, t); const netto = [0, 0];
    for (let q = 0; q < 40 && c.arena.kaempfe.length; q++) for (const [j, p] of [a, b].entries()) if (c.arena.kaempfe.length && c.arena.kaempfe[0].p[p.id].length < c.arena.kaempfe[0].runden) netto[j] += c.spiele(p, 'wuerfel', { einsatz: 100, chance: 50 }, t).result.netto;
    const post = a.kpost.filter((m) => m.art === 'ende').pop(), e = post.s === post.t ? 0 : post.s > post.t ? x : -x; assert.deepEqual([a.bal - vor[0] - netto[0], b.bal - vor[1] - netto[1]], [e, 0 - e]); assert.equal(a.einlage, 0); assert.equal(b.einlage, 0); a.kpost = []; b.kpost = [];
  }
});
test('Roulette nimmt bis zu einer Milliarde an, allein und am Tisch für alle', () => {
  const [c, [a, b]] = neu(2), M = MAX_ROULETTE; let t = T + 1e6;
  assert.equal(M, 1e11);
  for (let i = 0; i < 200; i++) { a.bal = 1e13; const r = c.spiele(a, 'roulette', { wetten: { n7: M / 2, rot: M / 2 } }, t).result; assert.equal(a.bal, 1e13 + r.netto); assert.ok(Number.isSafeInteger(a.bal)); }
  assert.throws(() => c.spiele(a, 'roulette', { wetten: { rot: M + 100 } }, t)); assert.throws(() => c.spiele(a, 'roulette', { wetten: { rot: M, tief: 100 } }, t), /1\.000\.000\.000 €/);
  a.bal = b.bal = 1e13; c.spiele(a, 'tisch.setz', { wetten: { rot: M }, nr: c.tisch.nr }, t); c.spiele(b, 'tisch.setz', { wetten: { schwarz: M }, nr: c.tisch.nr }, t); assert.equal(a.bal, 1e13 - M);
  assert.throws(() => c.spiele(a, 'wuerfel', { einsatz: MAX_BET + 100, chance: 50 }, t), /100\.000\.000 €/);
});
