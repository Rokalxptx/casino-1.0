// Skin unter der Lupe: dreht sich in 3D, lässt sich mit Finger, Maus oder Pfeiltasten drehen und heranholen.
import { $, bau, bild, geld, html, komma, lauf, ruhig, ton } from './ui.js';
import { KISTEN, KISTE_STUFE } from './odds.js';
import { DINGE, STUFEN, STUFENFARBE, zustand } from './dinge.js';
import { buehne3d, klemme } from './drei/buehne.js';

const NEIGUNG = 0.75;
/** ding: 'kiste-nummer', z: Abnutzung des eigenen Stücks, falls vorhanden. */
export async function lupe(ding, z) {
  const strich = ding.lastIndexOf('-'), k = ding.slice(0, strich), i = +ding.slice(strich + 1), eintrag = DINGE[k]?.[i]; if (!eintrag || $('.lupe')) return;
  const [name, art, muster, a, b] = eintrag, st = KISTE_STUFE[i], [waffe, titel] = name.split(' | ');
  const d = bau(html`<dialog class="lupe" style="--f:${STUFENFARBE[st]}" aria-label="${name}"><div class="blick" tabindex="0" role="img" aria-label="${name}, drehbar mit den Pfeiltasten">${bild('ding/' + ding, '')}</div><div class="schild"><div><small>${waffe}, ${STUFEN[st]}</small><h2>${titel}</h2></div><p><b>${geld((KISTEN[k].preis / 100) * KISTEN[k].wert[i])}</b>${z === undefined ? '' : html`<span>${zustand(z)}, ${komma(z)}</span>`}</p></div><p class="hilfe">Modell wird poliert</p><button class="leise" data-zu>Schließen</button></dialog>`);
  document.body.append(d); d.showModal(); ton.zisch(); $('img', d).loading = 'eager';
  let offen = true, buehne = null, stopp = null;
  d.addEventListener('close', () => { offen = false; stopp?.(); buehne?.ende(); d.remove(); });
  d.onclick = (e) => { if (e.target === d || e.target.closest('[data-zu]')) d.close(); };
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
    kipp.rotation.set(n, 0, 0); halt.rotation.y = w; sicht += (nah - sicht) * Math.min(1, dt * 9); s.nah = sicht * Math.max(1, 1.55 / s.kamera.aspect); s.zeichne();
  };
  bild_(0); d.classList.add('fertig'); hilfe.textContent = matchMedia('(pointer: coarse)').matches ? 'Wischen dreht, zwei Finger holen es heran' : 'Ziehen dreht, das Mausrad holt es heran';
  stopp = lauf((t, dt) => { if (!offen) return false; bild_(Math.min(dt, 0.05)); return true; });
}
