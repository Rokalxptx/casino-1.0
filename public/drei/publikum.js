// Zuschauer: jede Reihe voller kleiner 3D-Figuren mit Trikot, Frisur, Mütze und Schal. Eine einzige Zeichnung, bewegt wird auf der Grafikkarte.
import { fleck, strahl } from './raeume.js';

const TAU = Math.PI * 2, HAUT = ['#f0c3a0', '#e2a67c', '#c98a5e', '#a86a42', '#7a4a2e', '#5a3622'], HAAR = ['#17110d', '#2b1a10', '#4a2c16', '#8a5a2a', '#d8b36a', '#8d8d92'];
const wuerfler = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
let form;
/** Eine Figur: 0 Trikot, 1 Haut, 2 Haar oder Mütze, 3 und 4 Arme, 5 Hose, 6 Schal, 7 und 8 Hände. */
function figur(T) {
  if (form) return form;
  const teile = [[new T.CapsuleGeometry(0.17, 0.3, 3, 9).scale(1.12, 1, 0.72).translate(0, 0.78, 0), 0], [new T.SphereGeometry(0.125, 10, 7).scale(0.92, 1.08, 0.96).translate(0, 1.27, 0), 1], [new T.SphereGeometry(0.135, 10, 4, 0, TAU, 0, Math.PI * 0.5).scale(0.95, 1.12, 1.02).rotateX(-0.28).translate(0, 1.29, -0.012), 2], [new T.SphereGeometry(0.02, 4, 3).translate(-0.045, 1.275, 0.115), 2.5], [new T.SphereGeometry(0.02, 4, 3).translate(0.045, 1.275, 0.115), 2.5], [new T.CapsuleGeometry(0.17, 0.3, 2, 7).scale(1, 1, 0.75).translate(0, 0.36, 0), 5], [new T.TorusGeometry(0.115, 0.045, 4, 9).rotateX(Math.PI / 2).translate(0, 1.1, 0), 6]];
  for (const s of [-1, 1]) teile.push([new T.CapsuleGeometry(0.052, 0.36, 2, 5).translate(s * 0.225, 0.76, 0.02), s < 0 ? 3 : 4], [new T.SphereGeometry(0.058, 5, 4).translate(s * 0.225, 0.5, 0.02), s < 0 ? 7 : 8]);
  const p = [], n = [], t = [], i = []; for (const [g, k] of teile) { const ab = t.length; for (const x of g.index.array) i.push(x + ab); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let j = 0; j < g.attributes.position.count; j++) t.push(k); g.dispose(); }
  form = { p: new Float32Array(p), n: new Float32Array(n), t: new Float32Array(t), i: new Uint16Array(i) }; return form;
}
/**
 * plaetze: [x, y, z, drehung]; farben: Trikots; fans: Anteil, der die erste oder zweite Vereinsfarbe trägt.
 * Gibt { jubel(sekunden) } zurück.
 */
