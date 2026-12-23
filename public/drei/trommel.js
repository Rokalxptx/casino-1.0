// Ziehungsmaschine für Keno: Glaskugel, in der ein Gebläse die Kugeln durcheinanderwirbelt.
import { dauer, ruhig } from '../ui.js';
import { buehne3d } from './buehne.js';
import { studio } from './raeume.js';

const N = 34, R = 2, r = 0.33;
/** Gibt { zieh(n), an(), aus(), ende() } zurück. Ohne WebGL bleibt das Standbild stehen. */
export function trommel(el, farbe) {
  let b = null, weg = false, luft = false, laeuft = false, ruhe = 0, bahn;
  const kugeln = [], fluege = [], lager = new Map();
  const kugel = (n) => {
    if (!lager.has(n)) lager.set(n, b.M.zahlenkugel(n, farbe(n), 256));
    const k = lager.get(n);
    k.scale.setScalar(r);
    return k;
  };
  buehne3d(el, { fov: 22, von: [0, 0.9, 16.5], ziel: [0, 0.2, 0], weite: 6.8 }).then((x) => {
    if (!x) return;
    if (weg) return x.ende();
    b = x;
    const { T, M, szene } = b;
    el.querySelector('img').hidden = true;
    studio(b, Array.from({ length: 8 }, (_, i) => farbe(i * 10 + 1)), -3.1);
    const glas = (deckung) => new T.MeshPhysicalMaterial({ color: '#cfe4ff', roughness: 0.03, transparent: true, opacity: deckung, clearcoat: 1, envMapIntensity: 2, depthWrite: false });
    const add = (geo, m, px = 0, py = 0, pz = 0) => {
      const k = new T.Mesh(geo, m);
      k.position.set(px, py, pz);
      szene.add(k);
      return k;
    };
    const ring = (radius, dick) => new T.TorusGeometry(radius, dick, 14, 80);
    const gold = M.gold(0.2), lack = M.lack('#101116', 0.25);
    add(new T.SphereGeometry(R + 0.06, 64, 48), glas(0.13)).renderOrder = 3;
    add(new T.CylinderGeometry(1.25, 1.75, 0.55, 64), lack, 0, -2.33);
    add(ring(1.27, 0.06).rotateX(Math.PI / 2), gold, 0, -2.05);
    add(ring(1.76, 0.06).rotateX(Math.PI / 2), gold, 0, -2.58);
    add(ring(R + 0.08, 0.05), gold);
    add(new T.CylinderGeometry(0.46, 0.56, 0.26, 40, 1, true), gold, 0, R + 0.06);
    bahn = new T.CatmullRomCurve3([[0, 0.4, 0], [0, 2.2, 0], [0.12, 2.85, 0], [0.9, 3.1, 0], [2.2, 2.7, 0.2], [3.2, 1.2, 0.5], [3.7, -0.6, 0.9], [4, -3.4, 1.2]].map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(bahn.getPoints(80).slice(20)), 90, 0.42, 24, false), glas(0.17)).renderOrder = 4;
    for (const t of [0.42, 0.62, 0.8]) {
      const p = bahn.getPointAt(t), k = add(ring(0.44, 0.045), gold, p.x, p.y, p.z);
      k.lookAt(p.clone().add(bahn.getTangentAt(t)));
    }
    for (let i = 0; i < N; i++) {
      const n = 1 + ((i * 37) % 80), k = M.zahlenkugel(n, farbe(n), 256);
      k.scale.setScalar(r);
      k.position.set(Math.sin(i * 2.4) * 1.1, -1.2 + (i / N) * 2, Math.cos(i * 2.4) * 1.1);
      k.rotation.set(i, i * 2, 0);
      szene.add(k);
      kugeln.push({ k, v: new T.Vector3(), dx: Math.random() - 0.5, dz: Math.random() - 0.5 });
    }
    for (let i = 0; i < 240; i++) schritt(1 / 60);
    b.zeichne(); b.leerlauf();
    if (luft) los();
  });
  /** Ein Zeitschritt: Schwerkraft, Gebläse, Glaswand, Stöße untereinander. */
  function schritt(dt) {
    const d = new b.T.Vector3();
    for (const o of kugeln) {
      const p = o.k.position;
      o.v.y -= 9 * dt;
      if (luft) {
        const nah = Math.max(0, 1 - Math.hypot(p.x, p.z) / 1.1);
        o.v.y += (nah * 46 + 3) * dt;
        o.v.x += ((Math.random() - 0.5) * 60 - p.z * 3) * dt;
        o.v.z += ((Math.random() - 0.5) * 60 + p.x * 3) * dt;
      }
      o.v.multiplyScalar(1 - (luft ? 0.7 : 1.6) * dt);
      if (o.v.length() > 9) o.v.setLength(9);
      p.addScaledVector(o.v, dt);
      const a = p.length();
      if (a > R - r) {
        d.copy(p).divideScalar(a);
        p.copy(d).multiplyScalar(R - r);
        const s = o.v.dot(d);
        if (s > 0) o.v.addScaledVector(d, -s * 1.55);
      }
      o.k.rotation.x += (o.v.z * 1.6 + (luft ? o.dx : 0)) * dt;
      o.k.rotation.z -= (o.v.x * 1.6 + (luft ? o.dz : 0)) * dt;
    }
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const A = kugeln[i], B = kugeln[j], a = d.subVectors(B.k.position, A.k.position).length();
        if (a >= 2 * r || a === 0) continue;
        d.divideScalar(a);
        const weit = (2 * r - a) / 2, s = A.v.dot(d) - B.v.dot(d);
        A.k.position.addScaledVector(d, -weit);
        B.k.position.addScaledVector(d, weit);
        if (s > 0) { A.v.addScaledVector(d, -s * 0.8); B.v.addScaledVector(d, s * 0.8); }
      }
    }
  }
  function los() {
    if (!b || laeuft || ruhig()) return;
    laeuft = true; ruhe = 0;
    b.spiele((_, dt) => {
      schritt(dt / 2); schritt(dt / 2);
      for (const f of [...fluege]) {
        f.t += dt / 0.62;
        if (f.t >= 1) { b.szene.remove(f.k); fluege.splice(fluege.indexOf(f), 1); f.fertig(); continue; }
        bahn.getPointAt(f.t ** 1.15, f.k.position);
        f.k.rotation.set(0.1, Math.sin(f.t * 6) * 0.5, -f.t * 7);
      }
      ruhe = luft || fluege.length ? 0 : ruhe + dt;
      laeuft = ruhe < 2.2;
      return laeuft;
    });
  }
  return {
    an() { luft = true; los(); },
    aus() { luft = false; },
    /** Schießt die Kugel n durch das Rohr; erfüllt, wenn sie unten ankommt. */
    zieh: (n) => new Promise((fertig) => {
      if (!b || ruhig()) return setTimeout(fertig, dauer(60));
      const k = kugel(n);
      b.szene.add(k); fluege.push({ k, t: 0, fertig }); los();
    }),
    ende() { weg = true; b?.ende(); },
  };
}
