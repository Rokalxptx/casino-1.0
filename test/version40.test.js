import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';
import * as D from '../public/design.js';

test('Design: jeder Look ist vollständig gültig, Unfug fällt auf den Standard zurück', () => {
  for (const [k, [, l]] of Object.entries(D.LOOKS)) for (const [f, w] of Object.entries(l)) assert.equal(D.gueltig({ ...D.STANDARD, ...l })[f], w, `${k}.${f}`);
  for (const [k, v] of Object.entries(D.STANDARD)) for (const w of ['constructor', '#12', 'red', '#0b0620;x', null, 7, {}, ['aus']]) assert.equal(D.gueltig({ [k]: w })[k], v, k);
  assert.equal(D.gueltig({ grund: '#a1b2c3' }).grund, '#a1b2c3'); assert.deepEqual(D.gueltig(null), D.STANDARD);
});
test('Design: selbst gemischte Farben bleiben lesbar', () => {
  const l = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const grund of ['#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#c0a080']) for (const akzent of ['#000000', '#ffffff', '#0000ff', '#ff3df2']) {
    const [, g, , t] = D.farben({ ...D.STANDARD, thema: 'eigen', grund, akzent }), [a, b] = [l(g), l(t)].sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) > 7, `${grund} ${akzent} ${g} ${t}`);
  }
});
test('Design: zu jedem Tuch gibt es das Tischbild', () => {
  const css = readFileSync(new URL('../public/style.css', import.meta.url), 'utf8');
  for (const [, b] of css.matchAll(/url\((bilder\/tisch\/[\w-]+\.webp)\)/g)) assert.ok(existsSync(new URL('../public/' + b, import.meta.url)), b);
});

const T = Date.parse('2026-12-23T12:00:00Z');
const neu = () => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, c.neu('a', 'Anna', {}, T)]; };
test('Basketball: Quote ist der Kehrwert der Trefferchance', () => {
  const [c, p] = neu();
  for (const [wo, [z, n]] of Object.entries(O.KORB)) { let t = 0; for (let i = 0; i < 8000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'korb', { einsatz: 1200, wo }, T); t += r.ok; assert.equal(r.zurueck, r.ok ? (1200 * n) / z : 0); } assert.ok(Math.abs(t / 8000 - z / n) < 0.025, wo); }
  for (const wo of ['constructor', null, 'x']) assert.throws(() => c.spiele(p, 'korb', { einsatz: 1000, wo }, T));
});
test('Ballon: jeder Ausstieg ist fair, der letzte Stoß zahlt von selbst aus', () => {
  const [c, p] = neu();
  for (const [art, N] of Object.entries(O.BALLON)) for (const halt of [1, Math.floor(N / 2)]) {
    let lebt = 0; const runden = 6000;
    for (let i = 0; i < runden; i++) { p.bal = 1e9; let r; for (let k = 0; k < halt; k++) { r = c.spiele(p, 'ballon.pump', k ? {} : { einsatz: 1000, art }, T).result; if (r.knall) break; } if (!r.knall) { lebt++; const { result: q } = c.spiele(p, 'ballon.cash', {}, T); assert.ok(Math.abs(q.zurueck - (1000 * N) / (N - halt)) < 1); } assert.equal(p.ballon, null); }
    assert.ok(Math.abs(lebt / runden - (N - halt) / N) < 0.03, `${art} ${halt}`);
  }
  let max = false; for (let i = 0; i < 400 && !max; i++) { p.bal = 1e9; let r; do r = c.spiele(p, 'ballon.pump', p.ballon ? {} : { einsatz: 1000, art: 'party' }, T).result; while (!r.fertig); if (r.max) { max = true; assert.equal(r.zurueck, 10000); } }
  assert.ok(max); assert.throws(() => c.spiele(p, 'ballon.cash', {}, T)); assert.throws(() => c.spiele(p, 'ballon.pump', { einsatz: 1000, art: 'constructor' }, T));
});
test('Tresor: Auszahlungen ergeben über alle 1.000 Codes genau den Einsatz', () => {
  assert.equal(729 * O.TRESOR[0] + 243 * O.TRESOR[1] + 27 * O.TRESOR[2] + O.TRESOR[3], 2000);
  const [c, p] = neu(); let n1 = 0;
  for (let i = 0; i < 6000; i++) { p.bal = 1e9; const { result: r } = c.spiele(p, 'tresor', { einsatz: 1000, code: [1, 2, 3] }, T); n1 += r.n === 1; assert.equal(r.zurueck, 500 * O.TRESOR[r.n]); }
  assert.ok(Math.abs(n1 / 6000 - 0.243) < 0.025); for (const code of [null, [1, 2], [1, 2, 10], ['1', 2, 3], [1.5, 2, 3]]) assert.throws(() => c.spiele(p, 'tresor', { einsatz: 1000, code }, T));
});