export function publikum(b, plaetze, { farben, verein, fans = 0.6, hell = 1, saat = 21 }) {
  const { T, szene } = b, f = figur(T), z = wuerfler(saat), n = plaetze.length, g = new T.InstancedBufferGeometry();
  g.setIndex(new T.BufferAttribute(f.i, 1)); g.setAttribute('position', new T.BufferAttribute(f.p, 3)); g.setAttribute('normal', new T.BufferAttribute(f.n, 3)); g.setAttribute('teil', new T.BufferAttribute(f.t, 1));
  const haut = new Float32Array(n * 3), haar = new Float32Array(n * 3), art = new Float32Array(n * 3), F = new T.Color(), nimm = (l) => l[Math.floor(z() * l.length)];
  const u = { uT: { value: 0 }, uJubel: { value: 0 } }, m = new T.MeshStandardMaterial({ roughness: 0.78, envMapIntensity: 0.7 }), o = new T.InstancedMesh(g, m, n), q = new T.Object3D();
  plaetze.forEach(([x, y, zz, ry], i) => {
    const gr = 0.92 + z() * 0.16, fan = z() < fans, trikot = fan ? nimm(verein) : nimm(farben); q.position.set(x + (z() - 0.5) * 0.12, y, zz + (z() - 0.5) * 0.1); q.rotation.set(0, (ry || 0) + (z() - 0.5) * 0.5, 0); q.scale.set(gr * (0.94 + z() * 0.16), gr, gr); q.updateMatrix(); o.setMatrixAt(i, q.matrix); o.setColorAt(i, F.set(trikot).multiplyScalar(hell * (0.8 + z() * 0.35)));
    F.set(nimm(HAUT)).multiplyScalar(hell).toArray(haut, i * 3); F.set(z() < 0.2 ? nimm(verein) : nimm(HAAR)).multiplyScalar(hell).toArray(haar, i * 3); art.set([z() * TAU, z(), fan && z() < 0.55 ? 1 : 0], i * 3);
  });
  g.setAttribute('aHaut', new T.InstancedBufferAttribute(haut, 3)); g.setAttribute('aHaar', new T.InstancedBufferAttribute(haar, 3)); g.setAttribute('aArt', new T.InstancedBufferAttribute(art, 3));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float teil; attribute vec3 aHaut, aHaar, aArt; uniform float uT, uJubel;\n' + s.vertexShader
      .replace('#include <color_vertex>', '#include <color_vertex>\nif (teil > 0.5 && teil < 1.5 || teil > 6.5) vColor.rgb = aHaut; else if (teil > 1.5 && teil < 2.2) vColor.rgb = aHaar; else if (teil > 2.2 && teil < 2.8) vColor.rgb = vec3(0.01); else if (teil > 4.5 && teil < 5.5) vColor.rgb = vec3(0.03, 0.035, 0.06); else if (teil > 5.5 && teil < 6.5) vColor.rgb = mix(vColor.rgb, vec3(0.85), 0.75);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float hopp = abs(sin(uT * (5.4 + aArt.y * 1.6) + aArt.x)), ruhe = sin(uT * (0.9 + aArt.y) + aArt.x);
        float hoch = max(uJubel * smoothstep(0.0, 0.25, uJubel - aArt.y * 0.2 + 0.1), step(0.93, aArt.y) * 0.9);
        if (teil > 5.5 && teil < 6.5 && aArt.z < 0.5) transformed = vec3(0.0, 1.0, 0.0);
        if (teil > 2.8 && teil < 4.2 || teil > 6.5) {
          float s = (teil < 3.5 || teil > 6.5 && teil < 7.5) ? -1.0 : 1.0, w = s * (0.12 + hoch * (2.55 + 0.35 * sin(uT * 9.0 + aArt.x))), c = cos(w), d = sin(w);
          vec2 p = transformed.xy - vec2(s * 0.2, 0.96); transformed.xy = vec2(p.x * c - p.y * d, p.x * d + p.y * c) + vec2(s * 0.2, 0.96); transformed.z += (1.0 - hoch) * 0.06;
        }
        transformed.x += ruhe * 0.02 * transformed.y; transformed.y += hopp * 0.24 * uJubel + max(0.0, ruhe) * 0.015;`);
  };
  o.frustumCulled = false; szene.add(o); let bis = 0;
  b.takt.push((t) => { u.uT.value = t; const soll = t < bis ? 1 : 0; u.uJubel.value += (soll - u.uJubel.value) * (soll ? 0.2 : 0.05); if (u.uJubel.value < 0.002) u.uJubel.value = 0; });
  return { jubel(s) { bis = performance.now() / 1000 + s; } };
}
/** Blitzlichter im Publikum; im Jubel deutlich mehr. */
export function blitze(b, plaetze, n = 9) {
  const l = Array.from({ length: n }, () => ({ f: fleck(b, '#eaf2ff', 0, -50, 0, 1.4, 0), t: -1, ab: Math.random() * 5 })); let vor = 0, wild = 0;
  b.takt.push((t) => { const dt = Math.min(0.1, t - vor); vor = t; wild = Math.max(0, wild - dt); for (const x of l) { x.ab -= dt * (wild ? 7 : 1); if (x.ab < 0) { const p = plaetze[Math.floor(Math.random() * plaetze.length)]; x.f.position.set(p[0], p[1] + 1.35, p[2] + 0.2); x.t = 1; x.ab = 1 + Math.random() * 5; } x.t = Math.max(0, x.t - dt * 6); x.f.material.opacity = x.t ** 0.7; } });
  return { jubel(s) { wild = s; } };
}
/** Fahne am Stock, das Tuch wellt sich. */
export function fahne(b, x, y, z, farben, gr = 1, saat = 0) {
  const { T, M, szene } = b, tuch = new T.PlaneGeometry(1.9, 1.15, 18, 6).translate(0.95, 0, 0), heim = tuch.attributes.position.array.slice();
  const bild = M.leinwand(256, 160, (c) => { farben.forEach((f, i) => { c.fillStyle = f; c.fillRect(0, (i * 160) / farben.length, 256, 160 / farben.length + 1); }); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 17; c.beginPath(); c.ellipse(128, 80, 27, 41, 0, 0, TAU); c.stroke(); });
  const g = new T.Group(), k = new T.Mesh(tuch, M.mat('#ffffff', 0.8, 0, { map: bild, side: T.DoubleSide, envMapIntensity: 0.5 })), st = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 2.9, 8), M.mat('#c9c2b4', 0.5)); k.position.y = 0.85; g.add(k, st); g.position.set(x, y, z); g.scale.setScalar(gr); szene.add(g);
  const p = tuch.attributes.position; b.takt.push((t) => { for (let i = 0; i < p.count; i++) { const X = heim[i * 3]; p.array[i * 3 + 2] = Math.sin(X * 3.4 - t * 6 + saat) * 0.16 * X; p.array[i * 3 + 1] = heim[i * 3 + 1] + Math.sin(X * 2.2 - t * 5 + saat) * 0.05 * X; } p.needsUpdate = true; g.rotation.z = Math.sin(t * 2.1 + saat) * 0.32; }); return g;
}
/** Anzeigetafel; schreib(zeile, klein, farbe) ändert den Text. */
export function tafel(b, w, h, x, y, z, ry = 0) {
  const { T, M, szene } = b, c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const g = new T.Group(), r = M.rundbox(w + 0.24, h + 0.24, 0.3, 0.08, M.mat('#0c0d13', 0.4, 0.6), 3), s = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.z = 0.17; g.add(r, s); g.position.set(x, y, z); g.rotation.y = ry; szene.add(g);
  let was = ''; const schreib = (gross, klein = '', farbe = '#ffffff') => { if (was === gross + klein) return; was = gross + klein; const k = c.getContext('2d'), H = c.height; const v = k.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#0a0d1c'); v.addColorStop(1, '#050610'); k.fillStyle = v; k.fillRect(0, 0, 768, H); k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = k.shadowColor = farbe; k.shadowBlur = 30; k.font = `800 ${H * (klein ? 0.46 : 0.6)}px Geist, sans-serif`; k.fillText(gross, 384, H * (klein ? 0.4 : 0.53), 720); k.shadowBlur = 0; k.fillStyle = '#c8cde0'; k.font = `600 ${H * 0.17}px Geist, sans-serif`; k.fillText(klein, 384, H * 0.8, 720); k.fillStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < H; i += 5) k.fillRect(0, i, 768, 1.6); t.needsUpdate = true; };
  return { schreib, g };
}
/** Gerade Tribüne: Stufen, Sitze mit Lücken für die Treppen. Gibt die Plätze zurück. */
function tribuene(b, { reihen, breite, y0, z0, hoch, tief, sitz, abstand = 0.52, gang = 5.2, x0 = 0, ry = 0, saat = 3, voll = 0.94 }) {
  const { T, M, szene } = b, z = wuerfler(saat), g = new T.Group(), plaetze = [], sitze = [], c = Math.cos(ry), s = Math.sin(ry), welt = (x, zz) => [x0 + x * c + zz * s, -x * s + zz * c + z0];
  for (let r = 0; r < reihen; r++) { const st = new T.Mesh(new T.BoxGeometry(breite, hoch, tief), M.mat(r % 2 ? '#1b1e28' : '#22252f', 0.85, 0, { envMapIntensity: 0.4 })); st.position.set(0, y0 + (r - 0.5) * hoch, -r * tief); st.receiveShadow = true; g.add(st);
    for (let x = -breite / 2 + 0.4; x < breite / 2 - 0.3; x += abstand) { const weg = Math.abs(((x + gang * 50 + gang / 2) % gang) - gang / 2) < 0.42; if (weg) continue; const [X, Z] = welt(x, -r * tief); sitze.push([X, y0 + r * hoch, Z]); if (z() < voll) plaetze.push([X, y0 + r * hoch, Z + 0.06, ry]); } }
  for (let x = -Math.floor(breite / 2 / gang) * gang; x <= breite / 2; x += gang) for (let r = 0; r < reihen; r++) { const l = new T.Mesh(new T.BoxGeometry(0.7, 0.03, 0.05), new T.MeshBasicMaterial({ color: '#ffd98a' })); l.position.set(x, y0 + r * hoch + 0.01, -r * tief + tief / 2); g.add(l); }
  g.position.set(x0, 0, z0); g.rotation.y = ry; szene.add(M.verschmelze ? (g.updateMatrixWorld(true), g) : g);
  const lehne = new T.InstancedMesh(new T.BoxGeometry(0.42, 0.44, 0.07), M.mat(sitz, 0.5, 0, { envMapIntensity: 0.6 }), sitze.length), q = new T.Object3D(); sitze.forEach(([x, y, zz], i) => { q.position.set(x - s * 0.24, y + 0.4, zz - c * 0.24); q.rotation.set(0, ry, 0); q.updateMatrix(); lehne.setMatrixAt(i, q.matrix); }); szene.add(lehne);
  return plaetze;
}

/** Elfmeter: Nachtspiel unter Flutlicht. tor: z-Wert der Torlinie. */
export function stadion(b, tor) {
  const { T, M, szene } = b, V = ['#b4e82a', '#178a3c', '#eef2ea']; szene.environmentIntensity = 0.6; szene.fog = new T.Fog('#070b14', 26, 60);
  // Rasen: gemähte Streifen, Halme als Relief, vorne echte Büschel
  const z = wuerfler(14), streif = M.leinwand(1024, 1024, (c) => { for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#0f5a26' : '#1a7534'; c.fillRect(0, (i * 1024) / 14, 1024, 74); } for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(${z() < 0.5 ? '0,24,6' : '150,235,120'},.07)`; c.fillRect(z() * 1024, z() * 1024, 1.4, 4); } const g = c.createRadialGradient(512, 500, 160, 512, 500, 620); g.addColorStop(0, 'rgba(210,255,190,.12)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,6,4,.72)'); c.fillStyle = g; c.fillRect(0, 0, 1024, 1024); });
  const halm = M.leinwand(512, 512, (c) => { c.fillStyle = '#555'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const h = 40 + z() * 210; c.strokeStyle = `rgb(${h} ${h} ${h})`; const x = z() * 512, y = z() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (z() - 0.5) * 5, y - 4 - z() * 6); c.stroke(); } }); halm.wrapS = halm.wrapT = T.RepeatWrapping; halm.repeat.set(16, 11);
  const boden = new T.Mesh(new T.PlaneGeometry(50, 34), M.mat('#c4ccc2', 0.92, 0, { map: streif, bumpMap: halm, bumpScale: 1.6, envMapIntensity: 0.12 })); boden.rotation.x = -Math.PI / 2; boden.position.z = -4; boden.receiveShadow = true; szene.add(boden);
  const N = 9000, bu = new T.InstancedMesh(new T.ConeGeometry(0.011, 0.085, 3).translate(0, 0.04, 0), M.mat('#ffffff', 0.85, 0, { envMapIntensity: 0.3 }), N), q = new T.Object3D(), F = new T.Color(); for (let i = 0; i < N; i++) { const v = z(), zz = 5.2 - v * v * 13, x = (z() - 0.5) * (9 + (5.2 - zz)); q.position.set(x, 0, zz); q.rotation.set((z() - 0.5) * 0.9, z() * 6, (z() - 0.5) * 0.9); q.scale.setScalar(Math.hypot(x, zz) < 0.5 ? 0.45 : 0.7 + z() * 0.7); q.updateMatrix(); bu.setMatrixAt(i, q.matrix); bu.setColorAt(i, F.setHSL(0.34 + z() * 0.05, 0.62, (Math.floor((zz + 21) / 2.43) % 2 ? 0.13 : 0.18) + z() * 0.07)); } bu.receiveShadow = true; szene.add(bu);
  const kreide = new T.MeshBasicMaterial({ color: '#dfeae2' }), linie = (w, d, x, zz) => { const k = new T.Mesh(new T.PlaneGeometry(w, d), kreide); k.rotation.x = -Math.PI / 2; k.position.set(x, 0.012, zz); szene.add(k); };
  linie(50, 0.12, 0, tor); linie(18.3, 0.12, 0, tor + 5.5); for (const s of [-1, 1]) linie(0.12, 5.5, s * 9.15, tor + 2.75); const punkt = new T.Mesh(new T.CircleGeometry(0.16, 24), kreide); punkt.rotation.x = -Math.PI / 2; punkt.position.y = 0.013; szene.add(punkt);
  const werbung = M.leinwand(4096, 128, (c) => { const t = ['CASINO ZERO', 'GRILLHUHN', 'PFANDHAUS PLEITE', 'RÜDIGERS REITSTALL', 'KEIN HAUSVORTEIL', 'DÖNER DELUXE'], w = 4096 / t.length; t.forEach((s, i) => { const g = c.createLinearGradient(i * w, 0, (i + 1) * w, 0), f = ['#0f7a38', '#b3132b', '#1a3bb8', '#a86a06', '#5a17b8', '#0a7f8a'][i]; g.addColorStop(0, f); g.addColorStop(0.5, '#07080e'); g.addColorStop(1, f); c.fillStyle = g; c.fillRect(i * w, 0, w, 128); c.fillStyle = c.shadowColor = '#fff'; c.shadowBlur = 14; c.font = '800 60px Geist, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, (i + 0.5) * w, 68, w - 40); c.shadowBlur = 0; }); c.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < 128; y += 5) c.fillRect(0, y, 4096, 1.6); }); werbung.wrapS = T.RepeatWrapping;
  const bande = new T.Mesh(new T.PlaneGeometry(40, 1), new T.MeshBasicMaterial({ map: werbung })), ruecken = new T.Mesh(new T.BoxGeometry(40.2, 1.12, 0.2), M.mat('#0a0b10', 0.5)); bande.position.set(0, 0.56, tor - 3.88); ruecken.position.set(0, 0.55, tor - 4); szene.add(bande, ruecken); b.takt.push((t) => { werbung.offset.x = (t * 0.006) % 1; });
  const plaetze = tribuene(b, { reihen: 7, breite: 42, y0: 1.15, z0: tor - 5.3, hoch: 0.6, tief: 0.86, sitz: '#17663a' }), p = publikum(b, plaetze, { farben: ['#e8eaf0', '#d8283e', '#2a5bd6', '#f0b21a', '#23252e', '#7a3fd0', '#e8762a', '#3a3f4e'], verein: V, fans: 0.45, hell: 0.6 }), bl = blitze(b, plaetze);
  fahne(b, -8.4, 4.3, tor - 7, V, 0.95, 0); fahne(b, 8, 4.7, tor - 7.4, ['#ffffff', '#1fae4d', '#ffffff'], 0.95, 2); fahne(b, -5.2, 5.6, tor - 9.4, V, 0.85, 4); fahne(b, 4.9, 5.5, tor - 9.4, V, 0.85, 1);
  // Bengalos mit Rauch in der Kurve
  for (const [x, y, f] of [[-6.6, 4.9, '#ff3a2a'], [6.7, 4.3, '#46ff6a']]) { const k = fleck(b, f, x, y, tor - 8.6, 2.6, 0.85), h = fleck(b, '#ffffff', x, y, tor - 8.55, 0.55, 1), rauch = Array.from({ length: 6 }, (_, i) => { const s = fleck(b, f, x, y, tor - 8.8, 1, 0); s.material.blending = T.NormalBlending; s.ab = i / 6; return s; }); b.takt.push((t) => { const fl = 0.75 + Math.sin(t * 31 + x) * 0.14 + Math.sin(t * 47) * 0.1; k.material.opacity = fl; h.scale.setScalar(0.4 + fl * 0.3); for (const s of rauch) { const u = (t * 0.17 + s.ab) % 1; s.position.set(x + Math.sin(u * 5 + s.ab * 6) * 0.5 + u * 1.2, y + u * 2.6, tor - 8.8); s.scale.setScalar(1 + u * 3.4); s.material.opacity = 0.2 * Math.sin(u * Math.PI); } }); }
  // Dach mit Flutlicht
  const dach = new T.Mesh(new T.BoxGeometry(46, 0.5, 5), M.mat('#12151f', 0.5, 0.5)); dach.position.set(0, 8.75, tor - 11.4); szene.add(dach); const rand = new T.Mesh(new T.BoxGeometry(46, 0.07, 0.07), new T.MeshBasicMaterial({ color: '#c6ff2e' })); rand.position.set(0, 8.5, tor - 8.88); szene.add(rand);
  const birne = new T.MeshBasicMaterial({ color: new T.Color('#f4f8ff').multiplyScalar(1.8), toneMapped: false }); for (const x of [-10, -5, 5, 10]) { for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.CircleGeometry(0.2, 20), birne); l.position.set(x + (i % 3 - 1) * 0.5, 7.45 + Math.floor(i / 3) * 0.48, tor - 8.6); szene.add(l); } const k = new T.Mesh(new T.BoxGeometry(1.7, 1.1, 0.2), M.mat('#0b0d14', 0.5, 0.5)); k.position.set(x, 7.69, tor - 8.75); szene.add(k); fleck(b, '#dbe8ff', x, 7.69, tor - 8.3, 5, 0.55); strahl(b, '#cfe0ff', [x, 7.6, tor - 8.3], [x * 0.35, 0, tor + 5], 3, 0.075); }
  const ta = tafel(b, 4.8, 1.3, 0, 7.45, tor - 8.4); ta.schreib('ZERO : HAUS', 'Elfmeterschießen', '#c6ff2e');
  return { jubel(s) { p.jubel(s); bl.jubel(s); }, tafel: ta.schreib };
}
/** Basketball: Ränge auf drei Seiten, Videotafel über dem Korb, Lichtkegel über dem Parkett. */
export function arenaRaenge(b) {
  const { szene } = b, V = ['#ff7a1f', '#7a2be0'], farben = ['#e8eaf0', '#c8263c', '#2a5bd6', '#f0b21a', '#20222c', '#1f9e78', '#3a3f4e'];
  const hinten = tribuene(b, { reihen: 9, breite: 27, y0: 0.95, z0: -5.4, hoch: 0.6, tief: 0.86, sitz: '#5a1e8a', saat: 5 }), links = tribuene(b, { reihen: 7, breite: 32, y0: 0.95, z0: 9, x0: -9.6, ry: Math.PI / 2, hoch: 0.6, tief: 0.86, sitz: '#5a1e8a', saat: 8 }), rechts = tribuene(b, { reihen: 7, breite: 32, y0: 0.95, z0: 9, x0: 9.6, ry: -Math.PI / 2, hoch: 0.6, tief: 0.86, sitz: '#5a1e8a', saat: 11 });
  const alle = [...hinten, ...links, ...rechts], p = publikum(b, alle, { farben, verein: V, fans: 0.55, hell: 0.5 }), bl = blitze(b, hinten, 8);
  fahne(b, -5.6, 4.6, -8, V, 0.8, 1); fahne(b, 4.2, 4.9, -8.4, ['#ff7a1f', '#ffffff', '#7a2be0'], 0.8, 3);
  const ta = tafel(b, 4.4, 1.35, 0, 6.75, -5.1); ta.schreib('ZERO ARENA', 'Wirf doch', '#ff8a2f');
  for (const [x, f] of [[-6, '#ff7a1f'], [6, '#8a4bff']]) { const s = strahl(b, f, [x, 9.2, -4.5], [x * 0.2, 0, 1.5], 2.1, 0.2), heim = s.quaternion.clone(), a = heim.clone(), v = new b.T.Vector3(0, 0, 1); b.takt.push((t) => s.quaternion.copy(a.setFromAxisAngle(v, Math.sin(t * 0.55 + x) * 0.16)).multiply(heim)); fleck(b, f, x, 8.9, -4.4, 3, 0.5); }
  szene.fog = new b.T.Fog('#07060e', 30, 70);
  return { jubel(s) { p.jubel(s); bl.jubel(s); }, tafel: ta.schreib };
}
