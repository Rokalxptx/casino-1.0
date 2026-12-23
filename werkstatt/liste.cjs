// Alle Bilder: Name -> [Szene, Kamera]. Die Szenen laufen im Browser und bekommen (T, M) = three.js und modelle.js.
const L = {};
const dreh = (bau, x = 0, y = 0, z = 0) => `(T, M) => { const g = ${bau}; g.rotation.set(${x}, ${y}, ${z}); const h = new T.Group(); h.add(g); return h; }`;
// Hilfen für zusammengesetzte Szenen, stehen jeder Szene als h() und stell() zur Verfügung.
const H = `const G = new T.Group(); const stell = (o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); G.add(o); return o; };`;
const szene = (t) => `(T, M) => { ${H} ${t} return G; }`;
const B = { w: 760, h: 570, fov: 26, rand: 0.92 };
const S = { w: 320, h: 320, von: [0.25, 0.22, 1] };
const spiel = (n, t, o = {}) => { L['spiel/' + n] = [szene(t), { ...B, ...o }]; };

spiel('roulette', 'const r = M.roulette(); r.rotor.rotation.y = 0.4; r.kugel.position.set(1.6, 0.62, 4.1); stell(r, 0, 0, 0);', { von: [0.15, 0.85, 1] });
spiel('rad', 'stell(M.gluecksrad(), 0, 0, 0, 0, -0.4);', { w: 700, h: 700, von: [0, 0.05, 1] });
spiel('blackjack', `stell(M.karte3d(25, 4), -1.1, 0.1, 0, -0.3, 0.25, 0.22); stell(M.karte3d(50, 4), 0.8, 0, 0.5, -0.3, 0.05, -0.12);
  ['#c8102e', '#c8102e', '#15151a', '#c8102e'].forEach((f, i) => stell(M.chip(f, i === 3 ? '100' : ''), 2.9, -2 + i * 0.2, 1.4, 0.25, i * 0.4, 0, 0.8)); stell(M.chip('#1d4ed8', '500'), 1.5, -1.75, 2.4, 1.05, 0, -0.3, 0.72);`);
spiel('poker', '[8, 9, 10, 11, 12].forEach((r, i) => { const a = (i - 2) * -0.2; stell(M.karte3d(26 + r, 4), Math.sin(-a) * 6, Math.cos(a) * 6 - 6, i * 0.06, 0, 0, a); }); G.rotation.set(-0.25, -0.3, 0);');
spiel('holdem', `[[12, -1, 0.1], [51, 1, -0.12]].forEach(([k, x, z], i) => stell(M.karte3d(k, 3.6), x, 0.9, i * 0.1, -0.25, 0, z)); const f = ['#15151a', '#0f8a4a', '#1d4ed8', '#c8102e'];
  [[-2.6, 5], [-0.9, 3], [0.9, 7], [2.7, 4]].forEach(([x, n], j) => { for (let i = 0; i < n; i++) stell(M.chip(f[j], i === n - 1 ? ['1K', '25', '500', '100'][j] : ''), x + Math.sin(i * 5 + j) * 0.05, -2.2 + i * 0.25, 1.6, 0, i + j, 0, 0.82); });`, { von: [0.1, 0.35, 1] });
spiel('slot', `const k = M.rundbox(7.6, 4.6, 1.2, 0.5, M.lack('#111114', 0.2)); stell(k, 0, 0, -0.6); const r = M.rundbox(7.8, 4.8, 0.8, 0.55, M.gold(0.18)); stell(r, 0, 0, -0.75);
  for (const x of [-2.35, 0, 2.35]) { stell(M.rundbox(2.15, 3.6, 0.3, 0.2, M.lack('#f3f3f6', 0.3)), x, 0, 0); const s = M.SYMBOL.sieben(); stell(s, x, 0, 0.5, 0, 0, 0, 0.74); }
  const st = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 3, 24), M.chrom()); stell(st, 4.5, 0.9, 0); stell(new T.Mesh(new T.SphereGeometry(0.45, 40, 30), M.lack('#d3122b', 0.1)), 4.5, 2.5, 0); G.rotation.y = -0.28;`);
spiel('slot5', `stell(M.SYMBOL.zero(), 0, 0.2, 0.6, 0, 0, 0, 1.25); stell(M.SYMBOL.diamant(), -2.8, 0.6, 0, 0, 0, 0.1, 0.9); stell(M.SYMBOL.kirsche(), 2.8, 0.7, 0, 0, -0.2, 0, 0.9); stell(M.SYMBOL.glocke(), 2.5, -1.8, 0.9, 0.1, 0, -0.2, 0.75); stell(M.SYMBOL.pflaume(), -2.3, -1.7, 0.9, 0, 0, 0, 0.72);`);
spiel('crash', `const r = M.rakete(); stell(r, 0.6, 0.6, 0, 0.15, 0.4, -0.75, 1.3); const f = new T.MeshBasicMaterial({ color: '#ff8a2a' }); [[0.5, 0], [0.42, 0.7], [0.32, 1.3], [0.2, 1.8], [0.12, 2.2]].forEach(([s, d], i) => { const m = new T.Mesh(new T.IcosahedronGeometry(s, 4), new T.MeshBasicMaterial({ color: ['#fff2c4', '#ffd05a', '#ff9a2e', '#ff6418', '#e0340c'][i] })); stell(m, -1.35 - d * 0.75, -1.35 - d * 0.8, 0); });`);
spiel('mines', `for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const b = (x === 1 && y === 1) || (x === 2 && y === 0); stell(M.rundbox(1.9, 1.9, 0.5, 0.25, M.lack(b ? '#0c3b2e' : '#26262d', 0.3)), (x - 1) * 2.1, (1 - y) * 2.1, 0); }
  stell(M.diamant('#1fd08a'), 0, 0.15, 0.95, 0.4, 0.2, 0, 0.55); stell(M.bombe(), 2.1, 2.2, 1.1, 0, 0, 0, 0.62); G.rotation.set(-0.55, -0.35, 0.05);`);
