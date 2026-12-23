import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, vermoegen } from '../src/casino.js';
import { GEWERTET } from '../src/arena.js';
import { MESSBAR, PREISE, RAENGE, elo, rangVon, rundenPunkte, summe, tagesspiel } from '../public/liga.js';

const T = Date.parse('2026-12-23T12:00:00Z'), TAG = 86400e3;
const neu = (...n) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = structuredClone(v); } }); return [c, ...n.map((x) => c.neu(x, x.toUpperCase() + 'nna', {}, T))]; };
const geldGesamt = (c) => [...c.players.values()].reduce((a, p) => a + vermoegen(p), 0);
/** Lässt eine Runde mit festem Ausgang zählen, ohne Geld zu bewegen. */
const runde = (c, p, spiel, mal, t = T) => c.arena.zaehle(p, { fertig: true, spiel, gesetzt: 100, zurueck: 100 * mal }, t);
const kampf = (c, a, b, d = {}) => { const { result } = c.spiele(a, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 100_00, ...d }, T); c.spiele(b, 'kampf.an', { id: result.id }, T); return result.id; };

test('Wertung: Elo ist ein Nullsummenspiel, Ränge steigen, Tagesspiel wechselt täglich', () => {
  assert.deepEqual(elo(1000, 1000, 1), [1016, 984]); assert.deepEqual(elo(1000, 1000, 0.5), [1000, 1000]);
  for (const e of [0, 0.5, 1]) { const [a, b] = elo(1240, 990, e); assert.equal(a + b, 2230); }
  assert.equal(RAENGE[rangVon(1000)][0], 'Bronze'); assert.equal(rangVon(0), 0); assert.equal(rangVon(5000), RAENGE.length - 1);
  for (let i = 0, t = '2026-12-23'; i < 40; i++) { const n = new Date(Date.parse(t + 'T12:00:00Z') + TAG).toISOString().slice(0, 10); assert.notEqual(tagesspiel(t), tagesspiel(n)); assert.ok(MESSBAR.includes(tagesspiel(t))); t = n; }
  assert.equal(rundenPunkte({ gesetzt: 100, zurueck: 250 }), 250);
});
test('Herausforderung: Sieger bekommt beide Einsätze, kein Cent geht verloren, Gegnerpunkte bleiben verdeckt', () => {
  const [c, a, b] = neu('a', 'b'), vor = geldGesamt(c); const id = kampf(c, a, b, { an: 'b' });
  assert.equal(a.bal, 990_000); assert.equal(vermoegen(a), 1_000_000); assert.equal(geldGesamt(c), vor);
  runde(c, a, 'slot', 2); runde(c, a, 'crash', 50); runde(c, a, 'slot', 0);
  let s = c.sicht(b, T).arena.kaempfe[0]; assert.equal(s.er, null); assert.equal(s.erN, 2); assert.deepEqual(c.sicht(a, T).arena.kaempfe[0].ich, [200, 0]);
  runde(c, b, 'slot', 1); runde(c, b, 'slot', 0); runde(c, b, 'slot', 0); runde(c, b, 'slot', 99);
  s = c.sicht(b, T).arena.kaempfe[0]; assert.deepEqual(s.er, [200, 0]); assert.equal(s.ich.length, 3);
  runde(c, a, 'slot', 0);
  assert.equal(c.arena.kaempfe.length, 0); assert.equal(a.bal, 1_010_000); assert.equal(b.bal, 990_000); assert.equal(geldGesamt(c), vor); assert.equal(a.einlage, 0);
  assert.deepEqual([a.w, b.w], [1016, 984]); assert.deepEqual(a.bilanz.b, { s: 1, n: 0 }); assert.equal(a.kpost.at(-1).e, 1); assert.equal(b.kpost.at(-1).e, 0); assert.equal(c.feed[0].art, 'kampf');
  assert.throws(() => c.spiele(b, 'kampf.an', { id }, T), /Zu spät/); c.spiele(a, 'kampf.gelesen', {}, T); assert.equal(a.kpost.length, 0);
});
test('Herausforderung: Gleichstand, Ablehnen, Zurückziehen und Fristen geben Geld korrekt zurück', () => {
  const [c, a, b, x] = neu('a', 'b', 'x'), vor = geldGesamt(c); kampf(c, a, b);
  for (let i = 0; i < 3; i++) for (const p of [a, b]) runde(c, p, 'slot', 1);
  assert.equal(c.arena.kaempfe[0].runden, 4); assert.equal(a.kpost.at(-1).art, 'mehr'); assert.equal(c.sicht(a, T).arena.kaempfe[0].er, null);
  for (let i = 0; i < 10; i++) for (const p of [a, b]) runde(c, p, 'slot', 1);
  assert.equal(c.arena.kaempfe.length, 0);
  assert.deepEqual([a.bal, b.bal, a.w], [1e6, 1e6, 1000]);
  const o = c.spiele(a, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 500, an: 'b' }, T).result.id;
  assert.throws(() => c.spiele(x, 'kampf.an', { id: o }, T)); assert.throws(() => c.spiele(x, 'kampf.weg', { id: o }, T)); assert.throws(() => c.spiele(a, 'kampf.an', { id: o }, T));
  assert.equal(c.sicht(x, T).arena.kaempfe.length, 0); assert.ok(c.sicht(b, T).arena.kaempfe[0].fuerMich);
  c.spiele(b, 'kampf.weg', { id: o }, T); assert.equal(a.bal, 1e6); assert.equal(a.kpost.at(-1).art, 'nein');
  c.spiele(a, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 500 }, T); assert.equal(c.naechste(), T + TAG); c.pruefe(T + TAG); assert.equal(a.bal, 1e6); assert.equal(a.kpost.at(-1).art, 'keiner');
  kampf(c, a, b); runde(c, b, 'slot', 1); c.pruefe(T + TAG); assert.equal(b.bal, 1e6 + 100_00); assert.equal(geldGesamt(c), vor); assert.equal(c.naechste(), Infinity);
});
test('Herausforderung: falsche Eingaben, laufende Runden, Admin, Löschen und Wertungsgrenze', () => {
  const [c, a, b] = neu('a', 'b'), z = c.legeAdminAn('z', {}, T), n = (d) => () => c.spiele(a, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 500, ...d }, T);
  for (const d of [{ spiel: 'jackpot' }, { spiel: 'constructor' }, { runden: 4 }, { einsatz: 0 }, { einsatz: 2e6 }, { einsatz: 1.5 }, { an: 'a' }, { an: 'z' }, { an: 'weg' }]) assert.throws(n(d));
  assert.equal(a.bal, 1e6); assert.throws(() => c.spiele(z, 'turnier.rein', {}, T), /Admin/); assert.throws(() => c.spiele(z, 'kampf.neu', {}, T), /Admin/);
  c.spiele(a, 'mines.start', { einsatz: 100, minen: 3 }, T); kampf(c, a, b, { spiel: 'mines' }); runde(c, a, 'mines', 50); assert.deepEqual(c.arena.kaempfe[0].p.a, []); runde(c, a, 'mines', 1); assert.deepEqual(c.arena.kaempfe[0].p.a, [100]);
  const bal = b.bal; c.entferne('a'); assert.equal(b.bal, bal + 100_00); assert.equal(b.einlage, 0); assert.equal(c.arena.kaempfe.length, 0);
  const [d, e, f] = neu('e', 'f'); for (let i = 0; i < 8; i++) { kampf(d, e, f); for (let j = 0; j < 3; j++) { runde(d, e, 'slot', 1); runde(d, f, 'slot', 0); } if (i === GEWERTET - 1) assert.ok(e.w > 1050); }
  assert.equal(e.gewertet.n.f, GEWERTET); assert.equal(e.w + f.w, 2000); assert.equal(e.bilanz.f.s, 8);
  for (let i = 0; i < 5; i++) d.spiele(e, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 100 }, T); assert.throws(() => d.spiele(e, 'kampf.neu', { spiel: 'slot', runden: 3, einsatz: 100 }, T), /Fünf/);
});
test('Turnier: zehn Runden zählen, Preise beim Tageswechsel, neues Turnier am nächsten Tag', () => {
  const [c, a, b, x] = neu('a', 'b', 'x'), s = c.sicht(a, T).arena.turnier.spiel; assert.equal(s, tagesspiel('2026-12-23')); assert.equal(c.sicht(a, T).arena.turnier.liste.length, 3);
  for (const h of c.arena.turnier.haus) h.p = [100];
  runde(c, a, s, 900); assert.equal(c.arena.stand().length, 3); c.spiele(a, 'turnier.rein', {}, T); assert.throws(() => c.spiele(a, 'turnier.rein', {}, T), /schon dabei/); c.spiele(b, 'turnier.rein', {}, T); c.spiele(x, 'turnier.rein', {}, T);
  for (let i = 0; i < 12; i++) runde(c, a, s, 2); runde(c, b, s, 5);
  assert.equal(c.arena.stand()[0].s, 2000); assert.equal(summe(c.sicht(a, T).arena.turnier.meine), 2000); assert.ok(c.arena.anstoss.has('b'));
  const t = c.tafel(T + TAG); assert.equal(a.bal, 1e6 + PREISE[0]); assert.equal(b.bal, 1e6 + PREISE[1]); assert.equal(x.bal, 1e6); assert.equal(a.pokale, 1); assert.ok(a.w > 1000 && b.w < 1000 && x.w === undefined);
  assert.equal(t.turniere[0].liste[0].id, 'a'); assert.equal(t.liga[0].id, 'a'); assert.equal(t.tage[0].stand[0].v, 1e6 + PREISE[0]); assert.notEqual(c.sicht(a, T + TAG).arena.turnier.spiel, s); assert.equal(c.sicht(a, T + TAG).arena.turnier.meine, null);
});
test('Wochenspitze: wer überholt, wird gemeldet, aber nicht dauernd', () => {
  const [c, a, b] = neu('a', 'b'); a.bal += 100; c.merke(a, { fertig: true, spiel: 'slot', gesetzt: 100, zurueck: 200, netto: 100 }, T); assert.equal(c.feed[0].art, 'spitzeneu');
  b.bal += 500; c.merke(b, { fertig: true, spiel: 'slot', gesetzt: 100, zurueck: 200, netto: 100 }, T + 700e3); assert.equal(c.feed[0].art, 'spitze'); assert.equal(c.feed[0].gegen, a.name); assert.equal(a.kpost.at(-1).art, 'spitze');
  const n = c.feed.length; a.bal += 900; c.merke(a, { fertig: true, spiel: 'slot', gesetzt: 100, zurueck: 200, netto: 100 }, T + 720e3); assert.equal(c.feed.length, n);
});
