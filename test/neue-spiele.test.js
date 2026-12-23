import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';

const speicher = () => {
  const m = new Map(), s = new Map();
  return { players: () => [...s.values()], save: (p) => s.set(p.id, JSON.parse(JSON.stringify(p))), remove: (id) => s.delete(id), get: (k) => m.get(k), set: (k, v) => m.set(k, structuredClone(v)) };
};
const T = Date.parse('2026-12-23T10:00:00Z');
const neu = () => { const c = new Casino(speicher()); return [c, c.neu('a', 'Anna', {}, T)]; };
const karte = (s) => '23456789TJQKA'.indexOf(s[0]) + 13 * 'cdhs'.indexOf(s[1]);
const hand = (s) => O.besteHand(s.split(' ').map(karte)).w;

test('Sic Bo: jede Wette hat Erwartungswert 0', () => {
  for (const k of Object.keys(O.SICBO)) {
    let s = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) { const [n, d] = O.sicboPays(k, [a, b, c]); s += n / d; }
    assert.ok(Math.abs(s - 216) < 1e-9, k);
  }
  assert.deepEqual([O.SICBO_N.klein, O.SICBO_N.p3, O.SICBO_N.t1, O.SICBO_N.k12, O.SICBO_N.s4, O.SICBO_N.s10], [105, 16, 1, 30, 3, 27]);
});
test('Keno: Erwartungswert 0 bei jeder Anzahl Zahlen', () => {
  for (let k = 1; k <= O.KENO_MAX; k++) {
    let num = 0n, f = 0n; const den = O.kenoPays(k, 0)[1];
    for (let h = 0; h <= k; h++) { num += O.kenoPays(k, h)[0] * O.kenoFaelle(k, h); f += O.kenoFaelle(k, h); }
    assert.equal(f, O.KENO_ALLE(k)); assert.equal(num, den * O.KENO_ALLE(k));
  }
});
test('Turm und Hi-Lo: jeder Schritt ist fair', () => {
  for (const [s, [f, x]] of Object.entries(O.TURM)) for (let n = 1; n <= O.TURM_HOCH; n++) { const [a, b] = O.turmPays(s, n); assert.ok(Math.abs(Number(a) / Number(b) * ((f - x) / f) ** n - 1) < 1e-9); }
  for (let k = 0; k < 13; k++) for (const t of ['hoeher', 'tiefer', 'gleich']) assert.equal(O.hiloChance(t, k), Array.from({ length: 13 }, (_, r) => O.hiloTrifft(t, k, r)).filter(Boolean).length);
});
test('Crash: Start bei 0,5x, 20 % stürzen vor 1,25x ab, danach ist jeder Ausstieg fair', () => {
  const N = 1e6; let vor1 = 0; const x = [1.25, 1.5, 2, 5, 10], n = x.map(() => 0);
  for (let i = 1; i <= N; i++) { const p = O.crashPunkt(i / N); assert.ok(p >= 0.5); if (p < 1) vor1++; x.forEach((v, j) => { if (p >= v) n[j]++; }); }
  x.forEach((v, j) => assert.ok(Math.abs((n[j] / N) * v - 1) < 1e-4));
  assert.ok(Math.abs(vor1 / N - 0.2 * (0.5 / 0.75)) < 1e-4);
  assert.ok(Math.abs(O.crashMult(O.crashMs(3)) - 3) < 1e-9);
});
test('Hold’em: Hände werden richtig verglichen', () => {
  const folge = ['2c 4d 6h 8s Tc Qd Ah', '2c 2d 6h 8s Tc Qd Ah', '2c 2d 6h 6s Tc Qd Ah', '2c 2d 2h 8s Tc Qd Ah', 'Ac 2d 3h 4s 5c Qd Kh', '5c 6d 7h 8s 9c Ad Kh', '2c 4c 6c 8c Tc Qd Ah', '2c 2d 2h 8s 8c Qd Ah', '2c 2d 2h 2s Tc Qd Ah', 'Ac 2c 3c 4c 5c Qd Kh', 'Tc Jc Qc Kc Ac 2d 3h'].map(hand);
  assert.deepEqual(folge.map((w) => w[0]), [0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 9]);
  for (let i = 1; i < folge.length; i++) assert.ok(O.vergleiche(folge[i], folge[i - 1]) > 0, `${i}`);
  assert.equal(O.vergleiche(hand('Ac Kd 2h 3s 5c 7d 9h'), hand('Ad Kc 2h 3s 5c 7d 9h')), 0);
  assert.ok(O.vergleiche(hand('Ac Ad Kh 3s 5c 7d 9h'), hand('Ah As Qh 3s 5c 7d 9h')) > 0);
  assert.equal(O.holdemQualifiziert(hand('4c 4d 6h 8s Tc Qd Ah')), true);
  assert.equal(O.holdemQualifiziert(hand('3c 3d 6h 8s Tc Qd Ah')), false);
});
test('Neue Spiele: Geld stimmt, nichts Verdecktes ist sichtbar', () => {
  const [c, p] = neu();
  const z = (a, d) => c.spiele(p, a, d, T).result;
  for (let i = 0; i < 300; i++) {
    p.bal = 1_000_000; let r;
    z('holdem.start', { einsatz: 5000 }); assert.equal(p.bal, 995_000);
    assert.deepEqual(Object.keys(c.sicht(p, T).holdem), ['bet', 'H', 'B']);
    r = z('holdem.zug', { zug: i % 3 ? 'mit' : 'raus' }); assert.equal(p.bal, 1_000_000 + r.netto);
    if (r.sieger === 'keiner') assert.equal(r.netto, 0);
    p.bal = 1_000_000; r = z('sicbo', { wetten: { klein: 5000, e3: 1000, s9: 700 } }); assert.equal(p.bal, 1_000_000 + r.netto);
    p.bal = 1_000_000; r = z('keno', { einsatz: 1000, tipps: [1, 2, 3, 4, 80] }); assert.equal(new Set(r.zahlen).size, 20); assert.equal(p.bal, 1_000_000 + r.netto);
    p.bal = 1_000_000; z('turm.start', { einsatz: 1000, stufe: 'schwer' }); r = z('turm.auf', { feld: 0 });
    if (!r.fertig) { r = z('turm.cash'); assert.equal(r.zurueck, 2000); } assert.equal(p.bal, 1_000_000 + r.netto);
    p.bal = 1_000_000; z('hilo.start', { einsatz: 1300 }); const k = c.sicht(p, T).hilo.k[0], t = k % 13 > 6 ? 'tiefer' : 'hoeher';
    r = z('hilo.tipp', { tipp: t }); if (!r.fertig) r = z('hilo.cash'); assert.equal(p.bal, 1_000_000 + r.netto);
  }
  for (const t of [[], [1, 1], [0], [81], [1.5], 'x', Array.from({ length: 11 }, (_, i) => i + 1)]) assert.throws(() => z('keno', { einsatz: 100, tipps: t }));
  assert.throws(() => z('sicbo', { wetten: { constructor: 100 } })); assert.throws(() => z('turm.start', { einsatz: 100, stufe: 'constructor' }));
  p.bal = 200; assert.throws(() => z('holdem.start', { einsatz: 100 }), /doppelten/);
  assert.equal(p.kurve.length, 60); assert.equal(p.letzte.length, 12);
});
test('Konto löschen: Spuren verschwinden, niemand erbt Rechte', () => {
  const [c, p] = neu(), q = c.neu('b', 'Max', {}, T);
  c.tafel(T + 8 * 864e5);
  c.loescheSelbst(p);
  const t = c.tafel(T + 8 * 864e5);
  assert.ok(!JSON.stringify(t).includes('Anna'));
  c.loescheSelbst(q); const r = c.neu('c', 'Neu', {}, T + 8 * 864e5); assert.ok(!r.chef && !r.admin);
});
test('Plinko: viele Bälle in einer Aktion', () => {
  const [c, p] = neu(), r = c.spiele(p, 'plinko', { einsatz: 1000, risiko: 'mittel', anzahl: 50 }, T).result;
  assert.equal(r.baelle.length, 50); assert.equal(r.gesetzt, 50_000); assert.equal(p.stats.plinko.n, 50);
  assert.equal(r.zurueck, r.baelle.reduce((a, b) => a + b.zurueck, 0)); assert.equal(p.bal, 1_000_000 + r.netto);
  const v = c.spiele(p, 'plinko', { einsatz: 100, risiko: 'hoch', anzahl: 500 }, T).result; assert.equal(v.baelle.length, 500); assert.equal(v.zurueck, v.baelle.reduce((a, b) => a + b.zurueck, 0));
  for (const n of [0, 501, 1.5, '3']) assert.throws(() => c.spiele(p, 'plinko', { einsatz: 100, risiko: 'mittel', anzahl: n }, T));
  p.bal = 500; assert.throws(() => c.spiele(p, 'plinko', { einsatz: 100, risiko: 'mittel', anzahl: 6 }, T), /reicht/);
});
test('Lexikon: Skins und Erfolge werden gesammelt, alte Konten funktionieren weiter', () => {
  const [c, p] = neu(); p.bal = 1e12;
  delete p.kurve; delete p.erfolge;
  const r = c.spiele(p, 'kiste', { kiste: 'neon' }, T).result;
  assert.ok(r.neuerSkin && r.erfolge.includes('erste') && r.erfolge.includes('reich10m'));
  for (let i = 0; i < 400; i++) c.spiele(p, 'kiste', { kiste: 'neon' }, T);
  const s = c.sicht(p, T);
  assert.equal(Object.values(s.skins).reduce((a, x) => a + x.n, 0), 401); assert.ok(s.erfolge.erste);
  assert.ok(c.sicht(p, T).nr > s.nr);
});
