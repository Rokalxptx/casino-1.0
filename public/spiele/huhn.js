import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ruhig, ton, warte, zahl } from '../ui.js';
import { HUHN, HUHN_SPUREN, huhnPays } from '../odds.js';
import { buehne3d, einaus, klemme } from '../drei/buehne.js';
import { funken } from '../funken.js';

const NAME = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer', irre: 'Irre' };
const mult = (s, n) => { const [a, b] = huhnPays(s, n); return Number(a) / Number(b); };
const kurz = (m) => (m >= 1000 ? zahl(Math.floor(m)) : m >= 100 ? zahl(m) : komma(Math.floor(m * 100) / 100)) + '×';
const B = 2.7, ZAUN = -2.1; // Breite einer Spur, Platz der Absperrung
const FUHRPARK = [['auto', '#2a6bff'], ['taxi', '#ffc21a'], ['laster', '#e01230'], ['sport', '#ff3d2a'], ['polizei', '#101216'], ['auto', '#22c47a'], ['laster', '#7a2df0'], ['auto', '#f2f4f8']];

export default function (el, ctx) {
  let stufe = merke('huhn') in HUHN ? merke('huhn') : 'mittel', warten = false, weg = false, b = null, tot = null, n = ctx.ich.huhn?.n || 0;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="strasse">${bild('spiel/huhn', 'Ein Huhn vor einer Straße')}</div><ol class="spuren" aria-label="Quoten je Spur"></ol></div><div class="pult"><div class="wahl" role="radiogroup" aria-label="Schwierigkeit">${Object.keys(HUHN).map((k) => html`<button role="radio" data-s="${k}">${NAME[k]}</button>`)}</div><p class="info"></p><div class="zuege" hidden><button class="haupt" data-t="lauf">Lauf!</button><button class="leise" data-t="cash"></button></div><button class="haupt" data-t="start">Huhn losschicken</button></div></div>`));
  const e = einsatzFeld(ctx), pult = $('.pult', el), info = $('.pult .info', el), platz = $('.strasse', el), f = funken($('.buehne', el));
  pult.prepend(e.el);
  const q = (t) => $(`[data-t=${t}]`, el);
  function zeige() {
    const r = ctx.ich.huhn, s = r?.stufe || stufe, [v, u] = HUHN[s];
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.s === s); x.disabled = !!r || warten; });
    e.sperre(!!r || warten); q('start').hidden = !!r; $('.zuege', el).hidden = !r; q('start').disabled = warten;
    if (r) { q('lauf').disabled = warten; q('cash').disabled = warten || !r.n; q('cash').textContent = r.n ? `${geld(Math.floor(r.bet * mult(s, r.n)))} nehmen` : 'Erst laufen'; }
    const p = `${komma((u / v) * 100).replace(',00', '')} %`;
    info.textContent = r ? `Nächste Spur zahlt ${kurz(mult(s, r.n + 1))}. Risiko überfahren zu werden: ${p}.` : `Auf jeder Spur erwischt es das Huhn mit ${p}. Die andere Seite zahlt ${kurz(mult(s, HUHN_SPUREN))}.`;
    $('.spuren', el).innerHTML = Array.from({ length: HUHN_SPUREN }, (_, i) => html`<li class="${r && i < r.n ? 'war' : ''} ${r && i === r.n ? 'dran' : ''} ${tot === i ? 'tot' : ''}">${kurz(mult(s, i + 1))}</li>`).join('');
    const li = $('.spuren', el).children[Math.min(HUHN_SPUREN - 1, r?.n ?? tot ?? 0)], ol = $('.spuren', el); ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.clientWidth / 2, behavior: 'smooth' });
    b && male(s);
  }

  /* ---------- Welt ---------- */
  let huhn, autos = [], deckel = [], zaeune = [], cam = 0, sicht = true, huhnAufgabe = null, malStufe = '', stehtN = -1;
  const xVon = (i) => i * B; // Platz i: 0 = Gehweg, 1..16 = Spur, 17 = drüben
  const male = (s) => {
    if (malStufe !== s) { malStufe = s; deckel.forEach((d, i) => d.schreib(kurz(mult(s, i + 1)))); }
    const k = ctx.ich.huhn?.n ?? n; if (stehtN === k) return; stehtN = k;
    deckel.forEach((d, i) => { d.material.emissiveIntensity = i < k ? 1.1 : i === k ? 0.75 : 0.28; d.material.color.set(i < k ? '#7dffb8' : '#fff'); });
  };
  function welt() {
    const { T, M, szene } = b, L = 17 * B, box = (w, h, d, m, x, y, z = 0) => { const g = new T.Mesh(new T.BoxGeometry(w, h, d), m); g.position.set(x, y, z); g.receiveShadow = true; szene.add(g); return g; };
    const asphalt = M.mat('#24262d', 0.92), weiss = new T.MeshStandardMaterial({ color: '#cfd4e2', emissive: '#aab4d0', emissiveIntensity: 0.35, roughness: 0.7 }), gelb = new T.MeshStandardMaterial({ color: '#ffc53a', emissive: '#ff9a1a', emissiveIntensity: 0.6, roughness: 0.6 }), weg_ = M.mat('#4a4d58', 0.9), gras = M.mat('#12522e', 0.95);
    box(16 * B, 0.3, 46, asphalt, 8.5 * B, -0.15, -6);
    for (const [x, w] of [[-0.05 * B, 1.1 * B], [17.05 * B, 1.1 * B]]) { box(w, 0.44, 46, weg_, x, -0.06, -6); }
    box(18, 0.4, 46, gras, -0.6 * B - 9, -0.06, -6); box(18, 0.4, 46, gras, 17.6 * B + 9, -0.06, -6);
    const strich = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.02, 1.3), weiss, 15 * 15), m4 = new T.Matrix4(); let z_ = 0;
    for (let i = 1; i < 16; i++) for (let j = 0; j < 15; j++) strich.setMatrixAt(z_++, m4.makeTranslation((i + 0.5) * B, 0.011, 12 - j * 2.9)); szene.add(strich);
    for (const x of [0.5 * B + 0.12, 16.5 * B - 0.12]) box(0.12, 0.03, 46, gelb, x, 0.01, -6);
    // Bäume, Laternen, Stall
    const stamm = M.mat('#5b3a22', 0.9), laub = M.mat('#1f8f4a', 0.85, 0, { flatShading: true }), baum = (x, z, s) => { const g = new T.Group(); g.add(new T.Mesh(new T.CylinderGeometry(0.14, 0.2, 1.1, 8), stamm)); g.children[0].position.y = 0.55; for (const [y, r] of [[1.4, 0.95], [2.1, 0.75], [2.7, 0.5]]) { const k = new T.Mesh(new T.IcosahedronGeometry(r, 0), laub); k.position.y = y; k.rotation.y = y * 3; g.add(k); } g.traverse((o) => { o.castShadow = true; }); g.position.set(x, 0.1, z); g.scale.setScalar(s); szene.add(g); };
    for (const [x, z, s] of [[-4.4, -4, 1.1], [-6.5, -8.5, 1.4], [-4.8, -13, 1.2], [-7, 1.5, 1], [-9, -3.5, 1.3], [L + 4.6, -4.5, 1.2], [L + 7, -9, 1.5], [L + 6.8, 1.8, 1.1]]) baum(x, z, s);
    const mast = M.mat('#2b2e38', 0.5, 0.6), birne = new T.MeshStandardMaterial({ color: '#fff', emissive: '#ffe2a8', emissiveIntensity: 2.2 });
    for (const x of [-1.05 * B, 17.75 * B]) for (const z of [-3.6, -11]) { box(0.12, 3.6, 0.12, mast, x, 1.8, z).castShadow = true; box(0.9, 0.1, 0.16, mast, x + (x < 0 ? 0.4 : -0.4), 3.6, z); box(0.4, 0.06, 0.2, birne, x + (x < 0 ? 0.65 : -0.65), 3.53, z); }
    const stall = new T.Group(), rot = M.lack('#b3202c', 0.45), dach = M.mat('#2a2c34', 0.8); stall.add(new T.Mesh(new T.BoxGeometry(3, 2, 2.4), rot)); stall.children[0].position.y = 1; for (const s of [-1, 1]) { const d = new T.Mesh(new T.BoxGeometry(2.1, 0.14, 2.9), dach); d.position.set(s * 0.85, 2.42, 0); d.rotation.z = -s * 0.52; stall.add(d); } const tuer = new T.Mesh(new T.PlaneGeometry(1.1, 1.3), new T.MeshStandardMaterial({ color: '#000', emissive: '#ffb43a', emissiveIntensity: 1.1 })); tuer.position.set(0, 0.7, 1.21); stall.add(tuer); stall.traverse((o) => { o.castShadow = true; }); stall.position.set(L + 3.4, 0.14, -1.6); stall.rotation.y = -0.35; szene.add(stall);
    // Gullydeckel mit Quote
    deckel = Array.from({ length: 16 }, (_, i) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const d = new T.Mesh(new T.CircleGeometry(0.98, 48), new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#fff', emissiveIntensity: 0.28, roughness: 0.6, transparent: true })); d.rotation.x = -Math.PI / 2; d.position.set(xVon(i + 1), 0.02, 1.95); d.receiveShadow = true; szene.add(d);
      d.schreib = (t) => { c.clearRect(0, 0, 256, 256); c.fillStyle = '#15171d'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#8b93a8'; c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 116, 0, 7); c.stroke(); c.lineWidth = 3; c.setLineDash([12, 9]); c.beginPath(); c.arc(128, 128, 102, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; let g = 74; do c.font = `800 ${g}px Geist, sans-serif`; while (c.measureText(t).width > 186 && (g -= 3)); c.fillText(t, 128, 134); tex.needsUpdate = true; }; return d;
    });
    // Absperrungen, die hinter dem Huhn stehen bleiben
    const rw = M.leinwand(512, 96, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 96); c.fillStyle = '#e8172f'; for (let x = -96; x < 512; x += 102) { c.beginPath(); c.moveTo(x, 96); c.lineTo(x + 51, 96); c.lineTo(x + 102, 0); c.lineTo(x + 51, 0); c.fill(); } }), brett = new T.MeshStandardMaterial({ map: rw, emissiveMap: rw, emissive: '#fff', emissiveIntensity: 0.25, roughness: 0.4 });
    zaeune = Array.from({ length: 16 }, (_, i) => { const g = new T.Group(); for (const y of [0.55, 0.95]) { const p = new T.Mesh(new T.BoxGeometry(2, 0.28, 0.1), brett); p.position.y = y; g.add(p); } for (const x of [-0.8, 0.8]) { const p = new T.Mesh(new T.BoxGeometry(0.1, 1.15, 0.12), mast); p.position.set(x, 0.57, -0.06); g.add(p); const l = new T.Mesh(new T.SphereGeometry(0.11, 14, 10), new T.MeshStandardMaterial({ color: '#ff9a1a', emissive: '#ff8a00', emissiveIntensity: 1.8 })); l.position.set(x, 1.22, 0); g.add(l); } g.traverse((o) => { o.castShadow = true; }); g.position.set(xVon(i + 1), 0, ZAUN); g.visible = false; szene.add(g); return g; });
    huhn = b.M.huhn(); huhn.scale.setScalar(0.92); szene.add(huhn);
    autos = FUHRPARK.map(([art, farbe], i) => { const g = M.auto(art, farbe); g.rotation.y = -Math.PI / 2; g.visible = false; szene.add(g); return { g, spur: 0, z: 99, v: 0, ruhe: i * 0.35, art, lang: g.lang }; });
    szene.add(b.licht.target);
  }
  /* Verkehr auf den Spuren vor dem Huhn. Auf freigegebenen Spuren bremsen die Autos an der Absperrung. */
  function verkehr(dt, t) {
    for (const [i, a] of autos.entries()) {
      if (a.g.blau) a.g.blau.forEach((l, k) => { l.material.emissiveIntensity = Math.floor(t * 7) % 2 === k ? 4 : 0.2; });
      if (a.jagd) { a.z += a.v * dt; a.g.position.z = a.z; if (a.z > 16) { a.jagd = false; a.z = 99; a.g.visible = false; a.ruhe = 1; } continue; }
      if (a.z > 13) {
        a.g.visible = false; a.ruhe -= dt; if (a.ruhe > 0) continue;
        // Freie Spur in Sichtweite suchen, die noch vor dem Huhn liegt
        const frei = []; for (let s = Math.max(1, n + 1); s <= Math.min(16, n + 7); s++) if (!autos.some((x) => x !== a && x.g.visible && x.spur === s && x.z < -7)) frei.push(s);
        if (!frei.length) { a.ruhe = 0.5; continue; }
        a.spur = frei[Math.floor(Math.random() * frei.length)]; a.z = -22 - Math.random() * 6; a.v = a.v0 = 10 + ((a.spur * 7) % 5) * 1.6 + Math.random() * 2; a.ruhe = 0.3 + Math.random() * 1.2 + i * 0.05; a.g.visible = true; a.g.position.x = xVon(a.spur);
      }
      const halt = a.spur <= n && a.z < ZAUN - 0.4 ? ZAUN - 0.5 - a.lang / 2 : Infinity;
      if (halt < Infinity) { const d = halt - a.z; a.v = d > 0 ? Math.min(a.v0, d * 3.2) : 0; } else a.v = a.v0 * (a.spur <= n + 1 && a.eil ? 2.6 : 1);
      a.z += a.v * dt; if (a.spur <= n - 3) a.z = 99; a.g.position.z = a.z; a.g.position.y = Math.abs(Math.sin(t * 17 + i)) * 0.012 * Math.min(1, a.v);
    }
  }
  function ruhe(t) {
    huhn.scale.set(0.92, 0.92 + Math.sin(t * 3.2) * 0.012, 0.92); huhn.kopf.rotation.y = Math.sin(t * 0.9) * 0.45 * (Math.sin(t * 0.37) > 0 ? 1 : 0.2); huhn.kopf.position.z = 0.42 + Math.max(0, Math.sin(t * 1.7) - 0.9) * 0.8; huhn.fluegel.forEach((x, i) => { x.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(t * 0.8) - 0.95) * 5; });
  }
  let welle = 0;
  function starte() {
    if (!b || weg) return; const nr = ++welle;
    b.spiele((t, dt) => {
      if (nr !== welle || weg) return false;
      verkehr(dt, t);
      if (huhnAufgabe) { if (huhnAufgabe(dt) === false) huhnAufgabe = null; } else if (tot === null) ruhe(t);
      for (const [i, z] of zaeune.entries()) { const da = i < n; if (da && !z.visible) { z.visible = true; z.fall = 0; } if (!da) z.visible = false; if (z.fall < 1) { z.fall = Math.min(1, z.fall + dt * 4); z.position.y = (1 - z.fall ** 2) * 4; } }
      const ziel = xVon(tot !== null ? tot + 1 : n); cam += (ziel - cam) * (1 - Math.exp(-dt * 4.2)); b.ziel.set(cam + 3.4, 0.7, -1.2); b.licht.position.set(cam + 6, 12, 7); b.licht.target.position.set(cam + 2, 0, -1);
      if (ruhig() && !huhnAufgabe && t > 0.4) return false;
      return sicht && !document.hidden;
    });
  }
  const stelle = () => { huhn.position.set(xVon(n), n && n < 17 ? 0 : 0.15, 1.0); huhn.rotation.set(0, Math.PI / 2 - 0.5, 0); huhn.scale.setScalar(0.92); };
  const io = new IntersectionObserver(([x]) => { sicht = x.isIntersecting; if (sicht) starte(); }), wach = () => { if (!document.hidden) starte(); };
  document.addEventListener('visibilitychange', wach);
  buehne3d(platz, { fov: 30, von: [-2.6, 11.2, 15], ziel: [3.4, 0.7, -1.2], weite: 13.5 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; welt(); cam = xVon(n); Object.assign(b.licht.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); b.licht.shadow.camera.updateProjectionMatrix(); $('img', platz).hidden = true; stelle(); zeige(); io.observe(platz); starte();
  });
  /** Zwei flinke Hüpfer auf die nächste Spur. */
  function huepfe(ziel, T) {
    return new Promise((ok) => {
      const von = huhn.position.clone(), nach = xVon(ziel), hoch = ziel > 0 && ziel < 17 ? 0 : 0.15; let t = 0, tritt = 0;
      huhnAufgabe = (dt) => {
        t += dt; const u = klemme(t / T), h = u * 2, w = Math.floor(Math.min(1.99, h)), p = h - w >= 1 ? 1 : h - w;
        if (w + 1 > tritt) { tritt = w + 1; ton.spiel([[760 + tritt * 90, 0, 0.05], [1020 + tritt * 90, 0.03, 0.05]], 'square', 0.018); }
        huhn.position.x = von.x + (nach - von.x) * einaus(u) * 0.35 + (nach - von.x) * u * 0.65; huhn.position.y = von.y + (hoch - von.y) * u + Math.sin(p * Math.PI) * 0.62; huhn.rotation.y = Math.PI / 2 - 0.5 * (1 - Math.sin(u * Math.PI)); huhn.rotation.x = 0;
        huhn.scale.set(0.92 - Math.sin(p * Math.PI) * 0.05, 0.92 + Math.sin(p * Math.PI) * 0.1, 0.92); huhn.fluegel.forEach((x, i) => { x.rotation.z = (i ? 1 : -1) * Math.sin(p * Math.PI) * 1.3; }); huhn.beine.forEach((x, i) => { x.rotation.x = Math.sin(u * 12.6 + i * Math.PI) * 0.8; }); huhn.kopf.rotation.y = 0;
        if (u < 1) return true; huhn.beine.forEach((x) => { x.rotation.x = 0; }); huhn.fluegel.forEach((x) => { x.rotation.z = 0; }); ok(); return false;
      };
    });
  }
  /** Das Auto kommt aus der Tiefe und trifft genau dann, wenn das Huhn auf der Spur steht. */
  async function unfall(ziel) {
    const a = autos.find((x) => x.spur === ziel && x.g.visible && x.z < -8) || autos.find((x) => !x.g.visible) || autos[2]; autos.forEach((x) => { if (x !== a && x.spur === ziel && x.g.visible && x.z < 0) { x.z = 99; x.g.visible = false; x.ruhe = 2; } });
    const T = 0.62, treff = 1.0 - a.lang / 2 - 0.3, v = 34; Object.assign(a, { spur: ziel, jagd: true, v, z: treff - v * (T + 0.06) }); a.g.visible = true; a.g.position.x = xVon(ziel);
    ton.spiel([[390, 0.1, 0.45], [490, 0.1, 0.45]], 'square', 0.05);
    const l = huepfe(ziel, T); starte(); await l; if (weg) return;
    ton.spiel([[70, 0, 0.35], [110, 0, 0.2], [1700, 0.02, 0.16], [1300, 0.12, 0.2]], 'sawtooth', 0.09);
    const r = platz.getBoundingClientRect(), bu = $('.buehne', el), v3 = huhn.position.clone(); v3.y = 1; v3.project(b.kamera); const o = bu.getBoundingClientRect(); f.federn(r.left - o.left + (v3.x * 0.5 + 0.5) * r.width, r.top - o.top + (-v3.y * 0.5 + 0.5) * r.height, 60);
    bu.classList.remove('beben'); void bu.offsetWidth; bu.classList.add('beben');
    await new Promise((ok) => { let t = 0; const x0 = huhn.position.x; huhnAufgabe = (dt) => { t += dt; const u = klemme(t / 1.25), y = 9 * t - 13.5 * t * t; huhn.position.set(x0 + 1.1 * u, Math.max(0.06, y + 0.2), 1 + 2.4 * u); huhn.rotation.set(t * 11 * (u < 1 ? 1 : 0), Math.PI / 2 + t * 8, 0); if (u >= 1) { huhn.rotation.set(0, 0.6, 0); huhn.scale.set(1.25, 0.1, 1.25); huhn.position.y = 0.02; ok(); return false; } return true; }; });
  }
  async function laufe() {
    const ziel = ctx.ich.huhn.n + 1, r = await ctx.zug('huhn.lauf'); if (!r) return;
    if (r.boom) {
      tot = r.n; if (b && !ruhig()) await unfall(ziel); else await warte(dauer(500)); if (weg) return;
      stehtN = -1; n = r.n; ctx.fertig(r, r.n ? `Plattgefahren auf Spur ${ziel}` : 'Plattgefahren auf Spur 1'); return;
    }
    // Wer noch auf der Spur ist, macht Platz.
    for (const a of autos) if (a.spur === ziel && a.g.visible && a.z > ZAUN - 3) a.v0 = 30;
    if (b && !ruhig()) { const T = 0.5; starte(); const drauf = autos.find((a) => a.spur === ziel && a.g.visible && a.z > ZAUN - 3 && a.z < 3.4); if (drauf) await warte(Math.max(0, ((3.4 - drauf.z) / 30) * 1000)); n = ziel; await huepfe(ziel, T); } else { n = ziel; if (b) { stelle(); starte(); } }
    if (weg) return;
    if (r.fertig) { if (b) { await huepfe(17, 0.7); n = 17; } ctx.regen(); ctx.fertig(r, 'Drüben! Alle 16 Spuren'); } else { ton.spiel([[523 * 1.06 ** ziel, 0, 0.12], [784 * 1.06 ** ziel, 0.07, 0.2]], 'triangle', 0.07); ctx.zeigeGeld(); }
  }
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { stufe = x.dataset.s; merke('huhn', stufe); ton.chip(); if (tot !== null || n) zurueck(); zeige(); } };
  function zurueck() { tot = null; n = 0; stehtN = -1; huhnAufgabe = null; if (b) { stelle(); starte(); } }
  pult.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button')?.dataset.t; if (!t || warten) return; warten = true; zeige();
    if (t === 'start') { const c = e.cent, r = await ctx.zug('huhn.start', { einsatz: c, stufe }, c); if (r) { zurueck(); ton.spiel([[700, 0, 0.06], [900, 0.08, 0.05], [720, 0.18, 0.12]], 'square', 0.03); ctx.zeigeGeld(); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'start', behavior: 'smooth' }); } }
    else if (t === 'lauf') await laufe();
    else { const r = await ctx.zug('huhn.cash'); if (r) ctx.fertig(r, `${kurz(mult(r.stufe, r.n))} nach ${r.n} ${r.n === 1 ? 'Spur' : 'Spuren'}`); }
    if (weg) return; warten = false; zeige();
  });
  if (!ctx.ich.huhn) n = 0;
  zeige();
  return { neu() { if (!warten) { const r = ctx.ich.huhn; if ((r?.n ?? n) !== n) { n = r.n; b && stelle(); } zeige(); } }, ende() { weg = true; io.disconnect(); document.removeEventListener('visibilitychange', wach); f.ende(); b?.ende(); } };
}
