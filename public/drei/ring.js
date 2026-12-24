// Glücksräder von vorn: der Jackpot-Ring mit den Anteilen der Spieler und der Reaktor des Upgraders.
import { buehne3d } from './buehne.js';
import { fleck, staub } from './raeume.js';

const TAU = Math.PI * 2, R = 5;
/** Kamera genau von vorn: Der Rand (R) liegt immer auf dem Kreis des Rahmens, die Leinwand steht 20 % über. */
const vorn = async (platz) => {
  const b = await buehne3d(platz, { fov: 20, von: [0, 0, (R * 1.2) / Math.tan(Math.PI / 18)], ziel: [0, 0, 0] });
  if (b) { b.licht.position.set(-5, 9, 14); b.licht.intensity = 2.2; b.szene.environmentIntensity = 0.95; }
  return b;
};
const teil = (b, geo, m, z = 0, eltern = b.szene) => { const o = new b.T.Mesh(geo, m); o.position.z = z; o.castShadow = o.receiveShadow = true; eltern.add(o); return o; };
/** Ringstück ab Winkel von (oben = 0, im Uhrzeigersinn) mit Weite w. */
function stueck({ T }, innen, aussen, von, w, tiefe, fase = 0.07) {
  const s = new T.Shape(), a = Math.PI / 2 - von, e = a - w, ganz = w > TAU - 1e-4;
  s.absarc(0, 0, aussen, a, e, true);
  if (ganz) { const l = new T.Path(); l.absarc(0, 0, innen, 0, TAU, false); s.holes.push(l); } else { s.absarc(0, 0, innen, e, a, false); s.closePath(); }
  return new T.ExtrudeGeometry(s, { depth: tiefe, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelSegments: 3, curveSegments: Math.max(8, Math.ceil(w * 30)) });
}
const lampe = (T, f, k) => new T.MeshBasicMaterial({ color: new T.Color(f).multiplyScalar(k), toneMapped: false });

