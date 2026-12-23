import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino } from '../src/casino.js';
import * as O from '../public/odds.js';
import { ab, stufe } from '../public/level.js';
import { ERFOLGE } from '../public/erfolge.js';
import { wert } from '../werkstatt/vulkan.mjs';

const speicher = () => {
  const m = new Map(), s = new Map();
  return { players: () => [...s.values()], save: (p) => s.set(p.id, structuredClone(p)), remove: (id) => s.delete(id), get: (k) => m.get(k), set: (k, v) => m.set(k, structuredClone(v)) };
};
const T = Date.parse('2026-12-23T10:00:00Z');
const neu = () => { const c = new Casino(speicher()); return [c, c.neu('a', 'Anna', {}, T)]; };

test('Vulkan: exakt gerechnet kommen 3,36 % mehr zurück, samt Wellen und Freispielen', () => {
  const s = O.VULKAN_CHANCE.reduce((a, b) => a + b), p = O.VULKAN_CHANCE.map((x) => x / s), f = p.slice(0, 6).map((x) => x / (1 - p[6]));
  const plan = (i, n) => O.vulkanPlan(i, n) / 10;
  const frei = wert(f, plan, O.VULKAN_FREI, () => 0);
  const ev = wert(p, plan, O.VULKAN_STUFEN, (c) => (c[6] >= O.VULKAN_BONUS ? O.VULKAN_SPINS * frei : 0));
  assert.ok(Math.abs(ev - 1.0336049) < 2e-6, `${ev}`);
});
test('Vulkan: Server rechnet, was er zeigt', () => {
  const [c, p] = neu(); p.bal = 1e10; let frei = 0;
  for (let i = 0; i < 3000; i++) {
    const vor = p.bal, { result: r } = c.spiele(p, 'vulkan', { einsatz: 1000 }, T); let z = 0;
    assert.equal(r.spins.length === O.VULKAN_SPINS + 1, r.spins[0].bonus); frei += r.spins[0].bonus;
    r.spins.forEach((q, j) => { let feld = q.feld; q.wellen.forEach((w, k) => {
      const n = (x) => feld.filter((y) => y === x).length, st = j ? O.VULKAN_FREI : O.VULKAN_STUFEN;
      assert.equal(w.mult, st[Math.min(k, 4)]); assert.equal(w.plus, w.weg.reduce((a, x) => a + O.vulkanPlan(x, n(x)), 0) * w.mult); z += w.plus;
      for (let s = 0; s < 6; s++) { const rest = feld.slice(s * 5, s * 5 + 5).filter((x) => !w.weg.includes(x)); assert.deepEqual(w.feld.slice(s * 5 + 5 - rest.length, s * 5 + 5), rest); }
      feld = w.feld;
    }); });
    assert.equal(r.zurueck, z * 100); assert.equal(p.bal, vor - 1000 + r.zurueck);
  }
  assert.ok(frei > 5 && frei < 90, `${frei} Freispiele`);
});
test('Hühnerstraße: jede Spur ist fair, Ablauf stimmt', () => {
  for (const [s, [v, u]] of Object.entries(O.HUHN)) for (let n = 1; n <= O.HUHN_SPUREN; n++) { const [a, b] = O.huhnPays(s, n); assert.equal(a * BigInt(v - u) ** BigInt(n), b * BigInt(v) ** BigInt(n)); }
  const [c, p] = neu(); let ok = 0, tot = 0;
  for (let i = 0; i < 2000; i++) {
    p.bal = 1e6; c.spiele(p, 'huhn.start', { einsatz: 1200, stufe: 'mittel' }, T);
    assert.throws(() => c.spiele(p, 'huhn.cash', {}, T)); assert.equal(c.sicht(p, T).imSpiel, 1200);
    const { result: r } = c.spiele(p, 'huhn.lauf', {}, T);
    if (r.boom) { tot++; assert.equal(p.huhn, null); } else { ok++; assert.equal(c.spiele(p, 'huhn.cash', {}, T).result.zurueck, 1440); }
  }
  assert.ok(Math.abs(tot / (ok + tot) - 1 / 6) < 0.035); assert.throws(() => c.spiele(p, 'huhn.lauf', {}, T));
  assert.throws(() => c.spiele(p, 'huhn.start', { einsatz: 100, stufe: 'constructor' }, T));
});
test('Mega-Rad: jede Quote zahlt im Schnitt 48/46 zurück', () => {
  assert.equal(O.MEGARAD.length, 53);
  const nochmal = O.MEGARAD.filter((f) => typeof f === 'string').reduce((a, f) => a + +f[1], 0);
  for (const m of O.MEGA_QUOTEN) assert.equal(O.MEGARAD.filter((f) => f === m).length * m, 48);
  assert.equal(53 - nochmal, 46);
  const [c, p] = neu(); p.bal = 1e10;
  for (let i = 0; i < 500; i++) { const { result: r } = c.spiele(p, 'megarad', { wetten: { 2: 100, 48: 300 } }, T); assert.equal(r.quote, O.MEGARAD[r.felder.at(-1)]); assert.equal(r.zurueck, (r.quote === 2 ? 200 : r.quote === 48 ? 14400 : 0) * r.mult); }
  for (const w of [{ 3: 100 }, { x2: 100 }, { 2: 1.5 }, {}]) assert.throws(() => c.spiele(p, 'megarad', { wetten: w }, T));
});
test('Kisten: jede Kiste ist im Schnitt ihren Preis wert, also ist auch das Battle fair', () => {
  for (const k of Object.keys(O.KISTEN)) assert.equal(O.KISTE_CHANCE.reduce((a, c, i) => a + c * O.kistenWert(k, i), 0), O.KISTEN[k].preis * 10_000);
  const [c, p] = neu(); let s = 0; const n = 6000;
  for (let i = 0; i < n; i++) {
    p.bal = 1e10; const { result: r } = c.spiele(p, 'battle', { kisten: ['hinterhof', 'spaeti'], gegner: 2, verrueckt: i % 2 === 0 }, T);
    assert.equal(r.summen[r.sieger], (r.verrueckt ? Math.min : Math.max)(...r.summen)); assert.equal(r.zurueck, r.sieger === 0 ? r.topf : 0); assert.equal(r.skins.length, r.sieger === 0 ? 6 : 0); s += r.sieger === 0;
  }
  assert.ok(Math.abs(s / n - 1 / 3) < 0.03, `${s / n}`); assert.ok(Object.keys(p.skins).length > 5);
  for (const d of [{ kisten: [], gegner: 1 }, { kisten: ['toString'], gegner: 1 }, { kisten: ['spaeti'], gegner: 4 }, { kisten: Array(7).fill('spaeti'), gegner: 1 }]) assert.throws(() => c.spiele(p, 'battle', d, T));
});
test('Upgrader: Chance ist Einsatz durch Wert', () => {
  const [c, p] = neu(); let ok = 0; const w = O.kistenWert('neon', 5), n = 8000;
  for (let i = 0; i < n; i++) { p.bal = 1e8; const { result: r } = c.spiele(p, 'upgrade', { kiste: 'neon', ding: 5, einsatz: Math.round(w / 4) }, T); assert.equal(r.ok, r.lage < r.chance); assert.equal(r.zurueck, r.ok ? w : 0); ok += r.ok; }
  assert.ok(Math.abs(ok / n - 0.25) < 0.02); assert.ok(p.skins['neon-5'].n === ok);
  assert.throws(() => c.spiele(p, 'upgrade', { kiste: 'neon', ding: 5, einsatz: w }, T)); assert.throws(() => c.spiele(p, 'upgrade', { kiste: 'neon', ding: 11, einsatz: 100 }, T));
});
test('Pfand gibt es nur für Pleitegeier und nicht im Sekundentakt', () => {
  const [c, p] = neu();
  assert.throws(() => c.spiele(p, 'pfand', { n: 20 }, T)); p.bal = 50;
  assert.throws(() => c.spiele(p, 'pfand', { n: 21 }, T)); assert.equal(c.spiele(p, 'pfand', { n: 2 }, T).result.plus, 50); assert.equal(p.bal, 100);
  p.bal = 0; assert.throws(() => c.spiele(p, 'pfand', { n: 20 }, T + 3000)); assert.equal(c.spiele(p, 'pfand', { n: 20 }, T + 9000).result.plus, 500);
});
test('Level steigen mit Runden, Erfolgen und Skins; Erfolge verkraften jedes Ergebnis', () => {
  assert.equal(stufe({}), 1); assert.equal(stufe({ stats: { a: { n: ab(7) } } }), 7); assert.equal(stufe({ stats: { a: { n: ab(7) - 1 } } }), 6);
  for (const e of Object.values(ERFOLGE)) assert.equal(!!e.pruefe({ stats: {}, bal: 5 }, { plus: 100 }), false, e.name);
});
