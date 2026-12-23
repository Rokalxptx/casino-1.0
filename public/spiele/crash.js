import { $, bau, html, einsatzFeld, flaeche, geld, komma, lauf, ton, warte } from '../ui.js';
import { CRASH_FAIR, CRASH_START, crashMs, crashMult } from '../odds.js';
import { hoehe, reise, station } from './reise.js';

export default function (el, ctx) {
  let start = 0, fliegt = false, weg = false, abbruch, tot = null, ausstieg = null, zuletzt = 0, piep = 0;
  const sterne = Array.from({ length: 150 }, () => [Math.random(), Math.random(), 0.2 + Math.random() ** 3 * 0.8]), rauch = [], truemmer = [];
  const rakete = new Image(); rakete.src = 'bilder/teil/rakete.webp';
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" aria-hidden="true"></canvas><ol class="verlauf" aria-label="Letzte Runden"></ol><output class="mult">0,50×</output><p class="lage"></p></div>
    <div class="pult"><div class="auto"><label for="auto">Automatisch aussteigen bei</label><div class="feld"><input id="auto" inputmode="decimal" placeholder="aus" autocomplete="off"><span>×</span></div></div><p class="info">Die Rakete startet bei 0,5×. Unter 1× auszusteigen heißt Verlust, und jede fünfte kommt nicht bis ${komma(CRASH_FAIR)}×.</p></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Starten</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const anz = $('.mult', el), lage = $('.lage', el), F = flaeche($('canvas', el));
  const historie = () => { $('.verlauf', el).innerHTML = ctx.ich.crashs.slice(0, innerWidth < 760 ? 5 : 9).map((c) => html`<li class="${c >= 2 ? 'hoch' : c < 1 ? 'tief' : ''}">${komma(c)}×</li>`).join(''); };
  const farbe = (m) => (m < 1 ? '#ff5566' : m < 2 ? '#ffb02e' : m < 10 ? '#2fe08a' : '#7ad7ff');
  let ms = 0, wackel = 0, oben_ = 0;
  function male(t, dt) {
    const { c, b: B, h: H } = F; if (!B) return;
    const m = crashMult(ms), tempo = fliegt ? 0.05 + Math.min(1.6, ms / 9000) : 0.008, T = Math.max(ms, 7000), oben = Math.max(m * 1.12, 1.6);
    const li = 62, re = B - Math.max(90, B * 0.16), un = H - 46, ob = H * 0.2, px = (q) => li + (q / T) * (re - li), py = (x) => un - ((x - CRASH_START) / (oben - CRASH_START)) * (un - ob);
    c.clearRect(0, 0, B, H); c.save();
    if (wackel > 0.01) { c.translate((Math.random() - 0.5) * 24 * wackel, (Math.random() - 0.5) * 24 * wackel); wackel *= Math.exp(-dt * 5); }
    oben_ += (hoehe(m) - oben_) * (1 - Math.exp(-dt * (fliegt ? 9 : 3))); reise(c, B, H, oben_, t); const nacht = Math.min(1, 0.25 + oben_ * 0.5);
    for (const s of sterne) { s[0] -= tempo * s[2] * dt * 0.5; s[1] += tempo * s[2] * dt * 0.42; if (s[0] < 0) s[0] += 1; if (s[1] > 1) s[1] -= 1; c.globalAlpha = (0.25 + s[2] * 0.65) * nacht; c.strokeStyle = c.fillStyle = '#fff'; const x = s[0] * B, y = s[1] * H, l = tempo * s[2] * 26; if (l > 2) { c.lineWidth = s[2] * 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * 0.84); c.stroke(); } else { c.beginPath(); c.arc(x, y, s[2] * 1.4, 0, 6.3); c.fill(); } }
    c.globalAlpha = 1;
    // Hilfslinien: 1× ist die Grenze zwischen Verlust und Gewinn.
    const weite = oben - CRASH_START, schritt = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500].find((x) => weite / x < 6) || 5000;
    c.font = '500 13px Geist'; c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let x = schritt * Math.ceil((CRASH_START + 1e-6) / schritt); x < oben; x += schritt) { if (Math.abs(x - 1) < schritt * 0.4) continue; const y = py(x); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillText((x % 1 ? komma(x) : x.toLocaleString('de-DE')) + '×', li - 10, y); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(li, y, B - li - 16, 1); }
    const y1 = py(1); if (y1 < un - 8) { c.strokeStyle = 'rgba(255,85,102,.75)'; c.setLineDash([7, 7]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(li, y1); c.lineTo(B - 16, y1); c.stroke(); c.setLineDash([]); c.fillStyle = '#ff7a88'; c.fillText('1×', li - 10, y1); const v = c.createLinearGradient(0, y1, 0, un); v.addColorStop(0, 'rgba(255,60,80,.02)'); v.addColorStop(1, 'rgba(255,60,80,.14)'); c.fillStyle = v; c.fillRect(li, y1, B - li - 16, un - y1); }
    const x = px(ms), y = py(m), f = tot ? '#ff5566' : farbe(m);
    if (ms > 30) {
      c.beginPath(); c.moveTo(li, un); for (let i = 1; i <= 64; i++) { const q = (ms * i) / 64; c.lineTo(px(q), py(crashMult(q))); }
      c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = f; c.shadowColor = f; c.shadowBlur = 26; c.stroke(); c.shadowBlur = 0; c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
      c.lineTo(x, un); c.closePath(); const g = c.createLinearGradient(0, y, 0, un); g.addColorStop(0, f + '55'); g.addColorStop(1, f + '00'); c.fillStyle = g; c.fill();
    }
    if (ausstieg) { const q = crashMs(ausstieg), ax = px(q), ay = py(ausstieg); if (q <= ms) { c.fillStyle = '#fff'; c.shadowColor = '#2fe08a'; c.shadowBlur = 22; c.beginPath(); c.arc(ax, ay, 7, 0, 6.3); c.fill(); c.shadowBlur = 0; c.textAlign = 'center'; c.font = '600 15px Geist'; c.fillText(`${komma(ausstieg)}×`, ax, ay - 21); } }
    const w = Math.atan2(re - li, (((crashMult(ms + 50) - m) / 50) * T * (un - ob)) / (oben - CRASH_START)), r = Math.min(1, B / 700), dirx = Math.sin(w), diry = -Math.cos(w);
    if (fliegt && !tot) for (let i = 0; i < 3; i++) rauch.push({ x: x - dirx * 44 * r, y: y - diry * 44 * r, vx: -dirx * (130 + Math.random() * 120) + (Math.random() - 0.5) * 46, vy: -diry * (130 + Math.random() * 120) + (Math.random() - 0.5) * 46, l: 1, s: (5 + Math.random() * 7) * r });
    c.globalCompositeOperation = 'lighter';
    for (const p of rauch) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * 2.3; if (p.l > 0) { c.globalAlpha = p.l * 0.8; const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * (2 - p.l)); g.addColorStop(0, p.l > 0.7 ? '#fff3c4' : p.l > 0.35 ? '#ff9a2e' : '#c02a10'); g.addColorStop(1, 'rgba(255,60,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.s * (2 - p.l), 0, 6.3); c.fill(); } }
    for (const p of truemmer) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 1.4); p.vy = p.vy * Math.exp(-dt * 1.4) + 150 * dt; p.l -= dt * p.k; if (p.l > 0) { c.globalAlpha = Math.min(1, p.l * 1.4); const s = p.s * (1.5 - p.l * 0.5), g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, s); g.addColorStop(0, p.l > 0.75 ? '#fffbe8' : p.l > 0.45 ? '#ffb53a' : '#e0401a'); g.addColorStop(1, 'rgba(180,20,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, s, 0, 6.3); c.fill(); } }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    for (const l of [rauch, truemmer]) for (let i = l.length; i--;) if (l[i].l <= 0) l.splice(i, 1);
    if (!tot && rakete.complete && rakete.naturalWidth) { c.translate(x, y); c.rotate(w + (fliegt ? Math.sin(t * 31) * 0.014 : 0)); const h = 118 * r; c.drawImage(rakete, (-h * 0.61) / 2, -h * 0.52, h * 0.61, h); }
    c.restore();
    if (tot && !tot.knall) { tot.knall = true; wackel = 1; for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, v = Math.random() ** 0.6 * 460 * r; truemmer.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, l: 1, k: 0.6 + Math.random() * 1.1, s: (6 + Math.random() * 30) * r }); } ton.knall(); }
  }
  // Anzeige und Himmel laufen durchgehend, solange die Seite offen ist.
  const stopp = lauf((t, dt) => {
    if (weg) return false;
    if (document.hidden) return true;
    if (fliegt) {
      ms = Math.max(0, performance.now() - start); const m = crashMult(ms);
      anz.textContent = komma(Math.floor(m * 100) / 100) + '×'; anz.style.setProperty('--g', farbe(m));
      lage.textContent = station(m);
      if (ctx.ich.crash) knopf.textContent = `Raus mit ${geld(Math.floor(ctx.ich.crash.bet * m))}`;
      if (ms - piep > 420) { piep = ms; ton.spiel([[170 + Math.min(900, m * 60), 0, 0.12]], 'sine', 0.025); }
    }
    if (fliegt || truemmer.length || rauch.length || wackel > 0.01 || t - zuletzt > 0.033) { male(t, Math.max(dt, Math.min(0.05, t - zuletzt))); zuletzt = t; }
    return true;
  });
  function schluss(r) {
    if (!fliegt) return;
    fliegt = false; abbruch?.abort();
    knopf.disabled = false; knopf.textContent = 'Starten'; e.sperre(false); $('#auto', el).disabled = false;
    historie();
    if (!r) { ctx.zeigeGeld(); return; }
    const x = Math.floor((r.mult || r.punkt) * 100) / 100;
    anz.textContent = komma(x) + '×'; ms = crashMs(r.mult || r.punkt);
    if (r.mult) { ausstieg = r.mult; anz.style.setProperty('--g', farbe(r.mult)); lage.textContent = `Ausgestiegen. Abgestürzt wäre sie bei ${komma(r.punkt)}×.`; } else { tot = {}; anz.style.setProperty('--g', '#ff5566'); lage.textContent = r.punkt < 1 ? 'Nicht mal bis zum Einsatz gekommen' : 'Abgestürzt'; }
    ctx.fertig(r, r.mult ? `Ausgestiegen bei ${komma(r.mult)}×` : `Abgestürzt bei ${komma(r.punkt)}×`);
  }
  async function flieg() {
    fliegt = true; tot = ausstieg = null; piep = 0; start = performance.now() - ctx.ich.crash.seit;
    e.sperre(true); $('#auto', el).disabled = true; knopf.disabled = false;
    abbruch = new AbortController();
    const ich = abbruch;
    while (fliegt && !weg && ich === abbruch) {
      const a = await ctx.crashEnde(ich.signal);
      if (!fliegt || weg || ich !== abbruch) return;
      if (a && !a.ich.crash) return schluss(a.result);
      await warte(1000);
    }
  }
  knopf.onclick = async () => {
    knopf.disabled = true;
    if (fliegt) { const r = await ctx.zug('crash.cash'); if (r) schluss(r); else if (fliegt) knopf.disabled = false; return; }
    const s = $('#auto', el).value.trim().replace(',', '.'), c = e.cent, r = await ctx.zug('crash.start', { einsatz: c, auto: s ? Number(s) : null }, c);
    if (!r) { knopf.disabled = false; return; }
    ton.chip(); ctx.zeigeGeld();
    if (ctx.ich.crash) flieg(); else { fliegt = true; tot = ausstieg = null; const a = await ctx.crashEnde(); schluss(a?.result); }
  };
  historie();
  if (ctx.ich.crash) flieg();
  return { ende() { weg = true; abbruch?.abort(); stopp(); F.ende(); } };
}
