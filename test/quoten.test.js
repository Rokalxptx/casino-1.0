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

test('Spielautomat: alle 8000 Stellungen zahlen zusammen 8270 Einsätze (+3,4 %)', () => {
  let summe = 0;
  for (const a of O.WALZE) for (const b of O.WALZE) for (const c of O.WALZE) summe += O.slotPays(a, b, c);
  assert.equal(summe, 8270);
});

test('Plinko: über alle 4096 Wege kommen 3,3 bis 3,9 % mehr zurück', () => {
  const C = [1, 12, 66, 220, 495, 792, 924, 792, 495, 220, 66, 12, 1];
  for (const [k, m] of Object.entries(O.PLINKO)) assert.equal(m.reduce((s, x, i) => s + x * C[i], 0), { niedrig: 42324, mittel: 42324, hoch: 42544 }[k], k);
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

test('5 Walzen: jede Linie zahlt über alle 3,2 Mio. Stellungen 3 % mehr als 3,2 Mio. Linieneinsätze', () => {
  // Alle Walzen haben dieselbe Bestückung, also reicht es, über Symbole mit Häufigkeit zu summieren.
  const h = [1, 1, 2, 3, 4, 4, 5];
  for (const w of O.WALZEN5) assert.deepEqual(h.map((_, s) => w.filter((x) => x === s).length), h);
  let summe = 0;
  const rek = (s, n) => { if (s.length === 5) { summe += n * O.linie5(s).pay; return; } h.forEach((c, i) => rek([...s, i], n * c)); };
  rek([], 1);
  assert.ok(Math.abs(summe / 20 ** 5 - 1.0304) < 5e-4, `${summe}`);
});

test('Ride the Bus: Chance mal Auszahlung ist bei jedem Tipp 1, Chancen stimmen', () => {
  assert.deepEqual(O.busChance('rot', []), [26, 52]);
  assert.deepEqual(O.busChance('hoeher', [0]), [48, 51]);  // auf eine Zwei
  assert.deepEqual(O.busChance('hoeher', [12]), [0, 51]);  // auf ein Ass
  assert.deepEqual(O.busChance('innen', [0, 12]), [44, 50]);
  assert.deepEqual(O.busChance('aussen', [0, 12]), [0, 50]);
  assert.deepEqual(O.busChance('innen', [5, 18]), [0, 50]); // Pärchen
  assert.deepEqual(O.busChance('kreuz', [0, 1, 13]), [11, 49]);
});

test('Rubbellose: eine Million Lose zahlen 4 % mehr aus, als sie kosten', () => {
  for (const [k, l] of Object.entries(O.LOSE)) {
    assert.equal(l.plan.reduce((s, [m, n]) => s + m * n, 0), 1_040_000, k);
    assert.ok(l.plan.length >= 7, k); if (l.art === 'symbol') assert.equal(l.plan.length, O.LOS_SYMBOLE.length);
    for (const [m] of l.plan) assert.ok(Number.isInteger(m * l.preis));
  }
});

test('Kisten: 10.000 Kisten enthalten genau ihren Preis', () => {
  assert.equal(O.KISTE_CHANCE.reduce((a, b) => a + b), 10_000);
  for (const [k, c] of Object.entries(O.KISTEN)) assert.equal(c.wert.reduce((s, w, i) => s + w * O.KISTE_CHANCE[i], 0), 1_000_000, k);
});

test('Pferde: Siegchancen ergeben 100 %', () => assert.equal(O.PFERDE.reduce((s, [, c]) => s + c, 0), 100));
