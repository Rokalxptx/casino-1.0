import { $, $$, bau, html, einsatzFeld, flaeche, komma, lauf, ruhig, ton } from '../ui.js';
import { PFERDE } from '../odds.js';

const TRIKOT = ['#ff3348', '#3d7bff', '#ffc83d', '#e9e9f0', '#ff6ac0', '#2fd06a'], TINTE = ['#fff', '#fff', '#1a1200', '#111', '#1c0010', '#00210f'];
const FELL = [['#7a4422', '#2a140a'], ['#3b2419', '#0f0805'], ['#a8703c', '#f0e2c8'], ['#2b2a33', '#08080c'], ['#c9a06a', '#fff4dc'], ['#8d8f9a', '#3a3b44']];
const LANG = 100; // Rennstrecke in Pferdelängen-Einheiten

/** Ein galoppierendes Pferd, ph = Gangphase, v = 0 (steht) bis 1 (voller Galopp). Ursprung am Boden unter der Brust. */
function pferd(c, i, ph, v) {
  const [fell, maehne] = FELL[i], T = Math.PI * 2, hub = Math.sin(ph * 2) * 2.6 * v, nick = Math.sin(ph) * 0.055 * v;
  const bein = (x, y, p, hinten, fern) => {
    // Oberschenkel schwingt, das untere Glied knickt beim Vorholen ein.
    const s = Math.sin(ph + p), a = (hinten ? 0.1 : -0.06) + s * 0.72 * v, k = Math.max(0, Math.cos(ph + p)) * 1.35 * v, r = hinten ? 1 : -1;
    const kx = x + Math.sin(a) * 15, ky = y + Math.cos(a) * 15, b = a - k * r * (hinten ? 1 : -1) * (hinten ? -0.75 : -1), fx = kx + Math.sin(hinten ? b - k * 0.5 : a - k) * 16, fy = ky + Math.cos(hinten ? b - k * 0.5 : a - k) * 16;
    c.strokeStyle = fern ? `color-mix(in srgb, ${fell} 55%, #000)` : fell; c.lineCap = 'round'; c.lineWidth = 6.4; c.beginPath(); c.moveTo(x, y); c.lineTo(kx, ky); c.stroke(); c.lineWidth = 3.7; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke();
    c.strokeStyle = '#0a0808'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + 1.6, fy + 1.4); c.stroke();
  };
  c.save(); c.translate(0, -33 + hub); c.rotate(nick);
  bein(-25, 2, 0.5, true, true); bein(15, 3, T * 0.62, false, true);
  c.strokeStyle = maehne; c.lineWidth = 5; c.beginPath(); c.moveTo(-33, -8); c.bezierCurveTo(-45, -12 - v * 4 + Math.sin(ph) * 4, -50, -4 * v + Math.sin(ph + 1) * 5, -62 + (1 - v) * 18, 2 + (1 - v) * 20 + Math.sin(ph + 2) * 5); c.stroke();
  const g = c.createLinearGradient(0, -18, 0, 14); g.addColorStop(0, `color-mix(in srgb, ${fell} 78%, #fff)`); g.addColorStop(0.5, fell); g.addColorStop(1, `color-mix(in srgb, ${fell} 55%, #000)`); c.fillStyle = g;
  c.beginPath(); c.moveTo(-34, -6); c.bezierCurveTo(-32, -17, -18, -15, -6, -12); c.bezierCurveTo(4, -11, 10, -15, 17, -17); c.bezierCurveTo(26, -13, 27, 2, 18, 8); c.bezierCurveTo(6, 13, -10, 9, -20, 9); c.bezierCurveTo(-32, 11, -37, 3, -34, -6); c.fill();
  c.save(); c.translate(18, -11); c.rotate(-0.1 - nick * 3); c.beginPath(); c.moveTo(-8, 1); c.bezierCurveTo(0, -12, 8, -24, 17, -30); c.lineTo(20, -35); c.lineTo(23, -30); c.bezierCurveTo(28, -28, 35, -21, 38, -17); c.bezierCurveTo(38, -13, 34, -12, 30, -14); c.bezierCurveTo(24, -16, 21, -16, 18, -12); c.bezierCurveTo(13, -3, 10, 6, 4, 11); c.closePath(); c.fill();
  c.strokeStyle = maehne; c.lineWidth = 4; for (let q = 0; q < 5; q++) { const x = -3 + q * 4.6, y = -5 - q * 6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 7, y - 3 + Math.sin(ph + q) * 2, x - 9 - v * 5, y + 5 + Math.sin(ph + q * 0.8) * 3); c.stroke(); } c.fillStyle = '#060405'; c.beginPath(); c.arc(25, -24, 1.5, 0, 7); c.fill(); c.strokeStyle = '#f3e2b8'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(29, -26); c.lineTo(30, -15); c.lineTo(3, -8); c.stroke(); c.restore();
  bein(-25, 3, 0, true); bein(16, 4, T * 0.5, false);
  // Jockey
  const w = Math.sin(ph + 0.6) * 1.8 * v; c.fillStyle = '#f4f4f6'; c.beginPath(); c.roundRect(-9, -15, 17, 7, 3); c.fill(); c.strokeStyle = '#f7f7fa'; c.lineWidth = 5; c.beginPath(); c.moveTo(-3, -18 + w); c.lineTo(5, -12); c.lineTo(1, -3); c.stroke(); c.strokeStyle = '#111'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(1, -4); c.lineTo(3, 3); c.stroke();
  c.fillStyle = TRIKOT[i]; c.beginPath(); c.moveTo(-7, -20 + w); c.quadraticCurveTo(-3, -31 + w, 11, -31 + w); c.quadraticCurveTo(13, -24 + w, 3, -17 + w); c.closePath(); c.fill(); c.strokeStyle = TRIKOT[i]; c.lineWidth = 4; c.beginPath(); c.moveTo(9, -28 + w); c.lineTo(15, -21 + w); c.lineTo(21, -21); c.stroke(); c.fillStyle = TRIKOT[i]; c.beginPath(); c.arc(14, -35 + w, 5.4, 0, 7); c.fill(); c.fillStyle = '#0006'; c.fillRect(14, -36 + w, 8, 2); c.restore();
}
export default function (el, ctx) {
  let wahl = 0, laeuft = false, weg = false, stopp = null, x = PFERDE.map(() => 0), ph = PFERDE.map((_, i) => i * 1.7), v = PFERDE.map(() => 0), kam = 0, sieger = -1;
  const staub = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" role="img" aria-label="Rennbahn mit sechs Pferden"></canvas></div>
    <div class="pult"><div class="wahl pferdewahl" role="radiogroup" aria-label="Pferd wählen">${PFERDE.map(([n, c], i) => html`<button role="radio" data-p="${i}"><i style="background:${TRIKOT[i]};color:${TINTE[i]}">${i + 1}</i>${n}<small>${komma(100 / c)}×<br>${c} %</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Rennen starten</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const F = flaeche($('canvas', el), () => { if (!stopp) male(0); });
  const zeige = () => $$('.pferdewahl button', el).forEach((b, i) => { b.setAttribute('aria-checked', i === wahl); b.disabled = laeuft; });
  $('.pferdewahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { wahl = +b.dataset.p; ton.chip(); zeige(); male(0); } };
  function male(dt) {
    const { c, b: B, h: H } = F; if (!B) return;
    const oben = H * 0.3, bahn = (H - oben - 16) / 6, sk = Math.min(1.35, bahn / 58), E = Math.max(8.5, Math.min(13, B / 76)), px = (w) => B * 0.24 + (w - kam) * E;
    const himmel = c.createLinearGradient(0, 0, 0, oben); himmel.addColorStop(0, '#05070d'); himmel.addColorStop(1, '#16241c'); c.fillStyle = himmel; c.fillRect(0, 0, B, oben);
    // Tribüne mit Lichtern, langsamer als die Bahn
    const t0 = kam * E * 0.25; for (let i = -1; i < B / 130 + 2; i++) { const X = i * 130 - (t0 % 130); c.fillStyle = '#0c1210'; c.fillRect(X, oben * 0.36, 122, oben * 0.6); for (let r = 0; r < 4; r++) for (let q = 0; q < 13; q++) { const z = Math.sin((i + Math.floor(t0 / 130)) * 91.7 + r * 13.3 + q * 7.1) * 43758.5, u = z - Math.floor(z); c.fillStyle = TRIKOT[Math.floor(u * 6)]; c.globalAlpha = 0.3 + u * 0.45; c.beginPath(); c.arc(X + 9 + q * 9, oben * (0.46 + r * 0.13) + (laeuft ? Math.sin(performance.now() / 90 + u * 40) * 1.6 : 0), 2.5, 0, 7); c.fill(); } c.globalAlpha = 1; if (i % 2 === 0) { const g = c.createRadialGradient(X, oben * 0.2, 0, X, oben * 0.2, 90); g.addColorStop(0, 'rgba(230,255,220,.85)'); g.addColorStop(0.08, 'rgba(210,255,190,.32)'); g.addColorStop(1, 'rgba(190,255,160,0)'); c.fillStyle = g; c.fillRect(X - 90, 0, 180, oben); c.fillStyle = '#2a332d'; c.fillRect(X - 1.5, oben * 0.2, 3, oben * 0.7); } }
    for (let i = 0; i < 6; i++) { const y = oben + i * bahn; c.fillStyle = i % 2 ? '#3a2a1c' : '#423021'; c.fillRect(0, y, B, bahn + 1); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(0, y, B, 1.5); }
    c.globalAlpha = 0.24; c.fillStyle = '#140c06'; for (let i = 0; i < 90; i++) { const X = (((i * 137.5 - kam * E) % (B + 60)) + B + 60) % (B + 60) - 30; c.fillRect(X, oben + ((i * 61.8) % (H - oben - 16)), 9 + (i % 5) * 5, 2); } c.globalAlpha = 1;
    const glanz = c.createLinearGradient(0, oben, 0, H); glanz.addColorStop(0, 'rgba(200,255,170,.13)'); glanz.addColorStop(1, 'rgba(0,0,0,.34)'); c.fillStyle = glanz; c.fillRect(0, oben, B, H - oben);
    c.fillStyle = '#e8efe6'; c.fillRect(0, oben - 13, B, 3); for (let X = -(kam * E) % 46; X < B; X += 46) c.fillRect(X, oben - 13, 3, 15);
    const Z = px(LANG); if (Z < B + 60) { const k = bahn / 5; for (let r = 0; r < 30; r++) for (let q = 0; q < 3; q++) { c.fillStyle = (r + q) % 2 ? '#fff' : '#0b0b0d'; c.fillRect(Z + q * k, oben + r * k, k + 0.5, k + 0.5); } c.fillStyle = '#8bdc3f'; c.shadowColor = '#8bdc3f'; c.shadowBlur = 24; c.fillRect(Z - 5, oben * 0.2, 5, oben * 0.8); c.shadowBlur = 0; c.fillStyle = '#0b0b0d'; c.beginPath(); c.roundRect(Z - 46, oben * 0.12, 92, 32, 9); c.fill(); c.fillStyle = '#fff'; c.font = '700 18px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Ziel', Z, oben * 0.12 + 17); }
    for (let i = 0; i < 6; i++) {
      const X = px(x[i]), y = oben + (i + 0.93) * bahn;
      if (i === wahl) { const g = c.createLinearGradient(X - 210, 0, X + 80, 0); g.addColorStop(0, TRIKOT[i] + '00'); g.addColorStop(0.65, TRIKOT[i] + '66'); g.addColorStop(1, TRIKOT[i] + '00'); c.fillStyle = g; c.fillRect(X - 210, y - bahn * 0.93 + 2, 290, bahn - 2); }
      c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(X - 6 * sk, y, 38 * sk, 4.5 * sk, 0, 0, 7); c.fill();
      if (v[i] > 0.4 && Math.random() < 0.65) staub.push({ w: x[i] - 3.2, y: y - 2, vy: -14 - Math.random() * 26, l: 1, s: 3 + Math.random() * 5 });
      c.save(); c.translate(X, y); c.scale(sk, sk); pferd(c, i, ph[i], v[i]); c.restore();
      c.fillStyle = TRIKOT[i]; c.beginPath(); c.roundRect(10, y - bahn * 0.68, 26, 26, 8); c.fill(); c.fillStyle = TINTE[i]; c.font = '700 14px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 23, y - bahn * 0.68 + 14);
    }
    if (sieger >= 0) { const X = px(x[sieger]) - 62 * sk, y = oben + (sieger + 0.52) * bahn; c.fillStyle = '#ffcf3f'; c.shadowColor = '#ffcf3f'; c.shadowBlur = 22; c.beginPath(); c.roundRect(X - 78, y - 15, 78, 30, 10); c.fill(); c.shadowBlur = 0; c.fillStyle = '#1a1000'; c.font = '700 16px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Sieger', X - 39, y + 1); }
    for (const p of staub) { p.l -= dt * 1.9; p.y += p.vy * dt; if (p.l > 0) { c.globalAlpha = p.l * 0.3; c.fillStyle = '#b89468'; c.beginPath(); c.arc(px(p.w), p.y, p.s * (2.2 - p.l), 0, 7); c.fill(); } } c.globalAlpha = 1; for (let i = staub.length; i--;) if (staub[i].l <= 0) staub.splice(i, 1);
  }
  function renne(platz) {
    if (ruhig()) { x = x.map((_, i) => LANG + 4 - platz.indexOf(i) * 2.5); kam = LANG - 30; male(0); return Promise.resolve(); }
    // Jedes Pferd hat eine eigene Zielzeit; unterwegs schwankt das Tempo, am Ende stimmt die Reihenfolge genau.
    const zeit = PFERDE.map((_, i) => 8.4 + platz.indexOf(i) * (0.17 + Math.random() * 0.1) + platz.indexOf(i) * 0.05).map((z, i, a) => Math.max(z, ...platz.slice(0, platz.indexOf(i)).map((q) => a[q] + 0.07)));
    const w = PFERDE.map(() => [0, 1, 2].map((q) => [(Math.random() - 0.5) * (4.6 - q), Math.random() * 6.28, 1.1 + q * 0.9]));
    let huf = 0; x = x.map(() => 0); kam = 0; sieger = -1;
    return new Promise((ok) => {
      stopp = lauf((t, dt) => {
        if (weg) { ok(); return false; }
        for (let i = 0; i < 6; i++) {
          const u = t / zeit[i], alt = x[i], an = Math.min(1, t / 1.1);
          // Schwankung verschwindet am Start und im Ziel.
          const s = u < 1 ? Math.sin(Math.min(1, u) * Math.PI) ** 0.8 * w[i].reduce((a, [h, p, f]) => a + h * Math.sin(u * 6.28 * f + p), 0) : 0;
          x[i] = Math.max(alt, u < 1 ? LANG * (u - (0.055 * (1 - Math.exp(-u * 18))) * (1 - u)) + s : LANG + (t - zeit[i]) * (LANG / zeit[i]) * Math.exp(-(t - zeit[i]) * 0.5));
          v[i] = Math.min(1, an, ((x[i] - alt) / Math.max(dt, 1e-3)) / 8); ph[i] += dt * (7 + v[i] * 10.5);
        }
        const vorn = Math.max(...x), ziel = Math.min(Math.max(0, vorn - (F.b * 0.5) / Math.max(8.5, Math.min(13, F.b / 76))), LANG - (F.b * (F.b < 600 ? 0.2 : 0.42)) / Math.max(8.5, Math.min(13, F.b / 76))); kam += (Math.max(0, ziel) - kam) * Math.min(1, dt * 3.2);
        if (x[platz[0]] >= LANG) sieger = platz[0];
        if (t - huf > 0.115) { huf = t; ton.spiel([[95 + Math.random() * 45, 0, 0.045]], 'square', 0.026); }
        male(dt);
        if (t > Math.max(...zeit) + 0.55) { stopp = null; ok(); return false; }
        return true;
      });
    });
  }
  /** Nach dem Zieleinlauf austraben, damit nichts mitten in der Bewegung einfriert. */
  function traben() { const v0 = [...v]; stopp?.(); stopp = lauf((t, dt) => { if (weg || laeuft) return false; const a = Math.max(0, 1 - t / 1.6); for (let i = 0; i < 6; i++) { v[i] = v0[i] * a; x[i] += dt * 7 * a * a; ph[i] += dt * 13 * a; } male(dt); if (a <= 0 && !staub.length) { stopp = null; return false; } return true; }); }
  knopf.onclick = async () => {
    knopf.disabled = laeuft = true; e.sperre(true); zeige();
    const r = await ctx.zug('rennen', { einsatz: e.cent, pferd: wahl }, e.cent);
    if (r) {
      if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      stopp?.(); await renne(r.platz); if (weg) return;
      sieger = r.platz[0];
      ctx.fertig(r, r.platz[0] === wahl ? `${PFERDE[wahl][0]} gewinnt` : `${PFERDE[r.platz[0]][0]} gewinnt, deins wird ${r.platz.indexOf(wahl) + 1}.`);
    }
    knopf.disabled = laeuft = false; e.sperre(false); zeige(); if (r && !ruhig()) traben();
  };
  zeige();
  return { ende() { weg = true; stopp?.(); F.ende(); } };
}
