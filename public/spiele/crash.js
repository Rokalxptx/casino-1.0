import { $, $$, avatar, bau, html, einsatzFeld, flaeche, geld, komma, lauf, merke, plus, ton, warte } from '../ui.js';
import { CRASH_FAIR, CRASH_START, crashMs, crashMult } from '../odds.js';
import { hoehe, reise, station } from './reise.js';

export default function (el, ctx) {
  let start = 0, fliegt = false, weg = false, abbruch, tot = null, ausstieg = null, zuletzt = 0, piep = 0;
  // Mit allen: eine Rakete für jeden. nachhall = Absturz steht noch auf dem Bildschirm, springer = Fallschirme der anderen.
  let alle = !ctx.ich.crash && (ctx.ich.flug.e.length > 0 || merke('flugtisch') === 'alle'), nachhall = false, abflug = 0, springt = false, springer = [];
  const drin = () => ctx.ich.flug.e.find((x) => x.id === ctx.ich.id);
  const sterne = Array.from({ length: 150 }, () => [Math.random(), Math.random(), 0.2 + Math.random() ** 3 * 0.8]), rauch = [], truemmer = [];
  const rakete = new Image(); rakete.src = 'bilder/teil/rakete.webp';
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" aria-hidden="true"></canvas><ol class="verlauf" aria-label="Letzte Runden"></ol><output class="mult">0,50×</output><p class="lage"></p></div>
    <div class="pult"><div class="wahl tischwahl" role="radiogroup" aria-label="Rakete"><button role="radio" data-m="">Allein</button><button role="radio" data-m="alle">Mit allen <i></i></button></div><div class="auto"><label for="auto">Automatisch aussteigen bei</label><div class="feld"><input id="auto" inputmode="decimal" placeholder="aus" autocomplete="off"><span>×</span></div></div><p class="info">Die Rakete startet bei 0,5×. Unter 1× auszusteigen heißt Verlust, und jede fünfte kommt nicht bis ${komma(CRASH_FAIR)}×.</p><section class="runde" hidden><ol class="leute"></ol></section></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Starten</button>`), wegda = bau(html`<button class="leise" hidden>Doch lieber aussteigen</button>`);
  $('.tischwahl', el).after(e.el); $('.runde', el).before(knopf, wegda);
  const anz = $('.mult', el), lage = $('.lage', el), F = flaeche($('canvas', el));
  const historie = () => { $('.verlauf', el).innerHTML = (alle ? ctx.ich.flug.letzte : ctx.ich.crashs).slice(0, innerWidth < 760 ? 5 : 9).map((c) => html`<li class="${c >= 2 ? 'hoch' : c < 1 ? 'tief' : ''}">${komma(c)}×</li>`).join(''); };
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
    // Wer abspringt, hängt am Fallschirm und sinkt neben der Kurve herab.
    for (const s of springer) {
      const q = crashMs(s.mult); if (q > ms + 60) continue;
      s.alt = (s.alt || 0) + dt; const g = Math.min(1, s.alt * 3.5), x = px(q) + Math.sin(s.alt * 1.7 + s.n) * 9 + (s.n % 3 - 1) * 10, y = Math.min(un - 12, py(s.mult) + 16 + s.alt * 13 + (s.n % 4) * 15), f = `hsl(${s.h} 85% 60%)`;
      c.save(); c.translate(x, y); c.rotate(Math.sin(s.alt * 1.7 + s.n) * 0.13); c.scale(g, g); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); for (const o of [-19, -7, 7, 19]) { c.moveTo(o, -22); c.lineTo(0, 2); } c.stroke();
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : f; c.beginPath(); c.moveTo(-20 + i * 10, -22); c.quadraticCurveTo(-20 + i * 10 + (i - 1.5) * -1.5, -36, 0, -42); c.quadraticCurveTo(-10 + i * 10 + (i - 1.5) * -1.5, -36, -10 + i * 10, -22); c.quadraticCurveTo(-15 + i * 10, -26, -20 + i * 10, -22); c.fill(); }
      c.fillStyle = f; c.beginPath(); c.arc(0, 1, 3.6, 0, 6.3); c.fill(); c.beginPath(); c.roundRect(-3.4, 4, 6.8, 9, 3); c.fill(); c.restore();
      if (B > 520 || s.alt < 3) { c.textAlign = 'center'; c.font = '600 13px Geist'; c.fillStyle = '#000a'; const t_ = `${s.name} ${komma(s.mult)}×`, l = c.measureText(t_).width + 12; c.beginPath(); c.roundRect(x - l / 2, y + 17, l, 20, 7); c.fill(); c.fillStyle = '#fff'; c.fillText(t_, x, y + 27.5); }
    }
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
      if (alle) { const x = drin(); if (x && !springt) knopf.textContent = `Raus mit ${geld(Math.floor(x.cent * m))}`; } else if (ctx.ich.crash) knopf.textContent = `Raus mit ${geld(Math.floor(ctx.ich.crash.bet * m))}`;
      if (ms - piep > 420) { piep = ms; ton.spiel([[170 + Math.min(900, m * 60), 0, 0.12]], 'sine', 0.025); }
    }
    else if (alle && !nachhall) uhrzeit();
    if (fliegt || springer.length || truemmer.length || rauch.length || wackel > 0.01 || t - zuletzt > 0.033) { male(t, Math.max(dt, Math.min(0.05, t - zuletzt))); zuletzt = t; }
    return true;
  });
  function schluss(r) {
    if (!fliegt) return;
    fliegt = false; abbruch?.abort();
    knopf.disabled = false; knopf.textContent = 'Starten'; e.sperre(false); $('#auto', el).disabled = false;
    historie();
    zeigeFlug(); if (!r) { ctx.zeigeGeld(); return; }
    const x = Math.floor((r.mult || r.punkt) * 100) / 100;
    anz.textContent = komma(x) + '×'; ms = crashMs(r.mult || r.punkt);
    if (r.mult) { ausstieg = r.mult; anz.style.setProperty('--g', farbe(r.mult)); lage.textContent = `Ausgestiegen. Abgestürzt wäre sie bei ${komma(r.punkt)}×.`; } else { tot = {}; anz.style.setProperty('--g', '#ff5566'); lage.textContent = r.punkt < 1 ? 'Nicht mal bis zum Einsatz gekommen' : 'Abgestürzt'; }
    ctx.fertig(r, r.mult ? `Ausgestiegen bei ${komma(r.mult)}×` : `Abgestürzt bei ${komma(r.punkt)}×`);
  }
  /* ---------- Mit allen ---------- */
  function uhrzeit() {
    const s = abflug ? Math.max(0, Math.ceil((abflug - performance.now()) / 1000)) : null, t = s == null ? 'Bereit' : `${s} s`;
    if (anz.textContent === t) return; anz.textContent = t; anz.style.setProperty('--g', s != null && s <= 3 ? '#ffb02e' : '#fff');
    lage.textContent = s == null ? 'Der Erste, der einsteigt, startet die Uhr.' : 'Einsteigen, die Luke geht gleich zu'; if (s && s <= 3) ton.tick();
  }
  const alsSpringer = (x) => ({ ...x, n: springer.length, h: [...x.name].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 360, 7) });
  const zeile = (x, text, betrag, art = '') => html`<li class="${x.id === ctx.ich.id ? 'ich' : ''} ${art}">${avatar(x)}<span><b>${x.name}</b><small>${text}</small></span><em class="${art === 'sieger' ? 'plus' : art === 'raus' ? 'minus' : ''}">${betrag}</em></li>`;
  const gesprungen = (l) => [...l].sort((a, b) => b.mult - a.mult).map((x) => zeile(x, `raus bei ${komma(x.mult)}×`, plus(x.zurueck - x.cent), x.zurueck > x.cent ? 'sieger' : 'raus'));
  function zeigeFlug() {
    $$('.tischwahl button', el).forEach((b) => { b.setAttribute('aria-checked', (b.dataset.m === 'alle') === alle); b.disabled = fliegt && !alle; });
    const f = ctx.ich.flug; $('.tischwahl i', el).textContent = f.e.length || ''; $('.runde', el).hidden = !alle; if (!alle || nachhall) { wegda.hidden = true; return; }
    const ich = drin(); historie();
    if (f.seit != null && !fliegt) { fliegt = true; tot = ausstieg = null; piep = 0; springer = []; for (const x of f.raus) springer.push(alsSpringer(x)); start = performance.now() - f.seit; }
    else if (f.seit == null && fliegt) fliegt = false; // Absturz verpasst, zum Beispiel nach einem Funkloch
    if (!fliegt) { ms = 0; tot = ausstieg = null; springer = []; abflug = f.rest == null ? 0 : performance.now() + f.rest; }
    $('.leute', el).innerHTML = f.e.length || f.raus.length ? [...f.e.map((x) => zeile(x, fliegt ? 'sitzt noch drin' : x.bereit ? 'angeschnallt' : 'steigt ein', geld(x.cent))), ...gesprungen(f.raus)].join('') : '<li class="leer">Noch keiner an Bord.</li>';
    e.sperre(!!ich || fliegt); $('#auto', el).disabled = !!ich || fliegt; wegda.hidden = !ich || fliegt;
    if (springt) return;
    knopf.disabled = fliegt ? !ich : !!ich?.bereit; if (!fliegt || !ich) knopf.textContent = fliegt ? 'Die nächste kommt gleich' : !ich ? 'Einsteigen' : ich.bereit ? 'Warte auf die anderen' : f.e.length > 1 ? 'Ich bin bereit' : 'Sofort starten';
  }
  /** Jemand ist abgesprungen, vielleicht der eigene Auto-Ausstieg. */
  function sprung(x) {
    if (!alle || !fliegt) return; const ich = x.id === ctx.ich.id;
    if (!ich) { springer.push(alsSpringer(x)); if (springer.length > 14) springer.shift(); ton.zisch(); }
    if (x.mein) { ausstieg = x.mein.mult; ctx.fertig(x.mein, `Ausgestiegen bei ${komma(x.mult)}×`); }
  }
  async function absturz(r) {
    if (!alle) return;
    fliegt = false; nachhall = true; tot = {}; ms = crashMs(r.punkt); wegda.hidden = true; knopf.disabled = true; knopf.textContent = 'Die nächste kommt gleich';
    anz.textContent = komma(Math.floor(r.punkt * 100) / 100) + '×'; anz.style.setProperty('--g', '#ff5566');
    const mutig = [...r.raus].sort((a, b) => b.mult - a.mult)[0];
    lage.textContent = !mutig ? 'Abgestürzt. Keiner ist rechtzeitig raus.' : r.raus.length + r.tot.length > 1 ? `Abgestürzt. ${mutig.id === ctx.ich.id ? 'Du hast' : mutig.name + ' hat'} am längsten durchgehalten.` : 'Abgestürzt';
    $('.leute', el).innerHTML = [...gesprungen(r.raus), ...r.tot.map((x) => zeile(x, r.punkt < 1 ? 'kam nicht mal vom Fleck' : 'saß noch drin', plus(x.zurueck - x.cent), 'raus'))].join('');
    if (r.mein) ctx.fertig(r.mein, `Abgestürzt bei ${komma(r.punkt)}×`);
    await warte(3600); if (weg) return; nachhall = false; zeigeFlug();
  }
  async function zugAlle() {
    const ich = drin();
    if (fliegt) {
      if (!ich) return; springt = true; knopf.disabled = true; const r = await ctx.zug('flug.raus', { nr: ctx.ich.flug.nr }); springt = false; if (weg) return;
      if (r) { ausstieg = r.mult; springer.push({ ...alsSpringer({ name: ctx.ich.name, mult: Math.floor(r.mult * 100) / 100 }) }); ctx.fertig(r, `Ausgestiegen bei ${komma(r.mult)}×`); } else ctx.zeigeGeld(); return zeigeFlug();
    }
    knopf.disabled = true;
    if (ich) await ctx.zug('flug.bereit', {}); else { const s = $('#auto', el).value.trim().replace(',', '.'), c = e.cent; if (await ctx.zug('flug.rein', { nr: ctx.ich.flug.nr, einsatz: c, auto: s ? Number(s) : null }, c)) ton.chip(); }
    if (weg) return; ctx.zeigeGeld(); zeigeFlug();
  }
  wegda.onclick = async () => { wegda.disabled = true; await ctx.zug('flug.weg', {}); wegda.disabled = false; if (!weg) { ctx.zeigeGeld(); zeigeFlug(); } };
  $('.tischwahl', el).onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b || b.disabled || (b.dataset.m === 'alle') === alle) return;
    if (alle && drin()) return ctx.meldung(fliegt ? 'Du sitzt in der Rakete. Spring erst ab.' : 'Steig erst aus.');
    alle = !alle; merke('flugtisch', alle ? 'alle' : 'allein'); fliegt = nachhall = false; tot = ausstieg = null; springer = []; ms = 0; ton.chip(); e.sperre(false); $('#auto', el).disabled = false; knopf.disabled = false; knopf.textContent = 'Starten'; wegda.hidden = true;
    anz.textContent = '0,50×'; anz.style.setProperty('--g', '#fff'); lage.textContent = ''; historie(); zeigeFlug();
  };

  async function flieg() {
    fliegt = true; tot = ausstieg = null; piep = 0; start = performance.now() - ctx.ich.crash.seit; zeigeFlug();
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
    if (alle) return zugAlle();
    knopf.disabled = true;
    if (fliegt) { const r = await ctx.zug('crash.cash'); if (r) schluss(r); else if (fliegt) knopf.disabled = false; return; }
    const s = $('#auto', el).value.trim().replace(',', '.'), c = e.cent, r = await ctx.zug('crash.start', { einsatz: c, auto: s ? Number(s) : null }, c);
    if (!r) { knopf.disabled = false; return; }
    ton.chip(); ctx.zeigeGeld();
    if (ctx.ich.crash) flieg(); else { fliegt = true; tot = ausstieg = null; const a = await ctx.crashEnde(); schluss(a?.result); }
  };
  historie(); zeigeFlug();
  if (ctx.ich.crash) flieg();
  return { neu: zeigeFlug, sprung, absturz, get alle() { return alle; }, ende() { weg = true; abbruch?.abort(); stopp(); F.ende(); } };
}
