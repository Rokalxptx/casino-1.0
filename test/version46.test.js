import test from 'node:test';
import assert from 'node:assert/strict';
import { Casino, MAX_KONTO, vermoegen } from '../src/casino.js';

const T = Date.parse('2026-12-23T12:00:00Z'), TAG = 86400e3;
const neu = (...n) => { const m = {}; const c = new Casino({ players: () => [], save() {}, remove() {}, get: (k) => m[k], set: (k, v) => { m[k] = v; } }); return [c, ...n.map((x) => c.neu(x, x.toUpperCase() + 'nna', {}, T))]; };

test('Admin: steht in keiner Rangliste, hat allein Rechte und gibt es nur einmal', () => {
  const [c] = neu(), z = c.legeAdminAn('z', { salt: 's', hash: 'h' }, T), a = c.neu('a', 'Anna', {}, T);
  assert.ok(z.admin && !a.admin && !a.chef); assert.equal(c.legeAdminAn('y', { hash: 'neu' }, T), z); assert.equal(z.hash, 'neu'); assert.equal(c.players.size, 2);
  c.adminGeld(z, 1e12, T); let t = c.tafel(T); assert.deepEqual(t.jetzt.map((p) => p.id), ['a']); assert.deepEqual(t.woche.map((p) => p.id), ['a']);
  t = c.tafel(T + 8 * TAG); for (const x of [...t.tage.map((q) => q.stand), ...t.wochen.map((q) => q.liste)]) assert.ok(x.every((p) => p.id !== 'z')); assert.notEqual(t.koenig, 'z');
  const [d] = neu('b'), x = d.neu('x', 'admin', {}, T); assert.equal(d.legeAdminAn('z', {}, T), x); assert.ok(x.admin); assert.equal(x.name, 'Admin'); assert.equal(d.players.size, 2);
  const [e, f] = neu('f'); e.legeAdminAn('z', {}, T); e.loescheSelbst(f); assert.equal(e.leute().length, 0);
});
test('Admin: Geld geben und abziehen, nie unter null, zählt nicht für die Woche, alles im Protokoll', () => {
  const [c, a] = neu('a'), z = c.legeAdminAn('z', {}, T);
  assert.equal(c.adminGeld(a, 500_00, T), 500_00); assert.equal(a.bal, 1_050_000); assert.equal(vermoegen(a) - a.wocheStart, 0);
  assert.equal(c.adminGeld(a, -9e9, T), -1_050_000); assert.equal(a.bal, 0); assert.throws(() => c.adminGeld(a, -1, T), /nichts auf dem Konto/);
  for (const x of [0, NaN, 1.5, '5', null, Infinity]) assert.throws(() => c.adminGeld(a, x, T));
  c.adminGeld(a, 9e15, T); assert.equal(a.bal, MAX_KONTO); assert.throws(() => c.adminGeld(a, 1, T), /passt/);
  c.adminLog({ tun: 'passwort', wen: 'Anna' }, T);
  assert.ok(c.feed.filter((m) => m.art === 'admin').every((m) => m.admin)); assert.equal(c.feed.find((m) => m.art === 'neu').admin, undefined);
  const { protokoll, spieler } = c.adminSicht(T); assert.deepEqual(protokoll.map((m) => m.tun), ['passwort', 'gibt', 'nimmt', 'gibt', 'da']); assert.ok(spieler[0].admin); assert.ok(!JSON.stringify(spieler).includes('hash'));
  c.spiele(z, 'roulette', { wetten: { rot: 1000 } }, T); const r = c.adminSicht(T).protokoll[0]; assert.equal(r.art, 'runde'); assert.equal(r.spiel, 'roulette');
  c.spiele(z, 'tisch.setz', { wetten: { rot: 90_000 }, nr: c.tisch.nr }, T); c.spiele(a, 'tisch.setz', { wetten: { rot: 90_000 }, nr: c.tisch.nr }, T); assert.equal(c.adminSicht(T).spieler.find((p) => p.id === 'a').imSpiel, 90_000);
  assert.equal(c.sicht(a, T).admin, false); assert.ok(!('chef' in c.sicht(a, T)));
  c.entferne('a'); assert.ok(c.feed.every((m) => m.wen !== a.name));
});
test('Alte Chef-Rolle und fremde Admin-Rechte verschwinden beim Start', () => {
  const alt = [{ id: 'a', name: 'Anna', chef: true }, { id: 'b', name: 'Ben', admin: true, chef: false }, { id: 'z', name: 'Admin', admin: true, chef: false }], weg = [];
  const c = new Casino({ players: () => alt, save: (p) => weg.push(p.id), remove() {}, get: () => undefined, set() {} });
  assert.deepEqual([...c.players.values()].map((p) => [p.name, !!p.admin, 'chef' in p]), [['Anna', false, false], ['Ben', false, false], ['Admin', true, false]]); assert.deepEqual(weg, ['a', 'b', 'z']);
});
