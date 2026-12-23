// Leuchtröhre von 0 bis 100 vor der Neonstadt. Der Würfel fliegt hoch, prallt auf und bleibt auf der gezogenen Zahl stehen.
import { dauer, ton } from '../ui.js';
import { buehne3d, klemme } from './buehne.js';
import { fleck, neonstadt, strahl } from './raeume.js';

const L = 9.2, X = (v) => -L / 2 + (v / 100) * L, Y = 0.75, AUF = Y + 0.3 + 0.44;
export async function wuerfelbahn(platz) {
  const b = await buehne3d(platz, { fov: 28, von: [0, 1.5, 14], ziel: [0, 2.35, 0], weite: 10.8 }); if (!b) return null;
  const { T, M, szene } = b; neonstadt(b);
  const add = (geo, m, x = 0, y = Y, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; szene.add(o); return o; };
  const licht = (f, k = 1.1) => new T.MeshBasicMaterial({ color: new T.Color(f).multiplyScalar(k), toneMapped: false }), stab = () => new T.CylinderGeometry(0.17, 0.17, 1, 28).rotateZ(Math.PI / 2);
  const gut = add(stab(), licht('#2dff97')), rot = add(stab(), licht('#ff2446', 0.85)), rot2 = add(stab(), licht('#ff2446', 0.85));
  const hof = (f) => { const o = new T.Mesh(new T.PlaneGeometry(1, 1.9), new T.MeshBasicMaterial({ color: f, transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false, map: M.leinwand(8, 64, (c) => { const g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#000'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 8, 64); }) })); o.position.set(0, Y, -0.35); szene.add(o); return o; }, hg = hof('#1fe08a'), hr = hof('#ff1f45'), hr2 = hof('#ff1f45');
  const glas = add(new T.CylinderGeometry(0.3, 0.3, L + 0.1, 40, 1, true).rotateZ(Math.PI / 2), new T.MeshPhysicalMaterial({ color: '#dfe8ff', roughness: 0.03, transparent: true, opacity: 0.16, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false })); glas.renderOrder = 3; glas.castShadow = false;
  for (const s of [-1, 1]) { const k = add(new T.CylinderGeometry(0.42, 0.42, 0.34, 48).rotateZ(Math.PI / 2), M.chrom(0.14), s * (L / 2 + 0.2)); add(new T.TorusGeometry(0.42, 0.045, 12, 48).rotateY(Math.PI / 2), M.gold(0.16), k.position.x - s * 0.17); const f = M.rundbox(0.34, 1.5, 0.5, 0.08, M.lack('#15101f', 0.2), 3); f.position.set(k.position.x, -0.05, 0); szene.add(f); }
  for (const v of [0, 25, 50, 75, 100]) {
    if (v % 100) add(new T.TorusGeometry(0.31, 0.03, 12, 44).rotateY(Math.PI / 2), M.chrom(0.12), X(v));
    const t = M.leinwand(256, 128, (c) => { c.font = '700 84px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#ff3d8f'; c.shadowBlur = 18; c.fillStyle = '#fff'; c.fillText(v, 128, 68); }), p = new T.Mesh(new T.PlaneGeometry(1.1, 0.55), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); p.position.set(X(v), Y - 0.72, 0.35); szene.add(p);
  }
  const tor = new T.Group(); tor.add(new T.Mesh(new T.TorusGeometry(0.44, 0.055, 14, 60).rotateY(Math.PI / 2), licht('#ffffff', 1.5))); tor.position.y = Y; szene.add(tor); tor.add(fleck(b, '#ffffff', 0, 0, 0.2, 1.7, 0.45));
  const w = M.wuerfel('#f4f3f8', '#ff2f7d'); w.scale.setScalar(0.44); w.position.set(X(50), AUF, 0); w.rotation.set(0, 0.55, 0); szene.add(w);
  const saeule = strahl(b, '#ffffff', [0, 7, 0], [0, Y, 0], 0.75, 0), unter = fleck(b, '#ffffff', X(50), Y + 0.3, 0.3, 2, 0.25);
  b.leerlauf();
  const lege = (o, h, von, bis) => { const l = Math.max(0.001, X(bis) - X(von)); for (const k of [o, h]) { k.visible = bis - von > 0.05; k.scale.x = l; k.position.x = (X(von) + X(bis)) / 2; } };
  return {
    grenze(c, hoch) { const g = hoch ? 100 - c : c; lege(gut, hg, hoch ? g : 0, hoch ? 100 : g); lege(rot, hr, hoch ? 0 : g, hoch ? g : 100); rot2.visible = hr2.visible = false; tor.position.x = X(g); saeule.material.opacity = 0; b.zeichne(); },
    async wirf(v, ok) {
      const von = w.position.x, ziel = X(v), T1 = dauer(1500) / 1000, prall = ziel + (Math.random() - 0.5) * 2.4 + (von > ziel ? 0.7 : -0.7), q0 = w.quaternion.clone(), achse = new T.Vector3(0.6, 0.35, -1).normalize(), d = new T.Quaternion(), ende = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), 0.35 + Math.random() * 0.5).multiply(M.wuerfelLage(1 + Math.floor(Math.random() * 6)));
      const stufen = [[0, 0.5, 3.1, von, Math.max(-L / 2, Math.min(L / 2, prall))], [0.5, 0.28, 1, 0, 0], [0.78, 0.14, 0.32, 0, 0], [0.92, 0.08, 0.08, 0, 0]]; let klang = 0; const misch = (a, c, u) => a + (c - a) * u, mitte = [stufen[0][4], misch(stufen[0][4], ziel, 0.72), misch(stufen[0][4], ziel, 0.94), ziel];
      saeule.material.opacity = 0;
      await b.spiele((t) => {
        const u = klemme(t / T1); let i = stufen.findIndex(([s, l]) => u < s + l); if (i < 0) i = 3; const [s, l, h] = stufen[i], x = klemme((u - s) / l);
        if (i > klang) { klang = i; ton.spiel([[380 - i * 50, 0, 0.06], [980, 0, 0.03]], 'triangle', 0.1 / i); }
        w.position.set(misch(i ? mitte[i - 1] : von, mitte[i], x), AUF + 4 * h * x * (1 - x), Math.sin(u * Math.PI) * 0.5);
        const rest = (1 - u) ** 1.5; d.setFromAxisAngle(achse, rest * 17); w.quaternion.copy(d).multiply(ende); if (u < 0.12) w.quaternion.slerp(q0, 1 - u / 0.12);
        unter.position.x = w.position.x; unter.material.opacity = 0.1; return u < 1;
      });
      const f = ok ? '#2dff97' : '#ff2f50'; saeule.material.color.set(f); saeule.material.opacity = 0.42; saeule.position.x = ziel; unter.material.color.set(f); unter.material.opacity = 0.75; b.zeichne();
    },
    ende: b.ende,
  };
}