export async function jackpotrad(platz) {
  const b = await vorn(platz); if (!b) return null;
  const { T, M, szene } = b, rad = new T.Group(), schmuck = new T.Group(); szene.add(rad); rad.add(schmuck);
  const prof = (l, m, seg = 160) => { const o = teil(b, new T.LatheGeometry(l.map(([x, y]) => new T.Vector2(x, y)), seg).rotateX(Math.PI / 2), m); return o; };
  prof([[4.86, -0.4], [4.86, 0.5], [4.96, 0.62], [5.3, 0.62], [5.44, 0.46], [5.44, -0.4]], M.lack('#2a1206', 0.18, { side: T.DoubleSide }));
  for (const [r, d, z] of [[4.9, 0.07, 0.58], [5.4, 0.075, 0.5], [3.32, 0.1, 0.42]]) teil(b, new T.TorusGeometry(r, d, 14, 180), M.gold(0.16), z);
  prof([[3.3, 0.36], [3.05, 0.22], [2.7, -0.1], [0, -0.35]], M.mat('#1a1008', 0.6, 0, { side: T.DoubleSide, envMapIntensity: 0.15 }));
  // Strahlen im Kessel
  for (let i = 0; i < 40; i++) { const k = teil(b, new T.BoxGeometry(0.035, 0.9, 0.03), M.gold(0.3), 0.12); const w = (i / 40) * TAU; k.position.set(Math.sin(w) * 2.85, Math.cos(w) * 2.85, 0.1); k.rotation.set(0, 0, -w); }
  const birnen = Array.from({ length: 40 }, (_, i) => { const w = (i / 40) * TAU, k = teil(b, new T.SphereGeometry(0.095, 16, 12), lampe(T, '#ffe2a0', 1), 0.64); k.castShadow = false; k.position.x = Math.sin(w) * 5.14; k.position.y = Math.cos(w) * 5.14; return [k, fleck(b, '#ffb84a', k.position.x, k.position.y, 0.85, 0.75, 0.5)]; });
  const zeiger = new T.Group(), sp = new T.Shape(); sp.moveTo(0, -1.05); sp.lineTo(0.42, 0.1); sp.absarc(0, 0.12, 0.42, 0, Math.PI, false); sp.closePath();
  teil(b, new T.ExtrudeGeometry(sp, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 4, curveSegments: 24 }), M.gold(0.14), 0, zeiger); teil(b, new T.SphereGeometry(0.2, 24, 18), M.glas('#ff1f45', { emissive: '#ff1f45', emissiveIntensity: 0.5 }), 0.26, zeiger).position.y = 0.12; zeiger.position.set(0, 5.35, 0.85); szene.add(zeiger);
  let grenzen = [], schwung = 0, an = 0;
  b.takt.push((t) => { birnen.forEach(([k, f], i) => { const h = an ? (Math.floor(t * 14) + i) % 4 < 2 : (Math.floor(t * 5) + i) % 3 === 0; k.material.color.set('#ffe2a0').multiplyScalar(h ? 1.5 : 0.35); f.material.opacity = h ? 0.7 : 0.1; }); schwung *= 0.86; zeiger.rotation.z = schwung; });
  b.leerlauf();
  return {
    /** teile: [{ von, w, farbe }] in Bogenmaß. */
    male(teile) {
      for (const k of [...schmuck.children]) { schmuck.remove(k); k.geometry.dispose(); k.material.dispose(); }
      grenzen = teile.map((x) => x.von);
      if (!teile.length) for (let i = 0; i < 24; i++) { const w = (i / 24) * TAU; teil(b, stueck(b, 3.46, 4.74, w, TAU / 24, i % 2 ? 0.26 : 0.31), M.mat(i % 2 ? '#0e0a08' : '#3a0d14', 0.55, 0.1, { envMapIntensity: 0.22 }), 0, schmuck); teil(b, stueck(b, 3.46, 4.74, w - 0.006, 0.012, 0.36), M.gold(0.3), 0, schmuck); }
      for (const { von, w, farbe } of teile) { const c = new T.Color(farbe); teil(b, stueck(b, 3.46, 4.74, von, w, 0.34), M.mat(new T.Color(farbe).multiplyScalar(0.62), 0.4, 0.2, { emissive: c, emissiveIntensity: 0.14, envMapIntensity: 0.3, clearcoat: 0.2 }), 0, schmuck); if (w > 0.12) teil(b, stueck(b, 3.62, 3.7, von + 0.03, w - (w > 6.2 ? 0 : 0.06), 0.02, 0.01), lampe(T, '#ffffff', 0.9), 0.42, schmuck); }
      if (teile.length > 1) for (const { von } of teile) { const k = teil(b, M.rundbox(0.09, 1.34, 0.3, 0.04, M.chrom()).geometry, M.gold(0.12), 0.34, schmuck); k.position.x = Math.sin(von) * 4.1; k.position.y = Math.cos(von) * 4.1; k.rotation.z = -von; }
      b.zeichne();
    },
    /** Drehung im Uhrzeigersinn in Bogenmaß. Liefert true, wenn gerade ein Steg am Zeiger vorbeikam. */
    dreh(w) { const alt = -rad.rotation.z; rad.rotation.z = -w; const kam = grenzen.length > 1 && grenzen.some((g) => Math.floor((alt + g) / TAU) !== Math.floor((w + g) / TAU)); if (kam) schwung = 0.42; return kam; },
    feuer(x) { an = x; }, spiele: b.spiele, ende: b.ende,
  };
}

