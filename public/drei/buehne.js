// 3D-Bühne für ein Spiel. Lädt three.js erst, wenn sie wirklich gebraucht wird.
import { lauf, ruhig } from '../ui.js';

let teile;
/** Schärfe aller Bühnen: sinkt, wenn das Gerät nicht nachkommt, und gilt dann auch für das nächste Spiel. */
let fein = 1, festgelegt = false;
/** Rührt sich 30 Sekunden niemand, stehen die Kulissen still. Das schont den Akku. */
let zuletzt = performance.now(); for (const e of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart']) addEventListener(e, () => { zuletzt = performance.now(); }, { passive: true, capture: true });
const schlaeft = () => performance.now() - zuletzt > 30_000;
const lade = () => (teile ||= Promise.all([import('./three.js'), import('./modelle.js'), document.fonts.load('700 40px Geist')]));

/**
 * Baut eine Szene in el. Ohne WebGL kommt null zurück, dann zeigt das Spiel sein Standbild.
 * o: { fov, von: [x,y,z], ziel: [x,y,z], weite: Breite, die mindestens ins Bild passen muss }
 */
export async function buehne3d(el, o) {
  let T, M, r;
  try {
    [T, M] = await lade();
    r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  r.debug.checkShaderErrors = false; // Die Prüfung hält jedes Mal die Grafikkarte an.
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.98;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  const cv = r.domElement; cv.className = 'drei'; cv.setAttribute('aria-hidden', 'true');
  el.append(cv);
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(o.fov ?? 26, 1, 0.1, 120);
  szene.environment = M.studio(r);
  const licht = new T.DirectionalLight('#ffffff', 2.4);
  licht.position.set(3.5, 11, 5); licht.castShadow = true; licht.shadow.mapSize.set(1024, 1024); licht.shadow.radius = 5; licht.shadow.bias = -0.0006; licht.shadow.normalBias = 0.03;
  Object.assign(licht.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  szene.add(licht);
  const b = { T, M, szene, kamera, r, licht, ziel: new T.Vector3(...(o.ziel ?? [0, 0, 0])), von: new T.Vector3(...o.von), nah: 1, takt: [], lebt: false };
  let stopp = null, tot = false, kalt = true, baut = false;
  b.zeichne = () => {
    if (tot || baut || !cv.width) return;
    // Die Shader entstehen vor dem ersten Bild im Hintergrund, solange friert die Seite nicht ein.
    if (kalt && szene.children.length > 1) { kalt = false; baut = true; r.compileAsync(szene, kamera).catch(() => {}).then(() => { baut = false; b.zeichne(); }); return; }
    // Auf schmalen Bildschirmen weiter weg, damit nichts abgeschnitten wird.
    const breit = 2 * Math.tan((kamera.fov * Math.PI) / 360) * b.von.length() * kamera.aspect;
    if (b.takt.length) { const t = ruhig() ? 1 : performance.now() / 1000; for (const f of b.takt) f(t); }
    // Rückt die Kamera weg, rückt der Nebel mit.
    if (szene.fog) { const n = (szene.fog.basis ??= [szene.fog.near, szene.fog.far]), d = b.von.length() * (Math.max(1, (o.weite ?? 0) / breit) - 1); szene.fog.near = n[0] + d; szene.fog.far = n[1] + d; }
    kamera.position.copy(b.ziel).addScaledVector(b.von, Math.max(1, (o.weite ?? 0) / breit) * b.nah); kamera.lookAt(b.ziel);
    r.render(szene, kamera);
  };
  /** Hält die Kulisse zwischen den Runden in Bewegung: halbe Bildrate, nur wenn sichtbar, und gar nicht auf Geräten, die nicht nachkommen. */
  let leer = false, sicht = true, lahm = 0;
  const auge = new IntersectionObserver(([x]) => { sicht = x.isIntersecting; }); auge.observe(el);
  const groesse = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(2, devicePixelRatio || 1) * fein); r.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); };
  // Bildzeiten während einer Runde: Ruckelt es, wird gröber gemalt. Bringt das nichts, liegt es nicht am Malen, und die Schärfe kommt zurück.
  let mess = [], vorher = 0;
  const miss = (ms) => {
    if (festgelegt || baut || ms > 1000) return; mess.push(ms); if (mess.length < 24) return; const mitte = mess.sort((x, y) => x - y)[12]; mess = [];
    if (vorher && mitte > vorher * 0.92) { fein = Math.min(1, fein / 0.78); festgelegt = true; groesse(); return; }
    vorher = 0; if (mitte > 23 && fein * 0.78 * Math.min(2, devicePixelRatio || 1) > 0.75) { vorher = mitte; fein *= 0.78; groesse(); }
  };
  /** Schatten zwischen den Runden nur jedes zweite Bild neu. */
  const schatten = (voll, n) => { r.shadowMap.autoUpdate = voll; if (!voll && n % 4 === 0) r.shadowMap.needsUpdate = true; };
  const pause = () => { if (!leer || tot || stopp || ruhig() || lahm > 12) { b.lebt = false; return; } b.lebt = true; let n = 0, vor = 0; const halt = lauf(() => { const t = performance.now(); if (n++ % 2) return true; if (!sicht || schlaeft()) { vor = 0; return true; } schatten(false, n - 1); if (vor) lahm = t - vor > 90 ? lahm + 1 : Math.max(0, lahm - 1); vor = t; b.zeichne(); if (lahm > 12) { b.lebt = false; stopp = null; return false; } return true; }); stopp = halt; };
  b.leerlauf = () => { leer = true; pause(); };
  /** Lässt f(sekunden, dt) laufen und zeichnet jedes Bild; das Versprechen ist erfüllt, wenn f false liefert. sanft: halbe Bildrate, schläft mit. */
  b.spiele = (f, sanft = false) => new Promise((fertig) => { stopp?.(); let n = 0, vor = 0; schatten(!sanft, 0); stopp = lauf((t, dt) => { if (tot) { fertig(); return false; } if (sanft) { if (n++ % 2 || schlaeft()) return true; schatten(false, n - 1); dt *= 2; } else { const j = performance.now(); if (vor) miss(j - vor); vor = j; } const weiter = f(t, dt); b.zeichne(); if (weiter === false) { stopp = null; schatten(true, 0); fertig(); queueMicrotask(pause); return false; } return true; }); });
  b.boden = (y, deckung = 0.55) => { const m = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: deckung })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; szene.add(m); return m; };
  const ro = new ResizeObserver(() => { groesse(); b.zeichne(); });
  ro.observe(el);
  b.ende = () => { tot = true; stopp?.(); ro.disconnect(); auge.disconnect(); szene.traverse((x) => { x.geometry?.dispose(); [x.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose?.(); }); }); r.dispose(); r.forceContextLoss(); cv.remove(); };
  return b;
}
export const aus = (x) => 1 - (1 - x) ** 3;
export const einaus = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const klemme = (x) => Math.min(1, Math.max(0, x));
