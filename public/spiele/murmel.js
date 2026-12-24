import { $, $$, bau, bild, html, dauer, einsatzFeld, merke, ruhig, ton, warte } from '../ui.js';
import { MURMELWETTE } from '../odds.js';
import { gemeinsam, wuerfler } from './gemeinsam.js';
import { aus, buehne3d, klemme } from '../drei/buehne.js';
import { rundstadt } from '../drei/raeume.js';

const MURMEL = [['Rote Rita', '#ff2f45'], ['Blauer Bernd', '#2f7bff'], ['Grüne Greta', '#1fd06a'], ['Gelber Günni', '#ffc81f'], ['Lila Lothar', '#a64bff'], ['Weiße Wanda', '#eef1f8']];
const WETTE = { sieg: ['Sieg', 'als Erste ins Ziel kommt'], podest: ['Podest', 'unter die ersten drei kommt'], letzte: ['Letzte', 'als Letzte ins Ziel kullert'] };
const RUF = ['Und sie rollen!', 'Hier wird gedrängelt!', 'Enge Kurve, viel Geschiebe!', 'Letzte Runde!', 'Zielgerade!'];
export default function (el, ctx) {
  let wer = Math.min(5, Math.max(0, +merke('murmel') || 0)), art = Object.hasOwn(WETTE, merke('murmelwette')) ? merke('murmelwette') : 'sieg', laeuft = false, weg = false, b = null, kugeln = [], kurve, lang;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see rennbahn">${bild('spiel/murmel', 'Sechs Murmeln auf der Bahn')}<ol class="lauf-stand" aria-hidden="true"></ol><output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="murmeln" role="radiogroup" aria-label="Murmel">${MURMEL.map(([n, f], i) => html`<button role="radio" data-i="${i}" style="--f:${f}"><i></i><span>${n}</span></button>`)}</div><div class="wahl wettart" role="radiogroup" aria-label="Wette">${Object.entries(WETTE).map(([k, [t]]) => html`<button role="radio" data-k="${k}">${t} <b>${MURMELWETTE[k][0]}×</b></button>`)}</div><p class="info"></p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), stand = $('.lauf-stand', el); $('.pult', el).prepend(e.el);
  const sag = (t, a = '') => { ansage.textContent = t; ansage.className = `ansage ${a}`; ansage.hidden = !t; };
  const tafel = (o) => { const t = o.join(); if (stand.dataset.o === t) return; stand.dataset.o = t; o.forEach((i, p) => { const l = stand.children[i]; l.style.setProperty('--p', p); $('b', l).textContent = p + 1; }); };
  stand.innerHTML = MURMEL.map(([n, f], i) => html`<li style="--f:${f};--p:${i}"><b>${i + 1}</b><i></i><span>${n.split(' ')[1]}</span></li>`).join('');
  function zeige() {
    $$('.murmeln button', el).forEach((x) => { x.setAttribute('aria-checked', +x.dataset.i === wer); x.disabled = laeuft || g.zu; }); $$('.wettart button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === art); x.disabled = laeuft || g.zu; }); [...stand.children].forEach((x, i) => x.classList.toggle('du', i === wer));
    e.sperre(laeuft || g.zu); if (!g.alle) { knopf.disabled = laeuft; knopf.textContent = laeuft ? 'Sie rollen …' : 'Rennen starten'; } $('.info', el).textContent = `Du bekommst ${MURMELWETTE[art][0]}×, wenn ${MURMEL[wer][0]} ${WETTE[art][1]}.`; g.male(laeuft);
  }
  const g = gemeinsam(el, ctx, 'murmel', { knopf, vor: e.el, nach: knopf, wette: () => [e.cent, { einsatz: e.cent, wer, art }], text: (w) => `${MURMEL[w.wer][0]}, ${WETTE[w.art][0]}`, orte: (w) => [$(`.murmeln [data-i="${w.wer}"]`, el)], nimm(w, c) { wer = w.wer; art = w.art; e.setze(c); }, zeige, zeig: ablauf });
  const RAD = 3.5, RUNDEN = 2.5, START = Math.PI * 0.5;
  function lege(i, s, quer, dreh) {
    const { T } = b, k = kugeln[i], u = klemme(s), p = kurve.getPointAt(u), t = kurve.getTangentAt(u), q = new T.Vector3().crossVectors(t, new T.Vector3(0, 1, 0)).normalize();
    k.position.copy(p).addScaledVector(q, quer); k.position.y += 0.2 + (Math.abs(quer) / 0.72) ** 3.2 * 0.3;
    if (dreh) k.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(q, -dreh / 0.2)); return k.position;
  }
  const reihe = (i) => [0.018 - Math.floor(i / 3) * 0.011, ((i % 3) - 1) * 0.42];
  let blick = null;
  /** Kamera außen neben dem Feld, schaut nach innen auf die Bahn. */
  function schau(s, dt) {
    const p = kurve.getPointAt(klemme(s)), ziel = s > 0.86, w = Math.atan2(p.z, p.x), soll = ziel ? [p.x + 1.5, p.y - 0.05, p.z, 6.6, 3.6, -4.2] : [p.x * 0.72, p.y - 0.15, p.z * 0.72, Math.cos(w + 0.32) * 7, 3.3, Math.sin(w + 0.32) * 7];
    if (!blick || dt === undefined) blick = soll; else { const k = 1 - Math.exp(-dt * 4.5); blick = blick.map((v, i) => v + (soll[i] - v) * k); }
    b.ziel.set(blick[0], blick[1], blick[2]); b.von.set(blick[3], blick[4], blick[5]);
  }
  function aufstellen() { kugeln.forEach((_, i) => lege(i, ...reihe(i))); blick = null; schau(0.02); b.zeichne(); }
  buehne3d(platz, { fov: 34, von: [0, 3, 8], ziel: [0, 5, 0], weite: 6.2 }).then((x) => {
    if (!x) return; if (weg) return x.ende(); b = x; const { T, M } = b; b.szene.environmentIntensity = 0.7; b.licht.intensity = 2.2; b.licht.position.set(4, 14, 6); Object.assign(b.licht.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
    const pt = []; for (let i = 0; i <= 60; i++) { const u = i / 60, w = START + u * RUNDEN * Math.PI * 2; pt.push(new T.Vector3(Math.cos(w) * RAD, 7.4 - u * 5.9, Math.sin(w) * RAD)); }
    // Aus der letzten Runde geradeaus hinaus auf die Zielgerade.
    const l = pt.at(-1), d = new T.Vector3().subVectors(l, pt.at(-2)).setY(0).normalize(); for (let i = 1; i <= 7; i++) pt.push(new T.Vector3(l.x + d.x * i * 1.15, l.y - 0.12 * i, l.z + d.z * i * 1.15));
    kurve = new T.CatmullRomCurve3(pt); kurve.arcLengthDivisions = 900; lang = kurve.getLength(); b.szene.add(M.rinne(kurve));
    // Turm: Lamellen, Lichtbänder, Kuppel mit Leuchtfeuer; je Halt ein Träger mit Klammer unter der Bahn
    const turm = new T.Group(), teil = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); turm.add(o); return o; }, dunkel = M.lack('#161830', 0.22), chrom = M.chrom(0.22), gold = M.gold(0.2);
    teil(new T.CylinderGeometry(0.44, 0.62, 9, 48), dunkel, 0, 4); for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2, q = teil(new T.BoxGeometry(0.05, 8.4, 0.12), chrom, Math.cos(w) * 0.55, 4.1, Math.sin(w) * 0.55); q.rotation.y = -w + Math.PI / 2; q.rotation.order = 'YXZ'; q.rotation.x = 0.02; }
    for (const [r, h, y] of [[1.25, 0.24, -0.28], [0.98, 0.22, -0.06], [0.78, 0.2, 0.14]]) teil(new T.CylinderGeometry(r, r + 0.05, h, 60), dunkel, 0, y); teil(new T.LatheGeometry([[0, 0.72], [0.2, 0.68], [0.42, 0.52], [0.56, 0.26], [0.6, 0]].map((v) => new T.Vector2(...v)), 48), M.glas('#7a5cff', { emissive: '#5a3dff', emissiveIntensity: 0.55 }), 0, 8.62); teil(new T.CylinderGeometry(0.68, 0.6, 0.22, 48), gold, 0, 8.52); teil(new T.CylinderGeometry(0.02, 0.035, 1, 10), chrom, 0, 9.8);
    for (let i = 0; i < 7; i++) for (const d of [-0.07, 0.07]) teil(new T.TorusGeometry(0.66 + (6 - i) * 0.014, 0.03, 10, 60).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: ['#ff3aa0', '#2fd0ff', '#ffc81f'][i % 3] }), 0, 1 + i * 1.12 + d);
    for (let i = 0; i < 20; i++) { const u = 0.02 + (i / 20) * 0.8, p = kurve.getPointAt(u), h = Math.hypot(p.x, p.z), hoch = new T.Vector3(0, 1, 0), stab = (a, z, r, m) => { const d = new T.Vector3().subVectors(z, a), q = teil(new T.CylinderGeometry(r, r, d.length(), 10), m); q.position.copy(a).addScaledVector(d, 0.5); q.quaternion.setFromUnitVectors(hoch, d.normalize()); }, an = (r, y) => new T.Vector3((p.x / h) * r, p.y + y, (p.z / h) * r); stab(an(0.5, -0.14), an(h + 0.62, -0.1), 0.045, chrom); stab(an(0.52, -0.75), an(h - 0.35, -0.13), 0.035, chrom); for (const r of [h - 0.6, h + 0.6]) { const q = teil(new T.SphereGeometry(0.075, 14, 10), gold); q.position.copy(an(r, -0.07)); } }
    b.szene.add(M.verschmelze(turm)); const feuer = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), new T.MeshBasicMaterial({ color: '#ff3a5a' })); feuer.position.y = 10.35; b.szene.add(feuer);
    // Zielbogen mit Karomuster
    const karo = M.leinwand(512, 128, (c) => { for (let y = 0; y < 4; y++) for (let k = 0; k < 16; k++) { c.fillStyle = (k + y) % 2 ? '#f5f5f7' : '#0a0a0c'; c.fillRect(k * 32, y * 32, 32, 32); } }), zp = kurve.getPointAt(0.965), zt = kurve.getTangentAt(0.965), bogen = new T.Group(), km = new T.MeshBasicMaterial({ map: karo, side: T.DoubleSide });
    const tafel_ = new T.Mesh(new T.BoxGeometry(2.1, 0.5, 0.08), km); tafel_.position.y = 1.75; bogen.add(tafel_); for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2, 16), M.chrom(0.2)); p.position.set(s * 0.95, 0.9, 0); bogen.add(p); } const st = new T.Mesh(new T.PlaneGeometry(1.2, 0.3).rotateX(-Math.PI / 2), km); st.position.y = 0.012; bogen.add(st); bogen.position.copy(zp); bogen.rotation.y = Math.atan2(zt.x, zt.z); b.szene.add(bogen);
    rundstadt(b);
    for (const [f, X, Z] of [['#ff3aa0', -6, 3], ['#2f8bff', 6, -3], ['#8a3dff', 0, -7]]) { const q = new T.PointLight(f, 60, 16, 1.6); q.position.set(X, 3.4, Z); b.szene.add(q); }
    kugeln = MURMEL.map(([, f]) => { const k = M.murmel(f); b.szene.add(k); return k; }); $('img', platz).hidden = true; aufstellen();
  });
  async function rennen(o, zz = Math.random) {
    aufstellen(); const platzVon = o.reduce((a, i, p) => { a[i] = p; return a; }, []), T0 = dauer(11500) / 1000, ZIEL = 0.965;
    // Jede Murmel hat ihre Zielzeit und unterwegs eigene Schwankungen; am Ziel klingen sie aus.
    const l = MURMEL.map((_, i) => ({ T: T0 * (1 + platzVon[i] * 0.017 + zz() * 0.006), a: zz() * 6.3, c: zz() * 6.3, k: 0.018 + zz() * 0.016, s: reihe(i)[0], von: reihe(i)[0], q: reihe(i)[1], heim: 0 }));
    for (const t of ['3', '2', '1']) { sag(t); ton.spiel([[520, 0, 0.1]], 'square', 0.04); await warte(dauer(480)); if (weg) return; } ton.spiel([[1040, 0, 0.3]], 'square', 0.05); sag(RUF[0]); let ruf = 0, klack = 0, fertig = 0;
    let zuletzt = 0;
    await b.spiele((t) => {
      const dt = t - zuletzt; zuletzt = t; // echte Zeit, damit die Kamera auch auf langsamen Geräten dranbleibt
      const alt = l.map((m) => m.s);
      l.forEach((m) => { const u = t / m.T; if (u >= 1) { m.s = Math.min(0.996 - m.heim * 0.0072, ZIEL + (1 - Math.exp(-(t - m.T) * 1.6)) * 0.04); if (!m.zu) { m.zu = true; m.heim = fertig++; ton.spiel([[880, 0, 0.1], [1320, 0.07, 0.22]], 'sine', 0.09); } return; } const v = 0.86 * u + 0.14 * u * u, w = Math.sin(Math.PI * u) * m.k; m.s = Math.max(m.s, m.von + (ZIEL - m.von) * v + w * (Math.sin(u * 9 + m.a) + 0.6 * Math.sin(u * 21 + m.c))); });
      // Seitlich ausweichen, damit sich keine zwei Murmeln durchdringen.
      for (let n = 0; n < 5; n++) for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const ds = (l[i].s - l[j].s) * lang, d = l[i].q - l[j].q, soll = Math.sqrt(Math.max(0, 0.41 ** 2 - ds * ds)); if (Math.abs(d) < soll) { const h = ((soll - Math.abs(d)) / 2) * (d < 0 ? -1 : 1) * 0.6; l[i].q += h; l[j].q -= h; if (n === 0 && t - klack > 0.12) { klack = t; ton.spiel([[1500 + Math.random() * 900, 0, 0.02]], 'sine', 0.03); } } }
      l.forEach((m, i) => { m.q = Math.max(-0.52, Math.min(0.52, m.q * Math.exp(-dt * 0.5))); lege(i, m.s, m.q, (m.s - alt[i]) * lang); });
      const ord = l.map((_, i) => i).sort((p, q) => (l[p].zu && l[q].zu ? l[p].heim - l[q].heim : l[q].s - l[p].s)); tafel(ord);
      const vorn = l[ord[0]].s, mitte = (vorn * 2 + l[ord[2]].s + l[wer].s) / 4; schau(vorn > 0.86 ? 0.94 : mitte, dt); const z = vorn > 0.84 ? 4 : vorn > 0.62 ? 3 : vorn > 0.4 ? 2 : vorn > 0.18 ? 1 : 0; if (z > ruf) { ruf = z; sag(RUF[z]); }
      return fertig < 6 || t < Math.max(...l.map((m) => m.T)) + 0.9;
    });
  }
  /** Spielt ein Rennen ab, allein oder für alle. Gibt die Überschrift für die Meldung zurück. */
  async function ablauf(r) {
    sag(''); if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (b && !ruhig()) await rennen(r.ord, r.samen == null ? Math.random : wuerfler(r.samen)); else await warte(dauer(700)); if (weg) return null; tafel(r.ord);
    const mein = r.alle || r.teile ? r.mein : r; sag(`${MURMEL[r.ord[0]][0]} gewinnt!`, mein?.zurueck ? 'ja' : ''); if (mein?.zurueck) ton.jubel(); return `${MURMEL[wer][0]} auf Platz ${r.ord.indexOf(wer) + 1}`;
  }
  knopf.onclick = async () => {
    if (laeuft || g.los()) return; const c = e.cent; if (c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    laeuft = true; zeige();
    const r = await ctx.zug('murmel', { einsatz: c, wer, art }, c); if (weg) return;
    if (r) { const t = await ablauf(r); if (weg) return; ctx.fertig(r, t); await warte(dauer(900)); if (weg) return; }
    laeuft = false; zeige();
  };
  $('.pult', el).addEventListener('click', (ev) => { const x = ev.target.closest('.murmeln button, .wettart button'); if (!x || x.disabled) return; if (x.dataset.i) { wer = +x.dataset.i; merke('murmel', wer); } else { art = x.dataset.k; merke('murmelwette', art); } ton.chip(); zeige(); });
  g.neu(); return { get alle() { return g.alle; }, get frei() { return !g.laeuft; }, runde: g.runde, neu() { if (!laeuft) g.neu(); }, ende() { weg = true; g.ende(); b?.ende(); } };
}