export async function reaktor(platz, farbe = '#2fe08a') {
  const b = await vorn(platz); if (!b) return null;
  const { T, M, szene } = b, stahl = M.mat('#20232c', 0.32, 0.9), dunkel = M.mat('#0b0c12', 0.42, 0.6);
  const prof = (l, m) => teil(b, new T.LatheGeometry(l.map(([x, y]) => new T.Vector2(x, y)), 180).rotateX(Math.PI / 2), m); dunkel.side = stahl.side = T.DoubleSide;
  prof([[4.08, 0.42], [4.16, 0.46], [4.2, 0.2], [4.72, 0.2], [4.76, 0.46], [5.02, 0.5], [5.16, 0.36], [5.2, -0.3]], stahl);
  prof([[4.08, 0.42], [3.9, 0.3], [3.5, -0.2], [2.4, -0.9], [0, -1.15]], dunkel);
  // Lamellen, die zur Mitte abfallen
  const lam = new T.InstancedMesh(new T.BoxGeometry(0.05, 1.25, 0.3), M.mat('#2c303c', 0.28, 0.95), 72), q = new T.Object3D(); for (let i = 0; i < 72; i++) { const w = (i / 72) * TAU; q.position.set(Math.sin(w) * 3.4, Math.cos(w) * 3.4, -0.12); q.rotation.set(0, 0, -w); q.updateMatrix(); lam.setMatrixAt(i, q.matrix); } lam.castShadow = true; szene.add(lam);
  const strich = new T.InstancedMesh(new T.BoxGeometry(0.035, 0.16, 0.04), lampe(T, '#cfd6ea', 0.8), 60); for (let i = 0; i < 60; i++) { const w = (i / 60) * TAU; q.position.set(Math.sin(w) * 4.9, Math.cos(w) * 4.9, 0.5); q.rotation.set(0, 0, -w); q.scale.set(1, i % 5 ? 0.6 : 1.3, 1); q.updateMatrix(); strich.setMatrixAt(i, q.matrix); } szene.add(strich);
  // Äußerer Zahnkranz mit Bolzen, dreht sich langsam
  const kranz = new T.Group(); szene.add(kranz); for (let i = 0; i < 24; i++) { const w = (i / 24) * TAU, k = teil(b, M.rundbox(0.5, 0.26, 0.34, 0.05, stahl, 2).geometry, i % 6 ? stahl : M.gold(0.2), 0.02, kranz); k.position.x = Math.sin(w) * 5.36; k.position.y = Math.cos(w) * 5.36; k.rotation.z = -w; }
  const kreis = new T.CatmullRomCurve3(Array.from({ length: 129 }, (_, i) => { const w = (i / 128) * TAU; return new T.Vector3(Math.sin(w) * 4.46, Math.cos(w) * 4.46, 0.3); })), SEG = 720, bogen = new T.TubeGeometry(kreis, SEG, 0.2, 14), hof = new T.TubeGeometry(kreis, SEG, 0.34, 10);
  teil(b, new T.TorusGeometry(4.46, 0.13, 12, 180), M.mat('#050508', 0.7, 0, { envMapIntensity: 0.1 }), 0.22);
  const bm = lampe(T, farbe, 1.15), hm = new T.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false }); const bo = teil(b, bogen, bm); bo.castShadow = false; const ho = new T.Mesh(hof, hm); szene.add(ho);
  const kern = fleck(b, '#ffffff', 0, 0, -0.6, 7, 0.24), licht = new T.PointLight('#ffffff', 16, 9, 1.4); licht.position.set(0, 0, 1.6); szene.add(licht);
  const nadel = new T.Group(), ns = new T.Shape(); ns.moveTo(0, 1.55); ns.lineTo(0.15, 0.3); ns.lineTo(0.3, 0); ns.lineTo(-0.3, 0); ns.lineTo(-0.15, 0.3); ns.closePath(); const nk = teil(b, new T.ExtrudeGeometry(ns, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 }), M.chrom(0.1), 0.72, nadel); nk.position.y = 3.42; const spitze = teil(b, new T.SphereGeometry(0.12, 20, 14), lampe(T, '#ffffff', 1.6), 0.92, nadel); spitze.position.y = 3.62; spitze.castShadow = false; const ns2 = fleck(b, '#ffffff', 0, 4.4, 1.1, 1.7, 0.6); nadel.add(ns2); szene.add(nadel);
  staub(b, { n: 60, farbe: '#ffffff', gr: 0.13, mitte: [0, 0, 1], weite: [7, 7, 0.6], tempo: 0.4 });
  let ist = 0, soll = 0, blitz = 0;
  const zeigBogen = () => { const s = Math.round(ist * SEG); bogen.setDrawRange(0, s * 14 * 6); hof.setDrawRange(0, s * 10 * 6); };
  b.takt.push((t) => { ist += (soll - ist) * 0.16; if (Math.abs(soll - ist) < 0.0008) ist = soll; zeigBogen(); kranz.rotation.z = t * 0.05; blitz *= 0.95; hm.opacity = 0.17 + Math.sin(t * 2.4) * 0.05 + blitz * 0.5; kern.material.opacity = 0.2 + Math.sin(t * 1.7) * 0.05 + blitz * 0.5; licht.intensity = 16 + blitz * 90; });
  b.leerlauf();
  return {
    chance(p) { soll = Math.min(1, Math.max(0, p)); if (!b.lebt) { ist = soll; b.zeichne(); } },
    farbe(f) { kern.material.color.set(f); licht.color.set(f); b.zeichne(); },
    nadel(w) { nadel.rotation.z = -w; b.zeichne(); },
    treffer(ja) { blitz = 1; if (!ja) { licht.color.set('#ff2f45'); kern.material.color.set('#ff2f45'); } }, ende: b.ende,
  };
}
