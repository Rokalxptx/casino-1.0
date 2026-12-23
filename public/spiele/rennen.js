import { $, $$, avatar, bau, dauer, einsatzFeld, flaeche, geld, html, komma, lauf, merke, plus, ruhig, ton, warte } from '../ui.js';
import { PFERDE } from '../odds.js';
import { hinten, vorne } from './derby.js';

const TRIKOT = ['#ff3348', '#3d7bff', '#ffc83d', '#e9e9f0', '#ff6ac0', '#2fd06a'], TINTE = ['#fff', '#fff', '#1a1200', '#111', '#1c0010', '#00210f'];
const LANG = 100; // Rennstrecke in Pferdelängen-Einheiten

/** Zufall mit festem Startwert: So sehen alle dasselbe Rennen. */
const wuerfler = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Je Pferd ein Bogen mit 15 Galoppbildern und einem Standbild, gerendert mit werkstatt/pferd. */
const BOGEN = PFERDE.map(() => null);
const lade = () => Promise.all(BOGEN.map((b, i) => b || new Promise((ok) => { const q = new Image(); q.onload = () => { BOGEN[i] = q; ok(); }; q.onerror = ok; q.src = `bilder/pferde/${i}.webp`; })));
/** Zeichnet ein Pferd, ph = Gangphase, v = 0 (steht) bis 1 (voller Galopp). Ursprung am Boden unter der Brust. */
function pferd(c, i, ph, v) {
  const q = BOGEN[i]; if (!q) return; const n = v < 0.03 ? 15 : Math.floor((((ph / (Math.PI * 2)) % 1) + 1) * 15) % 15, b = q.width / 4, h = q.height / 4;
  c.drawImage(q, (n % 4) * b, Math.floor(n / 4) * h, b, h, -88, -91, 158, 158 * h / b);
}
export default function (el, ctx) {
  let wahl = 0, laeuft = false, weg = false, stopp = null, x = PFERDE.map(() => 0), ph = PFERDE.map((_, i) => i * 1.7), v = PFERDE.map(() => 0), kam = 0, sieger = -1, alle = ctx.ich.derby.e.length > 0 || merke('derby') === 'alle', start = 0, wetter = [];
  const staub = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" role="img" aria-label="Rennbahn mit sechs Pferden"></canvas><p class="startuhr" hidden></p></div>
    <div class="pult"><div class="wahl tischwahl" role="radiogroup" aria-label="Rennen"><button role="radio" data-m="">Allein</button><button role="radio" data-m="alle">Mit allen <i></i></button></div><div class="wahl pferdewahl" role="radiogroup" aria-label="Pferd wählen">${PFERDE.map(([n, c], i) => html`<button role="radio" data-p="${i}"><i style="background:${TRIKOT[i]};color:${TINTE[i]}">${i + 1}</i>${n}<small>${komma(100 / c)}×<br>${c} %</small></button>`)}</div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Rennen starten</button>`);
  const wegda = bau(html`<button class="leise wegda" hidden>Wette zurückziehen</button>`), leute = bau(html`<ul class="leute" hidden></ul>`), ahnen = bau(html`<p class="zielfolge" hidden></p>`), podest = bau(html`<ol class="siegerfoto" hidden></ol>`), uhr = $('.startuhr', el);
  $('.tischwahl', el).after(e.el); $('.pult', el).append(knopf, wegda, leute, ahnen); $('.buehne', el).append(podest);
  lade().then(() => { if (!weg && !stopp) male(0); });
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
      const da = alle ? wetter.filter((p) => p.pferd === i) : []; if (da.length) { const eng = B < 560, t = da.length > (eng ? 1 : 2) ? `${da[0].name} und ${da.length > 2 ? `${da.length - 1} andere` : da[1].name}` : da.map((p) => p.name).join(', '); c.font = '600 13px Geist'; c.textAlign = 'left'; const w = c.measureText(t).width, tx = X - 92 * sk < w + 62 ? X + 76 * sk : 41; c.fillStyle = 'rgba(8,8,11,.78)'; c.beginPath(); c.roundRect(tx, y - bahn * 0.68 + 1, w + 18, 24, 12); c.fill(); c.fillStyle = '#fff'; c.fillText(t, tx + 9, y - bahn * 0.68 + 14); }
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
  /** Zielfoto mit den ersten drei. */
  const nummer = (i) => html`<i style="background:${TRIKOT[i]};color:${TINTE[i]}">${i + 1}</i>`;
  function zielfoto(platz) {
    podest.innerHTML = platz.slice(0, 3).map((i, q) => { const da = alle ? wetter.filter((p) => p.pferd === i) : []; return html`<li class="${i === wahl ? 'meins' : ''}"><b>${q + 1}.</b>${nummer(i)}<span>${PFERDE[i][0]}${da.length ? html`<small>${da.map((p) => p.name).join(', ')}</small>` : ''}</span></li>`; }).join(''); podest.hidden = false;
  }
  /* ---------- Mit allen ---------- */
  const zeile = (p, betrag, art = '') => html`<li class="${p.id === ctx.ich.id ? 'ich' : ''} ${art}">${avatar(p)}<span><b>${p.name}</b><small>${p.pferd + 1}, ${PFERDE[p.pferd][0]}${p.bereit ? ', bereit' : ''}</small></span><em class="${art === 'sieger' ? 'plus' : art === 'raus' ? 'minus' : ''}">${betrag}</em></li>`;
  function neu() {
    $$('.tischwahl button', el).forEach((b) => { b.setAttribute('aria-checked', (b.dataset.m === 'alle') === alle); b.disabled = laeuft; });
    const d = ctx.ich.derby, ich = drin(); $('.tischwahl i', el).textContent = d.e.length || ''; leute.hidden = !alle; if (!alle) ahnen.hidden = true; if (laeuft) return;
    ahnen.hidden = !alle || !d.letzte.length; ahnen.innerHTML = html`Letzte Sieger ${d.letzte.slice(0, 8).map(nummer)}`; if (sieger < 0) podest.hidden = true;
    if (!alle) { knopf.disabled = false; knopf.textContent = 'Rennen starten'; wegda.hidden = uhr.hidden = true; e.sperre(false); zeige(); return; }
    wetter = d.e; start = d.rest == null ? 0 : performance.now() + d.rest; if (ich) wahl = ich.pferd;
    leute.innerHTML = d.e.length ? d.e.map((p) => zeile(p, geld(p.cent))).join('') : '<li class="leer">Noch keine Wette. Trau dich als Erster.</li>';
    e.sperre(!!ich); wegda.hidden = !ich; knopf.disabled = !!ich?.bereit; knopf.textContent = !ich ? 'Wetten' : ich.bereit ? 'Warte auf die anderen' : d.e.length > 1 ? 'Ich bin bereit' : 'Sofort starten';
    if (d.rest != null && sieger >= 0) { stopp?.(); stopp = null; sieger = -1; podest.hidden = true; x = x.map(() => 0); v = v.map(() => 0); kam = 0; }
    ticke(); zeige(); if (!stopp) male(0);
  }
  function ticke() {
    const s = start && alle && !laeuft ? Math.max(0, Math.ceil((start - performance.now()) / 1000)) : null; uhr.hidden = s == null; if (s == null) return;
    const t = s ? `Start in ${s} s` : 'Gleich geht es los'; if (uhr.textContent !== t) { uhr.textContent = t; if (s && s <= 3) ton.tick(); }
  }
  const takt = setInterval(ticke, 250);
  /** Das gemeinsame Rennen, auf jedem Gerät derselbe Verlauf. */
  async function runde(r) {
    laeuft = true; start = 0; wetter = r.teile; podest.hidden = true; if (r.mein) wahl = r.mein.pferd; e.sperre(true); knopf.disabled = true; knopf.textContent = 'Sie laufen'; wegda.hidden = true; ticke(); neu(); zeige();
    leute.innerHTML = r.teile.map((p) => zeile(p, geld(p.cent))).join('');
    if (r.mein && innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
    stopp?.(); await renne(r.platz, wuerfler(r.samen)); if (weg) return; sieger = r.platz[0]; male(0); zielfoto(r.platz);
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
    alle = !alle; merke('derby', alle ? 'alle' : 'allein'); wetter = []; podest.hidden = true; ton.chip(); neu(); male(0);
  };
  knopf.onclick = async () => {
    if (alle) return wette();
    knopf.disabled = laeuft = true; e.sperre(true); zeige();
    const r = await ctx.zug('rennen', { einsatz: e.cent, pferd: wahl }, e.cent);
    if (r) {
      if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      podest.hidden = true; stopp?.(); await renne(r.platz); if (weg) return;
      sieger = r.platz[0]; zielfoto(r.platz);
      ctx.fertig(r, r.platz[0] === wahl ? `${PFERDE[wahl][0]} gewinnt` : `${PFERDE[r.platz[0]][0]} gewinnt, deins wird ${r.platz.indexOf(wahl) + 1}.`);
    }
    knopf.disabled = laeuft = false; e.sperre(false); neu(); if (r && !ruhig()) traben();
  };
  neu();
  return { neu, runde, get alle() { return alle; }, get frei() { return !laeuft; }, ende() { weg = true; clearInterval(takt); stopp?.(); F.ende(); } };
}