spiel('plinko', `const st = M.chrom(0.1); for (let r = 0; r < 6; r++) for (let i = 0; i <= r + 1; i++) { const m = new T.Mesh(new T.SphereGeometry(0.2, 32, 24), st); stell(m, (i - (r + 1) / 2) * 1.15, 2.6 - r, 0); }
  [['#ff2d6f', 0.4, 3.6], ['#ffb020', -0.95, 1.05], ['#8b5cff', 1.8, -0.35], ['#25d0ff', -2.2, -1.5]].forEach(([f, x, y]) => stell(new T.Mesh(new T.SphereGeometry(0.42, 48, 32), M.lack(f, 0.08)), x, y, 0.25)); ['#ff2d6f', '#ff8a2a', '#ffcc33', '#4a4a55', '#ffcc33', '#ff8a2a', '#ff2d6f'].forEach((f, i) => stell(M.rundbox(1.02, 0.6, 0.6, 0.16, M.lack(f, 0.25)), (i - 3) * 1.15, -3.5, 0)); G.rotation.y = -0.3;`);
spiel('baccarat', `stell(M.karte3d(6, 3.6), -1.9, 0.3, 0, -0.25, 0.35, 0.12); stell(M.karte3d(39 + 12, 3.6), -0.6, 0.1, 0.4, -0.25, 0.3, -0.03); stell(M.karte3d(13 + 7, 3.6), 1.9, 0.3, 0.2, -0.25, -0.3, -0.14); stell(M.chip('#0f8a4a', '1K'), 0.4, -1.9, 1.8, 1.1, 0, 0.2, 0.85); stell(M.chip('#7a3df0', '5K'), 1.6, -2.1, 1.6, 1.2, 0.2, -0.3, 0.85);`);
spiel('kiste', `stell(M.kiste('#8f1420', '#ff6a2c'), 0, -0.8, 0, 0, 0.5, 0, 1); stell(skin('karambit', 'blitz', '#061a3a', '#29c7ff', 41, 4), 0.2, 2.3, 0.2, 0, -0.2, 0.2, 0.75);`);
spiel('los', `const los = (a, b, t) => { const g = new T.Group(), tex = M.leinwand(900, 560, (c) => { const v = c.createLinearGradient(0, 0, 900, 560); v.addColorStop(0, a); v.addColorStop(1, b); c.fillStyle = v; c.fillRect(0, 0, 900, 560); c.fillStyle = '#fff'; c.font = '800 96px Geist'; c.letterSpacing = '-4px'; c.fillText(t, 44, 124); for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) { const q = c.createLinearGradient(44 + x * 276, 180 + y * 180, 304 + x * 276, 340 + y * 180); q.addColorStop(0, '#d9dbe2'); q.addColorStop(0.5, '#ffffff'); q.addColorStop(1, '#a9acb8'); c.fillStyle = q; c.beginPath(); c.roundRect(44 + x * 276, 180 + y * 180, 260, 160, 22); c.fill(); if (x === 1 - y) { c.fillStyle = '#0c0c10'; c.font = '700 74px Geist'; c.textAlign = 'center'; c.fillText('5.000', 174 + x * 276, 286 + y * 180); c.textAlign = 'left'; } } }); g.add(M.rundbox(4.5, 2.8, 0.06, 0.12, M.lack('#fff', 0.3))); const f = new T.Mesh(new T.PlaneGeometry(4.4, 2.74), M.lack('#fff', 0.3, { map: tex })); f.position.z = 0.04; g.add(f); return g; };
  stell(los('#0d7a45', '#063d2a', 'Glücksklee'), -0.5, 1.15, -0.5, -0.3, 0.3, 0.16); stell(los('#6a2df0', '#25106b', 'Wahnsinn'), 0.4, -0.55, 0.5, -0.3, 0.2, -0.08); stell(M.muenze(), 2.7, -1.7, 1.4, 0, -0.4, 0.2, 0.42);`);
