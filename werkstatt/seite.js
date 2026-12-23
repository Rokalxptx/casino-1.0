import * as T from '/drei/three.js';
import * as M from '/drei/modelle.js';
import { skin } from '/drei/waffen.js';
import { foto } from './foto.js';
window.skin = skin;
/** Großes Bild und auf Wunsch gleich eine kleine Fassung davon. */
window.fotografiere = async (bau, o) => {
  const gross = foto(r, env, bau(T, M), o); if (!o.klein) return [gross];
  const b = new Image(); b.src = gross; await b.decode(); const c = document.createElement('canvas'); c.width = o.klein; c.height = Math.round((o.klein * o.h) / o.w); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); return [gross, c.toDataURL('image/webp', 0.88)];
};
let r, env;
await document.fonts.load('700 100px Geist');
r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
document.body.append(r.domElement);
env = M.studio(r);
/** Rendert ein Modell freigestellt. o: {w,h,fov,von:[x,y,z],auf:[x,y,z],rand,glut} ; passt die Kamera an die Größe an. */
window.rendere = (bau, o = {}) => {
  const s = new T.Scene(), w = o.w ?? 640, h = o.h ?? 640, ding = bau(T, M);
  s.environment = env; s.add(ding);
  const l = new T.DirectionalLight('#fff', 2.2); l.position.set(4, 9, 7); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.radius = 5; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.03;
  Object.assign(l.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); s.add(l);
  for (const x of [-7, 7]) { const k = new T.DirectionalLight('#dfe8ff', 1.6); k.position.set(x, 3, -5); s.add(k); }
  if (o.glut) { const g = new T.PointLight(o.glut, 90, 30); g.position.set(-5, -1, -4); s.add(g); const g2 = new T.PointLight(o.glut, 60, 30); g2.position.set(6, 1, -5); s.add(g2); }
  const cam = new T.PerspectiveCamera(o.fov ?? 24, w / h, 0.1, 200), v = new T.Vector3(...(o.von ?? [0, 0.35, 1])).normalize();
  ding.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(ding, true), mitte = box.getCenter(new T.Vector3()); if (o.auf) mitte.add(new T.Vector3(...o.auf));
  // Abstand so, dass alle Ecken ins Bild passen
  let d = 5; cam.position.copy(mitte).addScaledVector(v, 100); cam.lookAt(mitte); cam.updateMatrixWorld(); const inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(), t = Math.tan((cam.fov * Math.PI) / 360) * (o.rand ?? 0.94), p = new T.Vector3();
  const proben = []; ding.traverse((m) => { if (m.isMesh) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 400))) proben.push(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv).clone()); } });
  for (const q of proben) d = Math.max(d, 100 + q.z + Math.max(Math.abs(q.y) / t, Math.abs(q.x) / (t * cam.aspect)) - 0) ; 
  if (proben.length) d = Math.max(...proben.map((q) => q.z + 100 + Math.max(Math.abs(q.y) / t, Math.abs(q.x) / (t * cam.aspect))));
  cam.position.copy(mitte).addScaledVector(v, d); cam.lookAt(mitte);
  // Feste Kamera für bildfüllende Szenen
  if (o.fest) { cam.position.set(...o.fest.pos); cam.lookAt(...o.fest.ziel); s.environmentIntensity = o.fest.hell ?? 1; l.intensity *= o.fest.hell ?? 1; s.children.forEach((k) => { if (k.isDirectionalLight && k !== l) k.intensity = 0.15; }); }
  r.setPixelRatio(1); r.setSize(w * 2, h * 2, false); r.render(s, cam);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h);
  s.traverse((m) => m.geometry?.dispose()); return c.toDataURL('image/webp', o.q ?? 0.86);
};
window.fertig = true;
