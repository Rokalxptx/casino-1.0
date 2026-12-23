// Studiofoto für die Skins: viele Aufnahmen mit wanderndem Licht werden gemittelt. Das ergibt weiche Schatten, dunkle Fugen und glatte Kanten.
import * as T from '/drei/three.js';

export function foto(r, env, ding, o) {
  const N = o.n ?? 40, w = o.w, h = o.h, s = new T.Scene(), dreh = new T.Group(); s.environment = env; s.environmentIntensity = 0.8; dreh.add(ding); s.add(dreh);
  const licht = (f, k) => { const l = new T.DirectionalLight(f, k); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.012; l.shadow.radius = 1.5; Object.assign(l.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -6.5, near: 1, far: 40 }); s.add(l); return l; };
  const haupt = licht('#fff6ea', 2.5), himmel = licht('#e6eeff', 1.9), rand = new T.Color(o.farbe || '#ffffff').lerp(new T.Color('#ffffff'), 0.45);
  for (const [x, y, z, k] of [[-8, 4, -6, 2.6], [8, 5, -5, 2.2], [0, -7, 1.5, 0.35]]) { const l = new T.DirectionalLight(rand, k); l.position.set(x, y, z); s.add(l); }
  const cam = new T.PerspectiveCamera(20, w / h, 0.1, 200), v = new T.Vector3(...o.von).normalize(); dreh.updateMatrixWorld(true);
  // Kamera so setzen, dass das Ding das Bild wirklich füllt: Mitte und Abstand abwechselnd nachziehen
  const ecken = []; dreh.traverse((m) => { if (m.isMesh) { const a = m.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 300)); for (let i = 0; i < a.count; i += st) ecken.push(new T.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); } });
  const ziel = new T.Box3().setFromPoints(ecken).getCenter(new T.Vector3()), p = new T.Vector3(); let d = 30;
  for (let i = 0; i < 14; i++) { cam.position.copy(ziel).addScaledVector(v, d); cam.lookAt(ziel); cam.updateMatrixWorld(); let a = [9, -9, 9, -9]; for (const e of ecken) { p.copy(e).project(cam); a = [Math.min(a[0], p.x), Math.max(a[1], p.x), Math.min(a[2], p.y), Math.max(a[3], p.y)]; } const t = Math.tan((cam.fov * Math.PI) / 360) * d, rechts = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), hoch = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); ziel.addScaledVector(rechts, ((a[0] + a[1]) / 2) * t * cam.aspect).addScaledVector(hoch, ((a[2] + a[3]) / 2) * t); d *= Math.max((a[1] - a[0]) / 2, (a[3] - a[2]) / 2) / o.rand; }
  cam.position.copy(ziel).addScaledVector(v, d); cam.lookAt(ziel);
  r.setPixelRatio(1); r.setSize(w, h, false); const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }), S = new Float32Array(w * h * 4), hal = (i, b) => { let f = 1, q = 0; while (i) { f /= b; q += f * (i % b); i = Math.floor(i / b); } return q; };
  for (let i = 0; i < N; i++) {
    const a = hal(i + 1, 2), b = hal(i + 1, 3), c = hal(i + 1, 5), e = hal(i + 1, 7);
    haupt.position.set(3.5 + (a - 0.5) * 7, 9 + (b - 0.5) * 3, 9 + (c - 0.5) * 5); const phi = a * Math.PI * 2, y = Math.sqrt(b), q = Math.sqrt(1 - b); himmel.position.set(Math.cos(phi) * q * 14, y * 13, Math.sin(phi) * q * 8 + 6);
    cam.setViewOffset(w, h, c - 0.5, e - 0.5, w, h); r.render(s, cam); x.clearRect(0, 0, w, h); x.drawImage(r.domElement, 0, 0); const im = x.getImageData(0, 0, w, h).data; for (let j = 0; j < S.length; j += 4) { const al = im[j + 3]; S[j] += im[j] * al; S[j + 1] += im[j + 1] * al; S[j + 2] += im[j + 2] * al; S[j + 3] += al; }
  }
  const im = x.createImageData(w, h); for (let j = 0; j < S.length; j += 4) { const al = S[j + 3]; if (!al) continue; for (let c = 0; c < 3; c++) { let u = S[j + c] / al / 255; u = u + (u * u * (3 - 2 * u) - u) * 0.35; im.data[j + c] = u * 255; } im.data[j + 3] = al / N; }
  x.clearRect(0, 0, w, h); x.putImageData(im, 0, 0);
  // Schein: noch eine Aufnahme ganz ohne Licht zeigt nur, was selbst leuchtet. Weichgezeichnet strahlt es über den Rand hinaus.
  const schicht = () => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q.getContext('2d', { willReadFrequently: true }); }, dazu = (q, k_) => { const g = q.getImageData(0, 0, w, h).data, u = x.getImageData(0, 0, w, h), o_ = u.data; for (let j = 0; j < o_.length; j += 4) { const al = o_[j + 3] / 255, l = [0, 1, 2].map((c) => (g[j + c] * g[j + 3] * k_) / 65025), rd = Math.min(1, Math.min((j / 4) % w, w - ((j / 4) % w), Math.floor(j / 4 / w), h - Math.floor(j / 4 / w)) / (w / 20)), m = Math.min(1, Math.max(...l)) * rd; if (m < 0.004) continue; const na = al + m * (1 - al); for (let c = 0; c < 3; c++) { const p_ = (o_[j + c] / 255) * al; o_[j + c] = (Math.min(na, p_ + l[c] * rd * (1 - p_)) / na) * 255; } o_[j + 3] = na * 255; } x.putImageData(u, 0, 0); };
  let leuchtet = false; ding.traverse((m) => { leuchtet ||= !!m.userData.leuchtet; });
  if (leuchtet) {
    s.environmentIntensity = 0; s.traverse((l) => { if (l.isLight) l.visible = false; }); cam.clearViewOffset(); r.render(s, cam);
    const roh = schicht(); roh.drawImage(r.domElement, 0, 0); for (const [px, k_] of [[4, 0.35], [15, 0.6], [46, 0.75]]) { const q = schicht(); q.filter = `blur(${(px * w) / 840}px)`; q.drawImage(roh.canvas, 0, 0); q.filter = 'none'; dazu(q, k_); }
  }
  // Funkeln: auf Legenden und Gold blitzen die hellsten Punkte als Sterne auf
  if (o.funkeln) {
    const g = x.getImageData(0, 0, w, h).data, punkte = []; for (let y = 24; y < h - 24; y += 3) for (let u = 24; u < w - 24; u += 3) { const j = (y * w + u) * 4; if (g[j + 3] > 250) punkte.push([g[j] * 0.3 + g[j + 1] * 0.5 + g[j + 2] * 0.2, u, y]); } punkte.sort((p1, p2) => p2[0] - p1[0]);
    const wahl = []; for (const q of punkte.slice(0, punkte.length * 0.12)) if (wahl.length < o.funkeln && wahl.every((a) => Math.hypot(a[1] - q[1], a[2] - q[2]) > w * 0.17)) wahl.push(q);
    const q = schicht(); q.globalCompositeOperation = 'lighter'; wahl.forEach(([, u, y], i) => { const l = w * [0.062, 0.045, 0.034, 0.028, 0.022][i % 5]; const kugel = (r_, f) => { const v = q.createRadialGradient(u, y, 0, u, y, r_); v.addColorStop(0, f); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(u - r_, y - r_, r_ * 2, r_ * 2); }; kugel(l * 0.75, `${o.farbe}88`); kugel(l * 0.22, '#ffffff'); for (const [dx, dy] of [[1, 0], [0, 1], [0.36, 0.36], [0.36, -0.36]]) { const v = q.createLinearGradient(u - dx * l, y - dy * l, u + dx * l, y + dy * l); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.5, '#ffffff'); v.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = v; q.beginPath(); const n = l * 0.03; q.moveTo(u - dx * l, y - dy * l); q.lineTo(u - dy * n, y + dx * n); q.lineTo(u + dx * l, y + dy * l); q.lineTo(u + dy * n, y - dx * n); q.fill(); } }); dazu(q, 1);
  }
  s.traverse((m) => { m.geometry?.dispose(); for (const q of [m.material].flat()) if (q) { for (const t of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) q[t]?.dispose(); q.dispose(); } });
  for (const l of [haupt, himmel]) l.shadow.map?.dispose();
  return k.toDataURL('image/webp', o.q ?? 0.88);
}