spiel('bus', 'stell(M.bus(), 0, 0, 0, 0, -0.55);', { von: [0, 0.25, 1] });
spiel('rennen', `stell(M.hufeisen(), 0, 0, 0, -0.1, -0.35, 0.12, 1.3);`);
spiel('wuerfel', `stell(M.wuerfel('#e01230', '#ffffff'), -1.3, 0, 0, 0.35, 0.6, 0.12); stell(M.wuerfel('#e01230', '#ffffff'), 1.7, 0.4, -0.6, -1.1, 0.4, 0.5);`, { von: [0, 0.55, 1] });
spiel('sicbo', `const q = (n) => { const g = new T.Group(), w = M.wuerfel('#f6f6f2', '#0a0a0c'); w.quaternion.copy(M.wuerfelLage(n)); g.add(w); return g; }; stell(q(6), -1.4, 0, 0.3, 0, 0.5, 0); stell(q(5), 1.3, 0, 0.6, 0, -0.35, 0); stell(q(4), 0, 2.02, 0.35, 0, 0.9, 0);`, { von: [0, 0.6, 1] });
spiel('muenze', `stell(M.muenze(), -1.2, 0.5, 0, -0.15, 0.45, 0.1, 1.1); stell(M.muenze(), 1.9, -1, 1, 0.2 + Math.PI, 0.5, 0, 0.8);`);
spiel('keno', `[[7, '#c8102e', -2, -0.9, 0.3], [23, '#1d4ed8', 0, -1.1, 0.9], [80, '#0f8a4a', 2, -0.9, 0.2], [41, '#7a3df0', -1, 0.75, 0.1], [12, '#e08a00', 1.05, 0.75, 0.3], [66, '#15151a', 0, 2.35, 0]].forEach(([n, f, x, y, z], i) => stell(M.zahlenkugel(n, f), x, y, z, 0.05, (i % 3 - 1) * 0.16, 0));`);
spiel('turm', `const f = ['#1c2a5e', '#23408f', '#2a5bc4', '#2f7bff', '#5aa2ff']; for (let e = 0; e < 5; e++) for (let i = 0; i < 3; i++) { const g = (e === 0 && i === 1) || (e === 1 && i === 2) || (e === 2 && i === 1) || (e === 3 && i === 0); stell(M.rundbox(1.7, 0.9, 1.7, 0.2, g ? new T.MeshStandardMaterial({ color: '#4dffb0', emissive: '#1fe08a', emissiveIntensity: 0.9, roughness: 0.3 }) : M.lack(f[e], 0.18)), (i - 1) * 1.8, e - 2, 0); } stell(M.diamant('#1fd08a'), 0, 3.6, 0, 0.3, 0.2, 0, 0.6); G.rotation.y = 0.5;`, { von: [0, 0.35, 1] });
spiel('hilo', `stell(M.karte3d(39 + 6, 4.2), 0, 0, 0, -0.1, -0.3, 0); const p = (f, y, u) => { const o = M.platte([[-0.9, -0.5], [0, 0.6], [0.9, -0.5], [0.5, -0.5], [0, 0.06], [-0.5, -0.5]], 0.3, new T.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: 0.7, roughness: 0.3 })); stell(o, 2.6, y, 0.6, 0, -0.3, u ? Math.PI : 0, 1.2); }; p('#1fe08a', 1, false); p('#ff3d57', -1, true);`);

for (const n of ['sieben', 'bar', 'glocke', 'pflaume', 'zitrone', 'kirsche', 'zero', 'diamant']) L['symbol/' + n] = [`(T, M) => M.SYMBOL['${n}']()`, S];
L['teil/bombe'] = ['(T, M) => M.bombe()', { ...S, w: 240, h: 240 }];
L['teil/gem'] = ["(T, M) => { const g = M.diamant('#1fd08a'); g.rotation.set(0.35, 0.2, 0); const h = new T.Group(); h.add(g); return h; }", { ...S, w: 240, h: 240 }];
L['teil/rakete'] = ['(T, M) => { const g = M.rakete(); g.rotation.y = 0.35; const h = new T.Group(); h.add(g); return h; }', { w: 220, h: 360, von: [0, 0.05, 1] }];
L['teil/wuerfel'] = [dreh("M.wuerfel('#e01230', '#ffffff')", 0.3, 0.6), { ...S, w: 160, h: 160 }];
L['teil/muenze'] = [dreh('M.muenze()', 0, 0.4), { ...S, w: 200, h: 200 }];
const quelle = require('fs').readFileSync(require('path').join(__dirname, '../public/dinge.js'), 'utf8');
const { DINGE, KISTENFARBE } = new Function(quelle.replace(/export const/g, 'var') + '; return { DINGE, KISTENFARBE };')();
for (const [k, [a, b]] of Object.entries(KISTENFARBE)) L['kiste/' + k] = [dreh(`M.kiste('${a}', '${b}')`, 0, 0.5), { w: 440, h: 330, von: [0, 0.35, 1] }];
for (const [k, l] of Object.entries(DINGE)) l.forEach(([, art, muster, a, b], i) => { L[`ding/${k}-${i}`] = [dreh(`skin('${art}', '${muster}', '${a}', '${b}', ${i + k.length * 13}, ${[0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4][i]})`, 0, -0.32), { w: 420, h: 280, von: [0, 0.16, 1], rand: 0.97, q: 0.88 }]; });
module.exports = L;
