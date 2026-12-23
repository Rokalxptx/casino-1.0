import { $, $$, avatar, bau, dauer, einsatzFeld, flaeche, geld, html, komma, lauf, merke, plus, ruhig, ton, warte } from '../ui.js';
import { PFERDE } from '../odds.js';
import { hinten, vorne } from './derby.js';

const TRIKOT = ['#ff3348', '#3d7bff', '#ffc83d', '#e9e9f0', '#ff6ac0', '#2fd06a'], TINTE = ['#fff', '#fff', '#1a1200', '#111', '#1c0010', '#00210f'];
const FELL = [['#7a4422', '#2a140a'], ['#3b2419', '#0f0805'], ['#a8703c', '#f0e2c8'], ['#2b2a33', '#08080c'], ['#c9a06a', '#fff4dc'], ['#8d8f9a', '#3a3b44']];
const LANG = 100; // Rennstrecke in Pferdelängen-Einheiten

/** Zufall mit festem Startwert: So sehen alle dasselbe Rennen. */
const wuerfler = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
  let wahl = 0, laeuft = false, weg = false, stopp = null, x = PFERDE.map(() => 0), ph = PFERDE.map((_, i) => i * 1.7), v = PFERDE.map(() => 0), kam = 0, sieger = -1, alle = ctx.ich.derby.e.length > 0 || merke('derby') === 'alle', start = 0, wetter = [];
  const staub = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" role="img" aria-label="Rennbahn mit sechs Pferden"></canvas><p class="startuhr" hidden></p></div>
    <div class="pult"><div class="wahl tischwahl" role="radiogroup" aria-label="Rennen"><button role="radio" data-m="">Allein</button><button role="radio" data-m="alle">Mit allen <i></i></button></div><div class="wahl pferdewahl" role="radiogroup" aria-label="Pferd wählen">${PFERDE.map(([n, c], i) => html`<button role="radio" data-p="${i}"><i style="background:${TRIKOT[i]};color:${TINTE[i]}">${i + 1}</i>${n}<small>${komma(100 / c)}×<br>${c} %</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Rennen starten</button>`);
  const wegda = bau(html`<button class="leise wegda" hidden>Wette zurückziehen</button>`), leute = bau(html`<ul class="leute" hidden></ul>`), uhr = $('.startuhr', el);
  $('.tischwahl', el).after(e.el); $('.pult', el).append(knopf, wegda, leute);
  const F = flaeche($('canvas', el), () => { if (!stopp) male(0); });
  const drin = () => ctx.ich.derby.e.find((p) => p.id === ctx.ich.id);
  const zeige = () => $$('.pferdewahl button', el).forEach((b, i) => { b.setAttribute('aria-checked', i === wahl); b.disabled = laeuft || (alle && !!drin()); });
  $('.pferdewahl', el).onclick = (ev) => { const b = ev.target.closest('button'); if (b) { wahl = +b.dataset.p; ton.chip(); zeige(); male(0); } };
  function male(dt) {
    const { c, b: B, h: H } = F; if (!B) return;
    const oben = H * 0.3, bahn = (H - oben - 16) / 6, sk = Math.min(1.35, bahn / 58), E = Math.max(8.5, Math.min(13, B / 76)), px = (w) => B * 0.24 + (w - kam) * E;
    const jetzt = performance.now() / 1000; hinten(c, B, H, oben, kam * E, jetzt, laeuft && !ruhig());
    for (let i = 1; i < 6; i++) { c.fillStyle = 'rgba(255,240,215,.17)'; c.fillRect(0, oben + i * bahn, B, 1.5); }
    const Z = px(LANG); if (Z < B + 60) { const k = bahn / 5; for (let r = 0; r < 30; r++) for (let q = 0; q < 3; q++) { c.fillStyle = (r + q) % 2 ? '#fff' : '#0b0b0d'; c.fillRect(Z + q * k, oben + r * k, k + 0.5, k + 0.5); } c.fillStyle = '#8bdc3f'; c.shadowColor = '#8bdc3f'; c.shadowBlur = 24; c.fillRect(Z - 5, oben * 0.2, 5, oben * 0.8); c.shadowBlur = 0; c.fillStyle = '#0b0b0d'; c.beginPath(); c.roundRect(Z - 46, oben * 0.12, 92, 32, 9); c.fill(); c.fillStyle = '#fff'; c.font = '700 18px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Ziel', Z, oben * 0.12 + 17); }
    for (let i = 0; i < 6; i++) {
      const X = px(x[i]), y = oben + (i + 0.93) * bahn;
      if (i === wahl) { const g = c.createLinearGradient(X - 210, 0, X + 80, 0); g.addColorStop(0, TRIKOT[i] + '00'); g.addColorStop(0.65, TRIKOT[i] + '66'); g.addColorStop(1, TRIKOT[i] + '00'); c.fillStyle = g; c.fillRect(X - 210, y - bahn * 0.93 + 2, 290, bahn - 2); }
      c.fillStyle = 'rgba(20,8,0,.55)'; c.beginPath(); c.ellipse(X - 6 * sk, y, 38 * sk, 4.5 * sk, 0, 0, 7); c.fill();
      if (v[i] > 0.4 && Math.random() < 0.65) staub.push({ w: x[i] - 3.2, y: y - 2, vy: -14 - Math.random() * 26, l: 1, s: 3 + Math.random() * 5 });
      c.save(); c.translate(X, y); c.scale(sk, sk); pferd(c, i, ph[i], v[i]); c.restore();
      c.fillStyle = TRIKOT[i]; c.beginPath(); c.roundRect(10, y - bahn * 0.68, 26, 26, 8); c.fill(); c.fillStyle = TINTE[i]; c.font = '700 14px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 23, y - bahn * 0.68 + 14);
      const da = alle ? wetter.filter((p) => p.pferd === i) : []; if (da.length) { const eng = B < 560, t = da.length > (eng ? 1 : 2) ? `${da[0].name} und ${da.length > 2 ? `${da.length - 1} andere` : da[1].name}` : da.map((p) => p.name).join(', '); c.font = '600 13px Geist'; c.textAlign = 'left'; const w = c.measureText(t).width, tx = eng && X < B * 0.4 ? B - w - 28 : 41; c.fillStyle = 'rgba(8,8,11,.78)'; c.beginPath(); c.roundRect(tx, y - bahn * 0.68 + 1, w + 18, 24, 12); c.fill(); c.fillStyle = '#fff'; c.fillText(t, tx + 9, y - bahn * 0.68 + 14); }
    }
    if (sieger >= 0) { const X = px(x[sieger]) - 62 * sk, y = oben + (sieger + 0.52) * bahn; c.fillStyle = '#ffcf3f'; c.shadowColor = '#ffcf3f'; c.shadowBlur = 22; c.beginPath(); c.roundRect(X - 78, y - 15, 78, 30, 10); c.fill(); c.shadowBlur = 0; c.fillStyle = '#1a1000'; c.font = '700 16px Geist'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Sieger', X - 39, y + 1); }
    for (const p of staub) { p.l -= dt * 1.9; p.y += p.vy * dt; if (p.l > 0) { c.globalAlpha = p.l * 0.3; c.fillStyle = '#b89468'; c.beginPath(); c.arc(px(p.w), p.y, p.s * (2.2 - p.l), 0, 7); c.fill(); } } c.globalAlpha = 1; for (let i = staub.length; i--;) if (staub[i].l <= 0) staub.splice(i, 1);
    vorne(c, B, H, kam * E);
  }
  function renne(platz, zz = Math.random) {
    if (ruhig()) { x = x.map((_, i) => LANG + 4 - platz.indexOf(i) * 2.5); kam = LANG - 30; male(0); return Promise.resolve(); }
    // Jedes Pferd hat eine eigene Zielzeit; unterwegs schwankt das Tempo, am Ende stimmt die Reihenfolge genau.
    const zeit = PFERDE.map((_, i) => 8.4 + platz.indexOf(i) * (0.17 + zz() * 0.1) + platz.indexOf(i) * 0.05).map((z, i, a) => Math.max(z, ...platz.slice(0, platz.indexOf(i)).map((q) => a[q] + 0.07)));
    const w = PFERDE.map(() => [0, 1, 2].map((q) => [(zz() - 0.5) * (4.6 - q), zz() * 6.28, 1.1 + q * 0.9]));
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
  /* ---------- Mit allen ---------- */
  const zeile = (p, betrag, art = '') => html`<li class="${p.id === ctx.ich.id ? 'ich' : ''} ${art}">${avatar(p)}<span><b>${p.name}</b><small>${p.pferd + 1}, ${PFERDE[p.pferd][0]}${p.bereit ? ', bereit' : ''}</small></span><em class="${art === 'sieger' ? 'plus' : art === 'raus' ? 'minus' : ''}">${betrag}</em></li>`;
  function neu() {
    $$('.tischwahl button', el).forEach((b) => { b.setAttribute('aria-checked', (b.dataset.m === 'alle') === alle); b.disabled = laeuft; });
    const d = ctx.ich.derby, ich = drin(); $('.tischwahl i', el).textContent = d.e.length || ''; leute.hidden = !alle; if (laeuft) return;
    if (!alle) { knopf.disabled = false; knopf.textContent = 'Rennen starten'; wegda.hidden = uhr.hidden = true; e.sperre(false); zeige(); return; }
    wetter = d.e; start = d.rest == null ? 0 : performance.now() + d.rest; if (ich) wahl = ich.pferd;
    leute.innerHTML = d.e.length ? d.e.map((p) => zeile(p, geld(p.cent))).join('') : '<li class="leer">Noch keine Wette. Trau dich als Erster.</li>';
    e.sperre(!!ich); wegda.hidden = !ich; knopf.disabled = !!ich?.bereit; knopf.textContent = !ich ? 'Wetten' : ich.bereit ? 'Warte auf die anderen' : d.e.length > 1 ? 'Ich bin bereit' : 'Sofort starten';
    if (d.rest != null && sieger >= 0) { stopp?.(); stopp = null; sieger = -1; x = x.map(() => 0); v = v.map(() => 0); kam = 0; }
    ticke(); zeige(); if (!stopp) male(0);
  }
  function ticke() {
    const s = start && alle && !laeuft ? Math.max(0, Math.ceil((start - performance.now()) / 1000)) : null; uhr.hidden = s == null; if (s == null) return;
    const t = s ? `Start in ${s} s` : 'Gleich geht es los'; if (uhr.textContent !== t) { uhr.textContent = t; if (s && s <= 3) ton.tick(); }
  }
  const takt = setInterval(ticke, 250);
  /** Das gemeinsame Rennen, auf jedem Gerät derselbe Verlauf. */
  async function runde(r) {
    laeuft = true; start = 0; wetter = r.teile; if (r.mein) wahl = r.mein.pferd; e.sperre(true); knopf.disabled = true; knopf.textContent = 'Sie laufen'; wegda.hidden = true; ticke(); neu(); zeige();
    leute.innerHTML = r.teile.map((p) => zeile(p, geld(p.cent))).join('');
    if (r.mein && innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    stopp?.(); await renne(r.platz, wuerfler(r.samen)); if (weg) return; sieger = r.platz[0]; male(0);
    leute.innerHTML = [...r.teile].sort((a, b) => b.zurueck - b.cent - (a.zurueck - a.cent)).map((p) => zeile(p, plus(p.zurueck - p.cent), p.zurueck > p.cent ? 'sieger' : 'raus')).join('');
    if (r.mein) ctx.fertig(r.mein, sieger === wahl ? `${PFERDE[wahl][0]} gewinnt` : `${PFERDE[sieger][0]} gewinnt, deins wird ${r.platz.indexOf(wahl) + 1}.`); else ton.gewinn();
    if (!ruhig()) traben(); knopf.textContent = 'Nächstes Rennen gleich'; await warte(dauer(2600)); if (weg) return; laeuft = false; neu();
  }
  async function wette() {
    const ich = drin(); knopf.disabled = true;
    if (ich) await ctx.zug('derby.bereit', {}); else { const c = e.cent; if (await ctx.zug('derby.rein', { nr: ctx.ich.derby.nr, einsatz: c, pferd: wahl }, c)) ton.chip(); }
    if (weg || laeuft) return; ctx.zeigeGeld(); neu();
  }
  wegda.onclick = async () => { wegda.disabled = true; await ctx.zug('derby.weg', {}); wegda.disabled = false; if (!weg && !laeuft) { ctx.zeigeGeld(); neu(); } };
  $('.tischwahl', el).onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b || laeuft || (b.dataset.m === 'alle') === alle) return; if (alle && drin()) return ctx.meldung('Zieh erst deine Wette zurück.');
    alle = !alle; merke('derby', alle ? 'alle' : 'allein'); wetter = []; ton.chip(); neu(); male(0);
  };
  knopf.onclick = async () => {
    if (alle) return wette();
    knopf.disabled = laeuft = true; e.sperre(true); zeige();
    const r = await ctx.zug('rennen', { einsatz: e.cent, pferd: wahl }, e.cent);
    if (r) {
      if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      stopp?.(); await renne(r.platz); if (weg) return;
      sieger = r.platz[0];
      ctx.fertig(r, r.platz[0] === wahl ? `${PFERDE[wahl][0]} gewinnt` : `${PFERDE[r.platz[0]][0]} gewinnt, deins wird ${r.platz.indexOf(wahl) + 1}.`);
    }
    knopf.disabled = laeuft = false; e.sperre(false); neu(); if (r && !ruhig()) traben();
  };
  neu();
  return { neu, runde, get alle() { return alle; }, get frei() { return !laeuft; }, ende() { weg = true; clearInterval(takt); stopp?.(); F.ende(); } };
}
