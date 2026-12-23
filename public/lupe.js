// Skin unter der Lupe: dreht sich in 3D, lässt sich mit Finger, Maus oder Pfeiltasten drehen und heranholen.
import { $, bau, bild, geld, html, komma, lauf, ruhig, ton } from './ui.js';
import { KISTEN, KISTE_STUFE } from './odds.js';
import { DINGE, STUFEN, STUFENFARBE, zustand } from './dinge.js';
import { buehne3d, klemme } from './drei/buehne.js';

const NEIGUNG = 0.75;
/** ding: 'kiste-nummer', z: Abnutzung des eigenen Stücks, falls vorhanden. zeigen: { ist, setze } macht es zum Lieblingsskin. */
export async function lupe(ding, z, zeigen) {
  const strich = ding.lastIndexOf('-'), k = ding.slice(0, strich), i = +ding.slice(strich + 1), eintrag = DINGE[k]?.[i]; if (!eintrag || $('.lupe')) return;
  const [name, art, muster, a, b] = eintrag, st = KISTE_STUFE[i], [waffe, titel] = name.split(' | ');
  const d = bau(html`<dialog class="lupe" style="--f:${STUFENFARBE[st]}" aria-label="${name}"><div class="blick" tabindex="0" role="img" aria-label="${name}, drehbar mit den Pfeiltasten">${bild('gross/' + ding, '')}</div><div class="schild"><div><small>${waffe}, ${STUFEN[st]}</small><h2>${titel}</h2></div><p><b>${geld((KISTEN[k].preis / 100) * KISTEN[k].wert[i])}</b>${z === undefined ? '' : html`<span>${zustand(z)}, ${komma(z)}</span>`}</p></div><p class="hilfe">Modell wird poliert</p><div class="reihe">${zeigen ? html`<button class="leise lieblingsknopf" data-stern aria-pressed="${zeigen.ist}">${zeigen.ist ? 'Dein Lieblingsskin' : 'Zum Lieblingsskin machen'}</button>` : ''}<button class="leise" data-zu>Schließen</button></div></dialog>`);
  document.body.append(d); d.showModal(); ton.zisch(); $('img', d).loading = 'eager';
  let offen = true, buehne = null, stopp = null;
  d.addEventListener('close', () => { offen = false; stopp?.(); buehne?.ende(); d.remove(); });
  d.onclick = (e) => {
    const b = e.target.closest('[data-stern]'); if (b) { if (b.getAttribute('aria-pressed') === 'true') return; zeigen.setze().then((ok) => { if (ok) { b.setAttribute('aria-pressed', 'true'); b.textContent = 'Dein Lieblingsskin'; ton.gewinn(); } }); return; }
    if (e.target === d || e.target.closest('[data-zu]')) d.close(); };
  const el = $('.blick', d), hilfe = $('.hilfe', d); await new Promise((r) => setTimeout(r, 420)); // erst aufklappen lassen, dann rechnen
  if (!offen) return;
  const { skin } = await import('./drei/waffen.js').catch(() => ({})), s = skin && offen && (await buehne3d(el, { fov: 24, von: [0, 1.6, 15] }));
  if (!s) { hilfe.textContent = 'Dieses Gerät zeigt nur das Bild.'; return; }
  if (!offen) { s.ende(); return; }
  buehne = s; const { T } = s;
  let modell; try { modell = skin(art, muster, a, b, i + k.length * 13, st, name, matchMedia('(pointer: coarse)').matches ? 512 : 1024, z); } catch (e) { console.error(e); s.ende(); buehne = null; hilfe.textContent = 'Dieses Gerät zeigt nur das Bild.'; return; }
  const kasten = new T.Box3().setFromObject(modell), mitte = kasten.getCenter(new T.Vector3()), mass = kasten.getSize(new T.Vector3()), halt = new T.Group(), kipp = new T.Group();
  modell.position.sub(mitte); halt.add(modell); halt.scale.setScalar(Math.min(9 / Math.hypot(mass.x, mass.z), 5 / mass.y)); kipp.add(halt); s.szene.add(kipp); s.licht.position.set(4, 9, 10); s.licht.intensity = 3;
  for (const [x, y] of [[-8, 3], [8, 5]]) { const l = new T.DirectionalLight(new T.Color(STUFENFARBE[st]).lerp(new T.Color('#ffffff'), 0.4), 2.6); l.position.set(x, y, -6); s.szene.add(l); }
  // Effekte: wandernder Glanzstreifen ab Selten, Funken in der Seltenheitsfarbe, Leuchten im Takt, Schein um alles Helle
  const uhr = { value: 0 }, glueht = [], farbe = new T.Color(STUFENFARBE[st]); let zeit = 0;
  modell.traverse((m) => { if (m.userData.leuchtet) glueht.push(m.userData.leuchtet); });
  if (st >= 1 && !ruhig()) { const fertig = new Set(); modell.traverse((m) => { for (const q of [m.material].flat()) if (q?.map && !fertig.has(q)) { fertig.add(q); q.onBeforeCompile = (p) => { p.uniforms.uStreif = uhr; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = (modelMatrix * vec4(position, 1.0)).xyz;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt; uniform float uStreif;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat streif = vOrt.x + vOrt.y * 0.55 - uStreif; totalEmissiveRadiance += (diffuseColor.rgb * 1.1 + 0.1) * (exp(-streif * streif * 5.0) + 0.5 * exp(-(streif + 0.9) * (streif + 0.9) * 40.0));'); }; } }); }
  const N = ruhig() ? 0 : [0, 16, 34, 70, 100][st], ort = new Float32Array(N * 3), art_ = Array.from({ length: N }, () => [Math.random() * 11 - 5.5, Math.random(), Math.random() * 5 - 2.5, 0.35 + Math.random() * 0.8, Math.random() * 6]); let funken = null;
  if (N) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), v = x.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(0.2, 'rgba(255,255,255,.75)'); v.addColorStop(0.5, 'rgba(255,255,255,.16)'); v.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(ort, 3)); funken = new T.Points(g, new T.PointsMaterial({ map: new T.CanvasTexture(c), color: farbe.clone().lerp(new T.Color('#ffffff'), 0.35), size: 0.32, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); funken.frustumCulled = false; s.szene.add(funken); }
  const schein = document.createElement('canvas'), sx = schein.getContext('2d'); schein.className = 'schein'; schein.setAttribute('aria-hidden', 'true'); el.append(schein);
  const effekte = (dt) => {
    zeit += dt; uhr.value = -9 + ((zeit * 5.5) % 26); for (const q of glueht) q.emissiveIntensity = ruhig() ? 0.62 : 0.66 + Math.sin(zeit * 2.3) * 0.24 + Math.sin(zeit * 7.1) * 0.05;
    if (funken) { art_.forEach(([x, h, z_, v, p], i) => { const t = (h + (zeit * v) / 7) % 1; ort[i * 3] = x + Math.sin(zeit * v + p) * 0.35; ort[i * 3 + 1] = t * 8 - 4; ort[i * 3 + 2] = z_; }); funken.geometry.attributes.position.needsUpdate = true; funken.material.opacity = 0.62 + Math.sin(zeit * 3) * 0.2; }
  };
  /** Kleine Kopie des Bildes, nur die hellen Stellen; das Stylesheet zeichnet sie weich und legt sie darüber. */
  const strahle = () => { const q = s.r.domElement, w = 240, h = Math.round((240 * q.height) / q.width) || 1; if (schein.width !== w || schein.height !== h) { schein.width = w; schein.height = h; } sx.globalCompositeOperation = 'copy'; sx.drawImage(q, 0, 0, w, h); sx.globalCompositeOperation = 'multiply'; sx.drawImage(schein, 0, 0); if (!glueht.length) sx.drawImage(schein, 0, 0); };
  // Drehung mit Schwung: loslassen lässt weiterlaufen, danach pendelt es ruhig aus
  let w = -0.42, n = 0.06, vw = ruhig() ? 0 : Math.PI * 4.8, vn = 0, nah = 1, zug = null, frei = 0; const finger = new Map();
  const kleb = () => { finger.size === 2 && (zug = Math.hypot(...['x', 'y'].map((q) => [...finger.values()].reduce((m, f) => f[q] - m, 0)))); };
  el.onpointerdown = (e) => { el.setPointerCapture(e.pointerId); finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); kleb(); };
  el.onpointermove = (e) => { const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; frei = 0; if (finger.size === 2) { const alt = zug; kleb(); if (alt) nah = klemme((nah * alt) / zug / 1.35) * 1.35; nah = Math.max(0.45, nah); return; } w += dx * 0.011; n = Math.max(-NEIGUNG, Math.min(NEIGUNG, n + dy * 0.008)); vw = dx * 0.55; vn = dy * 0.3; };
  el.onpointerup = el.onpointercancel = (e) => { finger.delete(e.pointerId); zug = null; };
  el.addEventListener('wheel', (e) => { e.preventDefault(); nah = Math.max(0.45, Math.min(1.35, nah * (1 + e.deltaY * 0.0012))); }, { passive: false });
  el.onkeydown = (e) => { const t = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (t) { e.preventDefault(); vw += t[0]; vn += t[1]; frei = 0; } if (e.key === '+') nah = Math.max(0.45, nah * 0.9); if (e.key === '-') nah = Math.min(1.35, nah / 0.9); };
  let sicht = 1;
  const bild_ = (dt) => {
    if (!finger.size) { w += vw * dt; n = Math.max(-NEIGUNG, Math.min(NEIGUNG, n + vn * dt)); const brems = Math.exp(-dt * 2.4); vw *= brems; vn *= brems; frei += dt; if (frei > 2.6 && !ruhig()) { const seite = Math.round((w + 0.1) / Math.PI) * Math.PI; w += (seite - 0.1 + Math.sin((frei - 2.6) * 0.8 - 0.6) * 0.62 - w) * Math.min(1, dt * 1.4); n += (0.08 + Math.sin(frei * 0.5) * 0.07 - n) * Math.min(1, dt); } }
    kipp.rotation.set(n, 0, 0); halt.rotation.y = w; sicht += (nah - sicht) * Math.min(1, dt * 9); s.nah = sicht * Math.max(1, 1.55 / s.kamera.aspect); effekte(dt); s.zeichne(); strahle();
  };
  bild_(0); d.classList.add('fertig'); hilfe.textContent = matchMedia('(pointer: coarse)').matches ? 'Wischen dreht, zwei Finger holen es heran' : 'Ziehen dreht, das Mausrad holt es heran';
  stopp = lauf((t, dt) => { if (!offen) return false; bild_(Math.min(dt, 0.05)); return true; });
}
