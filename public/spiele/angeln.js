import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { KOEDER } from '../odds.js';
import { FISCHE, FISCHFARBE, FISCHSTUFE, gewicht } from '../fische.js';
import { aus, buehne3d, klemme } from '../drei/buehne.js';
import { seeufer } from '../drei/raeume.js';

const NAME = { wurm: 'Wurm', blinker: 'Blinker', dynamit: 'Dynamit' };
const TEXT = { wurm: 'Ruhig: Zwei von drei Würfen bringen etwas Lebendiges.', blinker: 'Für Größeres: Etwa jeder zweite Wurf fängt, bis zu 40,2×.', dynamit: 'Verboten und laut: Meistens Schrott, aber bis zu 78,2×.' };
const P = [-0.3, 0, -1.6], SPITZE = [1.15, 3.1, 2.1], ZEIG = [0, 2.05, 2.4];

export default function (el, ctx) {
  let koeder = merke('koeder') in KOEDER ? merke('koeder') : 'wurm', warten = false, weg = false, b = null;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see">${bild('spiel/angeln', 'Fisch am Haken')}<div class="fang" hidden></div></div><ol class="fangtafel" aria-label="Quoten"></ol></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Köder">${Object.keys(KOEDER).map((k) => html`<button role="radio" data-k="${k}">${NAME[k]}</button>`)}</div><p class="info"></p><button class="haupt">Auswerfen</button><a href="#lexikon" class="link sammlung"></a></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), karte = $('.fang', el); $('.pult', el).prepend(e.el);
  function zeige(getroffen) {
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === koeder); x.disabled = warten; }); e.sperre(warten); knopf.disabled = warten;
    $('.pult .info', el).textContent = TEXT[koeder];
    $('.sammlung', el).textContent = `${Object.keys(ctx.ich.fische).length} von ${FISCHE.length} Arten gefangen`;
    const { n, q } = KOEDER[koeder];
    $('.fangtafel', el).innerHTML = FISCHSTUFE.map((s, i) => html`<li style="--f:${FISCHFARBE[i]}" class="${getroffen === i ? 'an' : ''}"><small>${s}</small><b>${q[i] % 10 ? komma(q[i] / 10) : q[i] / 10}×</b><small>${String(n[i] / 10).replace('.', ',')} %</small></li>`).join('');
  }

  /* ---------- Der See bei Nacht ---------- */
  let wasser, ruhe, pose, stab, schnur, laterne, ufer, kraus, licht, tropfen, ringe = [], fang = null, aufgabe = null, nr = 0, sicht = true, biegung = 0, zeit = 0;
  const welle = (x, z, t) => Math.sin(x * 0.55 + t * 0.9) * 0.05 + Math.sin(z * 0.8 - t * 1.15 + x * 0.25) * 0.045 + Math.sin((x + z) * 1.7 + t * 1.9) * 0.018;
  function welt() {
    const { T, M, szene } = b, zufall = (a, c) => a + Math.random() * (c - a);
    b.licht.color.set('#a9c4ff'); b.licht.intensity = 1.7; b.licht.position.set(-6, 11, -4); szene.environmentIntensity = 0.55;
    const himmel = M.leinwand(2048, 1024, (c) => {
      const v = c.createLinearGradient(0, 0, 0, 1024); v.addColorStop(0, '#02040c'); v.addColorStop(0.45, '#071430'); v.addColorStop(0.72, '#153057'); v.addColorStop(1, '#2a4a6e'); c.fillStyle = v; c.fillRect(0, 0, 2048, 1024);
      for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() ** 2.4})`; c.beginPath(); c.arc(Math.random() * 2048, Math.random() * 720, Math.random() ** 3 * 2.4 + 0.5, 0, 7); c.fill(); }
      const mx = 760, my = 615, h = c.createRadialGradient(mx, my, 40, mx, my, 420); h.addColorStop(0, 'rgba(210,225,255,.5)'); h.addColorStop(0.2, 'rgba(150,185,255,.17)'); h.addColorStop(1, 'rgba(120,160,255,0)'); c.fillStyle = h; c.fillRect(0, 0, 2048, 1024);
      c.fillStyle = '#f3f1e2'; c.beginPath(); c.arc(mx, my, 62, 0, 7); c.fill(); c.fillStyle = 'rgba(150,150,140,.28)'; for (const [x, y, r] of [[-18, -14, 15], [20, 8, 19], [-10, 26, 9], [26, -26, 7], [-34, 12, 8]]) { c.beginPath(); c.arc(mx + x, my + y, r, 0, 7); c.fill(); }
      for (const [f, y, a, s] of [['#0c2038', 700, 70, 0.0042], ['#071524', 760, 46, 0.0071]]) { c.fillStyle = f; c.beginPath(); c.moveTo(0, 1024); for (let x = 0; x <= 2048; x += 8) c.lineTo(x, y - Math.sin(x * s + y) * a - Math.sin(x * s * 2.7) * a * 0.4); c.lineTo(2048, 1024); c.fill(); }
      c.fillStyle = '#040b14'; for (let x = -10; x < 2060; x += 17 + Math.random() * 15) { const g = 50 + Math.random() * 85, u = 812; for (let k = 0; k < 4; k++) { const w = (12 + k * 7) * (g / 100), y = u - g + k * g * 0.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + g * 0.36); c.lineTo(x - w, y + g * 0.36); c.fill(); } } c.fillRect(0, 806, 2048, 218);
    });
    const hinten = new T.Mesh(new T.PlaneGeometry(64, 32), new T.MeshBasicMaterial({ map: himmel, toneMapped: false })); hinten.position.set(0, 9.4, -27); szene.add(hinten);
    const geo = new T.PlaneGeometry(64, 34, 84, 48); geo.rotateX(-Math.PI / 2); ruhe = geo.attributes.position.array.slice();
    // Feine Kräusel als Relief, zwei Lagen wandern gegeneinander über die großen Wellen
    kraus = M.leinwand(512, 512, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 512, 512); c.filter = 'blur(2.5px)'; for (let i = 0; i < 1500; i++) { const x = Math.random() * 512, y = Math.random() * 512, w = 12 + Math.random() * 46; c.strokeStyle = i % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)'; c.lineWidth = 1.5 + Math.random() * 3; for (const [dx, dy] of [[0, 0], [-512, 0], [512, 0], [0, -512], [0, 512]]) { c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(x + dx + w / 2, y + dy - 5, x + dx + w, y + dy); c.stroke(); } } }); kraus.colorSpace = T.NoColorSpace; kraus.wrapS = kraus.wrapT = T.RepeatWrapping; kraus.repeat.set(15, 8);
    wasser = new T.Mesh(geo, M.mat('#073048', 0.3, 0.1, { envMapIntensity: 0.14, bumpMap: kraus, bumpScale: 0.55 })); wasser.position.z = -10; wasser.receiveShadow = true; szene.add(wasser);
    const spur = M.leinwand(256, 1024, (c) => { for (let i = 0; i < 900; i++) { const y = Math.random() * 1024, w = 14 + (y / 1024) * 95; c.fillStyle = `rgba(220,232,255,${Math.random() * 0.34})`; c.fillRect(128 + (Math.random() + Math.random() - 1) * w, y, 5 + Math.random() * 28, 1.5 + (y / 1024) * 3); } });
    licht = new T.Mesh(new T.PlaneGeometry(7, 26), new T.MeshBasicMaterial({ map: spur, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); licht.rotation.x = -Math.PI / 2; licht.position.set(-5.6, 0.13, -13); szene.add(licht);
    // Steg mit Laterne, Schilf am Rand
    const holz = ['#5b4028', '#4d3520', '#664a30']; for (let i = 0; i < 7; i++) { const d = M.rundbox(6.6, 0.16, 0.62, 0.05, M.mat(holz[i % 3], 0.85), 2); d.position.set(0.3 + zufall(-0.06, 0.06), 0.34, 3.7 + i * 0.68); d.rotation.y = zufall(-0.012, 0.012); szene.add(d); }
    for (const x of [-2.7, 3.3]) { const q = new T.Mesh(new T.CylinderGeometry(0.17, 0.19, 1.9, 20), M.mat('#3b2817', 0.9)); q.position.set(x, 0.3, 3.55); q.castShadow = true; szene.add(q); }
    laterne = new T.PointLight('#ffb257', 26, 13, 1.7); laterne.position.set(-2.7, 1.62, 3.55); szene.add(laterne);
    ufer = seeufer(b, welle, () => zeit);
    // Rute, Schnur, Pose
    stab = new T.Mesh(new T.BufferGeometry(), M.lack('#1b1c22', 0.25)); szene.add(stab);
    schnur = new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(25 * 3), 3)), new T.LineBasicMaterial({ color: '#dfe8ff', transparent: true, opacity: 0.65 })); schnur.frustumCulled = false; szene.add(schnur);
    pose = new T.Group(); const p1 = new T.Mesh(new T.SphereGeometry(0.16, 32, 24, 0, 7, 0, Math.PI / 2), M.lack('#ff2f2f', 0.15, { emissive: '#ff2020', emissiveIntensity: 0.55 })), p2 = new T.Mesh(new T.SphereGeometry(0.16, 32, 24, 0, 7, Math.PI / 2, Math.PI / 2), M.lack('#ffffff', 0.15)), p3 = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.4, 10), M.lack('#ffdf3a', 0.3)); p3.position.y = 0.28; pose.add(p1, p2, p3); szene.add(pose);
    tropfen = new T.InstancedMesh(new T.SphereGeometry(0.055, 8, 6), M.mat('#bfe4ff', 0.05, 0, { emissive: '#4a86b8', emissiveIntensity: 0.5 }), 150); tropfen.frustumCulled = false; tropfen.l = Array.from({ length: 150 }, () => null); tropfen.i = 0; szene.add(tropfen);
    ringe = Array.from({ length: 9 }, () => { const q = new T.Mesh(new T.RingGeometry(0.9, 1, 56), new T.MeshBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.t = 9; q.position.y = 0.09; szene.add(q); return q; });
    pose.position.set(...P); biege(0); bild_(0, 0.016);
  }
  let bogen = -1;
  function biege(k) { if (Math.abs(k - bogen) < 0.004) return; bogen = k; const { T } = b, c = new T.QuadraticBezierCurve3(new T.Vector3(2.7, 0.7, 7), new T.Vector3(1.9, 2.5, 4.2), new T.Vector3(SPITZE[0] - k * 0.25, SPITZE[1] - k * 1.3, SPITZE[2] - k * 0.5)); stab.geometry.dispose(); stab.geometry = new T.TubeGeometry(c, 26, 0.035, 8); const p = stab.geometry.attributes.position, q = new T.Vector3(); for (let u = 0; u <= 26; u++) { c.getPointAt(u / 26, q); const s = 1.7 - (u / 26) * 1.4; for (let j = 0; j <= 8; j++) { const n = u * 9 + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * s, q.y + (p.getY(n) - q.y) * s, q.z + (p.getZ(n) - q.z) * s); } } }
  function platsch(x, z, n, kraft) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = kraft * (0.25 + Math.random() * 0.75); tropfen.l[tropfen.i++ % 150] = { x, y: 0.1, z, vx: Math.cos(a) * v * 0.45, vy: v * (0.9 + Math.random() * 0.7), vz: Math.sin(a) * v * 0.45, s: 0.5 + Math.random() * 1.1 }; } for (let i = 0; i < Math.min(4, 1 + n / 14); i++) { const q = ringe.reduce((a, c) => (c.t > a.t ? c : a)); q.t = -i * 0.16; q.k = 0.7 + kraft * 0.32; q.position.x = x; q.position.z = z; } }
  function bild_(t, dt) {
    zeit += dt; ufer(); kraus.offset.set(zeit * 0.012, -zeit * 0.02); const g = wasser.geometry.attributes.position, a = g.array;
    for (let i = 0; i < a.length; i += 3) a[i + 1] = welle(ruhe[i], ruhe[i + 2] - 10, zeit); g.needsUpdate = true; wasser.geometry.computeVertexNormals();
    licht.material.opacity = 0.85 + Math.sin(zeit * 2.3) * 0.15; licht.position.x = -5.6 + Math.sin(zeit * 0.9) * 0.08; laterne.intensity = 25 + Math.sin(zeit * 9) * 1.3 + Math.sin(zeit * 23) * 0.9;
    const m = new b.T.Matrix4(); tropfen.l.forEach((q, i) => { if (q) { q.vy -= 9.5 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < -0.1) tropfen.l[i] = q = null; } if (q) m.makeScale(q.s, q.s * 1.25, q.s).setPosition(q.x, q.y, q.z); else m.makeScale(0, 0, 0); tropfen.setMatrixAt(i, m); }); tropfen.instanceMatrix.needsUpdate = true;
    for (const q of ringe) { q.t += dt; const u = q.t / 1.5; q.visible = u > 0 && u < 1; if (q.visible) { q.scale.setScalar(0.2 + u * 1.9 * q.k); q.material.opacity = (1 - u) ** 1.5 * 0.55; } }
    biege(biegung); const s = schnur.geometry.attributes.position, x0 = SPITZE[0] - biegung * 0.25, y0 = SPITZE[1] - biegung * 1.3, z0 = SPITZE[2] - biegung * 0.5, e_ = fang?.haken || pose.position, hang = fang?.haken || biegung > 0.1 ? 0.02 : 0.42;
    for (let i = 0; i <= 24; i++) { const u = i / 24; s.setXYZ(i, x0 + (e_.x - x0) * u, y0 + (e_.y + 0.2 - y0) * u - Math.sin(u * Math.PI) * hang, z0 + (e_.z - z0) * u); } s.needsUpdate = true;
    if (fang?.ruht) { fang.rotation.y = fang.dreh + Math.sin(zeit * 0.9) * 0.32; fang.position.y = ZEIG[1] + Math.sin(zeit * 1.6) * 0.07; if (fang.o.hinten) fang.o.hinten.rotation.y = Math.sin(zeit * 7) * 0.4; }
  }
  function starte() {
    if (!b || weg) return; const n = ++nr;
    b.spiele((t, dt) => { if (n !== nr || weg) return false; if (aufgabe) { if (aufgabe(dt) === false) aufgabe = null; } else pose.position.y = welle(P[0], P[2], zeit) + 0.02; bild_(t, dt); if (ruhig() && !aufgabe && t > 0.2) return false; return sicht && !document.hidden; });
  }
  const io = new IntersectionObserver(([x]) => { sicht = x.isIntersecting; if (sicht) starte(); }), wach = () => { if (!document.hidden) starte(); }; document.addEventListener('visibilitychange', wach);
  buehne3d(platz, { fov: 34, von: [0, 1.95, 9.6], ziel: [0, 2.05, -0.6], weite: 6.4 }).then((x) => { if (!x) return; if (weg) return x.ende(); b = x; welt(); $('img', platz).hidden = true; b.zeichne(); io.observe(platz); starte(); });
  function raeume() { if (!fang) return; const f = fang; b.szene.remove(f); f.traverse((x) => { x.geometry?.dispose(); [x.material].flat().forEach((m) => m?.dispose?.()); }); fang = null; }
  /** Wurf, Warten, Biss, Drill und Sprung. Je besser der Fang, desto länger biegt sich die Rute. */
  function fange(r) {
    raeume(); const { T, M } = b, dyn = r.koeder === 'dynamit', T1 = 0.75, W = dyn ? 1 : 1.1 + Math.random() * 0.5, D = dyn ? 0.25 : 0.45 + r.stufe * 0.42, S = 1; let t = 0, schritt = 0, stange = null;
    if (dyn) { stange = new T.Group(); for (const [x, z] of [[0, 0], [0.13, 0], [0.065, 0.11]]) { const q = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.55, 20), M.lack('#e01b24', 0.4)); q.position.set(x, 0, z); stange.add(q); } b.szene.add(stange); pose.visible = false; }
    const flieger = stange || pose; ton.zisch(0.55);
    return new Promise((ok) => {
      aufgabe = (dt) => {
        t += dt; const mal = (n, f) => { if (schritt === n) { schritt++; f(); } };
        if (t < T1) { const u = t / T1; biegung = Math.sin(u * Math.PI) * 0.25; flieger.position.set(SPITZE[0] + (P[0] - SPITZE[0]) * u, SPITZE[1] * (1 - u) + Math.sin(u * Math.PI) * 1.9, SPITZE[2] + (P[2] - SPITZE[2]) * u); flieger.rotation.z = dyn ? u * 9 : 0; return true; }
        mal(0, () => { platsch(P[0], P[2], 16, 1.7); ton.spiel([[420, 0, 0.07], [260, 0.03, 0.12]], 'sine', 0.14); ton.zisch(0.18); });
        const w = t - T1;
        if (w < W) {
          if (dyn) { stange.position.y = -0.05 - w * 0.5; if (w > 0.4) mal(1, () => ton.tick()); if (w > 0.65) mal(2, () => ton.tick()); if (w > 0.85) mal(3, () => ton.tick()); return true; }
          const zupf = (s) => Math.max(0, 1 - Math.abs(w - s) / 0.13); biegung = 0; pose.position.set(P[0], welle(P[0], P[2], zeit) - (zupf(W * 0.42) + zupf(W * 0.72)) * 0.16, P[2]); pose.rotation.z = Math.sin(zeit * 2) * 0.08;
          if (w > W * 0.42) mal(1, () => { platsch(P[0], P[2], 2, 0.6); ton.tick(); }); if (w > W * 0.72) mal(2, () => { platsch(P[0], P[2], 2, 0.6); ton.tick(); }); return true;
        }
        const d = w - W;
        if (schritt < 4) { schritt = 4; if (dyn) { b.szene.remove(stange); platsch(P[0], P[2], 120, 7); ton.knall(1); } else { platsch(P[0], P[2], 10, 1.4); ton.spiel([[200, 0, 0.2], [150, 0.06, 0.25]], 'triangle', 0.12); } }
        if (d < D) { biegung = Math.min(1, d * 5) * (0.55 + r.stufe * 0.12 + Math.sin(t * 31) * 0.05); pose.position.set(P[0] + Math.sin(t * 9) * 0.32 * Math.min(1, r.stufe), -0.35, P[2] + Math.cos(t * 7) * 0.2 * Math.min(1, r.stufe)); if (Math.random() < dt * 14) platsch(pose.position.x, pose.position.z, 3, 1.3); if (Math.random() < dt * 9 && !dyn) ton.spiel([[900 + Math.random() * 300, 0, 0.03]], 'square', 0.012); b.nah = 1 - 0.08 * klemme(d / D); return true; }
        const s = klemme((d - D) / S);
        if (!fang) {
          const o = M.FANG[r.fisch](); fang = new T.Group(); fang.add(o); fang.o = o; const box = new T.Box3().setFromObject(o), g = box.getSize(new T.Vector3()), mi = box.getCenter(new T.Vector3()); o.position.sub(mi); fang.k = 3.3 / Math.max(g.x, g.y * 1.45); fang.dreh = -0.38; fang.haken = new T.Vector3(); b.szene.add(fang);
          platsch(P[0], P[2], 34 + r.stufe * 26, 3 + r.stufe * 0.9); ton.zisch(0.5); ton.spiel([[160, 0, 0.25], [320, 0.05, 0.25]], 'sine', 0.13); pose.visible = false;
        }
        const u = aus(s); fang.position.set(P[0] + (ZEIG[0] - P[0]) * u, -0.6 + (ZEIG[1] + 0.6) * u + Math.sin(s * Math.PI) * 1.15, P[2] + (ZEIG[2] - P[2]) * u); fang.scale.setScalar(fang.k * (0.55 + 0.45 * u)); fang.rotation.set(0, fang.dreh + (1 - u) * 5.5, Math.sin(s * 9) * 0.35 * (1 - s)); if (fang.o.hinten) fang.o.hinten.rotation.y = Math.sin(t * 26) * 0.6;
        fang.haken.copy(fang.position); fang.haken.y += 0.5; biegung = 0.5 * (1 - u); b.nah = 0.92 + 0.08 * u;
        if (s < 1) return true;
        fang.haken = null; fang.ruht = true; fang.rotation.set(0, fang.dreh, 0); pose.visible = true; pose.rotation.z = 0; pose.position.set(...P); biegung = 0; b.nah = 1; ok(); return false;
      }; starte();
    });
  }
  function zeigeFang(r) {
    const [name] = FISCHE[r.fisch]; karte.style.setProperty('--f', FISCHFARBE[r.stufe]);
    karte.innerHTML = html`${b ? '' : bild('fang/' + r.fisch, name)}<small>${FISCHSTUFE[r.stufe]}</small><b>${name}</b><span>${gewicht(r.g)}</span>${r.neuFisch ? html`<em>Neue Art</em>` : r.rekord ? html`<em>Rekord</em>` : ''}`; karte.hidden = false;
  }
  async function wirf() {
    if (warten) return; const c = e.cent; warten = true; karte.hidden = true; zeige();
    if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'start', behavior: 'smooth' });
    const r = await ctx.zug('angeln', { einsatz: c, koeder }, c);
    if (r) {
      if (b && !ruhig()) await fange(r); else await warte(dauer(600)); if (weg) return;
      zeigeFang(r); ctx.fertig(r, FISCHE[r.fisch][0]); if (r.stufe === 4) ton.jubel();
    }
    warten = false; zeige(r?.stufe);
  }
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { koeder = x.dataset.k; merke('koeder', koeder); ton.chip(); zeige(); } };
  knopf.onclick = wirf; zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; io.disconnect(); document.removeEventListener('visibilitychange', wach); b?.ende(); } };
}
