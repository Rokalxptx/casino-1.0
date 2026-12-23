// Rechnet den Erwartungswert jedes Glücksspiels exakt nach (keine Simulation, Brüche statt Kommazahlen).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as O from '../public/odds.js';

test('Roulette: jede Wette hat Erwartungswert 0', () => {
  for (const [k, zahlen] of Object.entries(O.ROULETTE)) {
    const [num, den] = O.roulettePays(k);
    assert.equal(zahlen.length * num, 37 * den, k);
  }
  assert.deepEqual([...O.KESSEL].sort((a, b) => a - b), Array.from({ length: 37 }, (_, i) => i));
});

test('Spielautomat: alle 8000 Stellungen zahlen zusammen genau 8000 Einsätze', () => {
  let summe = 0;
  for (const a of O.WALZE) for (const b of O.WALZE) for (const c of O.WALZE) summe += O.slotPays(a, b, c);
  assert.equal(summe, 8000);
});

test('Plinko: alle 4096 Wege zahlen zusammen genau 4096 Einsätze', () => {
  const C = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1];
  for (const [k, m] of Object.entries(O.PLINKO)) assert.equal(m.reduce((s, x, i) => s + x * C[i], 0), 40960, k);
});

test('Baccarat: alle drei Wetten haben Erwartungswert 0', () => {
  const { spieler, bank, gleich } = O.BACCARAT, alle = O.BACCARAT_ALLE;
  assert.equal(alle, 4998398275503360n);
  // Spieler/Bank: bei Unentschieden kommt der Einsatz zurück.
  for (const w of [spieler, bank]) assert.equal(w.win * w.pays[0] + gleich.win * w.pays[1], alle * w.pays[1]);
  assert.equal(gleich.win * gleich.pays[0], alle * gleich.pays[1]);
});

test('Mines: Ausstieg nach jedem Feld hat Erwartungswert 0', () => {
  for (let m = 1; m <= 24; m++) for (let k = 1; k <= 25 - m; k++) {
    let num = 1n, den = 1n; // P(k sichere Felder)
    for (let i = 0; i < k; i++) { num *= BigInt(25 - m - i); den *= BigInt(25 - i); }
    const [pn, pd] = O.minesPays(m, k);
    assert.equal(num * pn, den * pd);
  }
});
