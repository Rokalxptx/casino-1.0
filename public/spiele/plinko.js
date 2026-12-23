import { $, $$, bau, html, einsatzFeld, flaeche, geld, lauf, merke, plus, ruhig, ton, zahl } from '../ui.js';
import { PLINKO, PLINKO_MAX } from '../odds.js';
import { kugelFarbe } from '../design.js';

let farbNr = 0;
const R = 12, MENGE = [1, 5, 10, 25, PLINKO_MAX];
const FARBE = (m) => (m >= 1000 ? '#ff2d6f' : m >= 100 ? '#ff4b3e' : m >= 25 ? '#ff7a2a' : m >= 11 ? '#ffb02e' : m >= 10 ? '#e2c44a' : '#5a5a6b');
const BALL = { niedrig: '#25d0ff', mittel: '#ff3d9a', hoch: '#ffcf3f' };

export default function (el, ctx) {
  let risiko = merke('plinko') || 'mittel', menge = +merke('plinko.n') || 1, weg = false, anfragen = 0, haelt = null, stopp = null;
  if (!PLINKO[risiko]) risiko = 'mittel'; if (!MENGE.includes(menge)) menge = 1;
  const baelle = [], funken = [], stifte = [], faecher = Array(13).fill(0);
  let sitzung = { n: 0, netto: 0, gesetzt: 0 }, bilanzZeit = 0;
  el.append(bau(html`<div class="tisch"><div class="buehne"><canvas class="voll" role="img" aria-label="Plinko-Brett"></canvas><div class="zaehler"><b class="netto">±0 €</b><span>0 Bälle</span></div><ol class="trefferliste" aria-hidden="true"></ol></div>
    <div class="pult"><div class="anzahl"><span>Bälle pro Klick</span><div class="wahl n" role="radiogroup" aria-label="Bälle pro Klick">${MENGE.map((n) => html`<button role="radio" data-n="${n}">${n}</button>`)}</div></div>
      <div class="anzahl"><span>Risiko</span><div class="wahl r" role="radiogroup" aria-label="Risiko">${[['niedrig', 'Feige'], ['mittel', 'Normal'], ['hoch', 'Wahnsinn']].map(([k, t]) => html`<button role="radio" data-r="${k}">${t}</button>`)}</div></div><p class="info">Gedrückt halten lässt es regnen. Du kannst weiterwerfen, während Bälle fallen.</p></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt"></button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf); $('label', e.el).textContent = 'Einsatz pro Ball';
  const F = flaeche($('canvas', el), () => { mass(); if (!stopp) male(0); });
  let dx = 0, dy = 0, x0 = 0, y0 = 0;
  function mass() { const h = F.h - 92, b = F.b * 0.95; dy = (h - 70) / R; dx = Math.min(b / (R + 1.4), dy * 1.28); x0 = F.b / 2; y0 = 62; stifte.length = 0; for (let r = 0; r < R; r++) for (let i = -1; i <= r + 1; i++) stifte.push({ r, i, x: X(r, i), y: Y(r), g: 0 }); }
  const X = (r, i) => x0 + (i - r / 2) * dx, Y = (r) => y0 + r * dy;
  const stift = (r, i) => stifte.find((s) => s.r === r && s.i === i);

  /** Ein Ball: jede Reihe ein Wurfbogen von Stift zu Stift, mit eigener kleiner Abweichung und Zeit. */
  function wirf(b) {
    const teile = []; let i = 0, t = 0, x = x0 + (Math.random() - 0.5) * dx * 0.5, y = -14;
    const seg = (nx, ny, d, h) => { teile.push({ t, d, x, y, nx, ny, h, s: null }); t += d; x = nx; y = ny; return teile.at(-1); };
    const ab = (n, w) => (w ? 1 : -1) * dx * (0.1 + Math.random() * 0.12);
    seg(X(0, 0) + ab(0, b.weg[0]), Y(0) - dy * 0.3, 0.36 + Math.random() * 0.05, 0).s = stift(0, 0);
    b.weg.forEach((w, n) => {
      i += w; const d = 0.185 * (1 + (Math.random() - 0.5) * 0.16);
      if (n < R - 1) seg(X(n + 1, i) + ab(n, b.weg[n + 1]), Y(n + 1) - dy * 0.3, d, dy * (0.3 + Math.random() * 0.22)).s = stift(n + 1, i);
      else seg(X(R, i) + (Math.random() - 0.5) * dx * 0.3, Y(R) + 16, d * 1.15, dy * 0.3);
    });
    baelle.push({ ...b, teile, t: -b.ab, k: 0, f: kugelFarbe(farbNr++) || BALL[b.risiko], spur: [], r: Math.max(4.5, Math.min(9, dx * 0.2)) });
    if (!stopp) stopp = lauf(schritt);
  }
  function lande(b) {
    faecher[b.fach] = 1; ctx.verdecke(-b.zurueck); ctx.zeigeGeld();
    sitzung.n++; sitzung.netto += b.zurueck - b.einsatz; sitzung.gesetzt += b.einsatz;
    ton.spiel([[b.mult >= 1 ? 480 + Math.min(900, b.mult * 40) : 210, 0, 0.09]], 'triangle', baelle.length > 25 ? 0.02 : 0.045);
    const l = $('.trefferliste', el); l.prepend(bau(html`<li style="--f:${FARBE(Math.round(b.mult * 10))}">${String(b.mult).replace('.', ',')}×</li>`)); while (l.children.length > 7) l.lastChild.remove();
    if (b.mult >= 10) for (let i = 0; i < 26; i++) { const w = Math.random() * 6.28, v = 60 + Math.random() * 230; funken.push({ x: X(R, b.fach), y: Y(R) + 14, vx: Math.cos(w) * v, vy: Math.sin(w) * v - 130, l: 1, f: FARBE(Math.round(b.mult * 10)) }); }
    if (b.mult >= 25) { ton.gross(); ctx.regen(); ctx.sage('jackpot', html`${String(b.mult).replace('.', ',')}× <em>${plus(b.zurueck - b.einsatz)}</em>`, { netto: b.zurueck - b.einsatz }); }
    $('.netto', el).textContent = plus(sitzung.netto); $('.netto', el).className = 'netto ' + (sitzung.netto < 0 ? 'minus' : sitzung.netto ? 'plus' : ''); $('.zaehler span', el).textContent = `${zahl(sitzung.n)} ${sitzung.n === 1 ? 'Ball' : 'Bälle'}`;
  }
  let alles = null;
  function ruhe() {
    // Alle Bälle liegen: jetzt erst Kommentar, Erfolge und Bilanz.
    ctx.bilanz(); ctx.ehre();
    const s = sitzung, a = alles || { n: 0, netto: 0 }; alles = { ...s };
    const neu = s.netto - a.netto; if (s.n - a.n >= 1 && performance.now() - bilanzZeit > 1500) { bilanzZeit = performance.now(); if (ctx.ich.bal + ctx.ich.imSpiel < 100) ctx.sage('pleite', html`Kein Geld mehr <em>${plus(neu)}</em>`, { netto: neu }); else if (Math.abs(neu) >= Math.max(20_000, ctx.ich.bal * 0.03)) ctx.sage(neu < 0 ? 'verlust' : 'gewinn', html`${s.n - a.n} ${s.n - a.n === 1 ? 'Ball' : 'Bälle'} <em>${plus(neu)}</em>`, { netto: neu }); }
  }
  function schritt(t, dt) {
    if (weg) return false;
    for (const b of [...baelle]) {
      b.t += ruhig() ? dt * 6 : dt;
      while (b.k < b.teile.length && b.t >= b.teile[b.k].t + b.teile[b.k].d) { const s = b.teile[b.k++].s; if (s) { s.g = 1; if (baelle.length < 9) ton.spiel([[1300 + s.r * 70 + Math.random() * 90, 0, 0.022]], 'sine', 0.018); } }
      if (b.k >= b.teile.length) { baelle.splice(baelle.indexOf(b), 1); lande(b); }
    }
    for (const s of stifte) s.g = Math.max(0, s.g - dt * 3.4);
    for (let i = 0; i < 13; i++) faecher[i] = Math.max(0, faecher[i] - dt * 3.2);
    for (const f of funken) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 620 * dt; f.l -= dt * 1.5; }
    for (let i = funken.length; i--;) if (funken[i].l <= 0) funken.splice(i, 1);
    male(dt);
    if (!baelle.length && !anfragen && !haelt) ruheEinmal();
    if (!baelle.length && !funken.length && !faecher.some((x) => x > 0) && !stifte.some((s) => s.g > 0)) { stopp = null; return false; }
    return true;
  }
  let still = true;
  const ruheEinmal = () => { if (!still) { still = true; ruhe(); plan(); } };
  function male() {
    const { c, b: B, h: H } = F; if (!B) return;
    c.clearRect(0, 0, B, H);
    for (const s of stifte) {
      const r = Math.max(2.4, dx * 0.075) * (1 + s.g * 0.5);
      if (s.g) { const g = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, dx * 0.62); g.addColorStop(0, `rgba(255,120,190,${s.g * 0.75})`); g.addColorStop(1, 'rgba(255,60,150,0)'); c.fillStyle = g; c.fillRect(s.x - dx, s.y - dx, dx * 2, dx * 2); }
      const g = c.createRadialGradient(s.x - r * 0.4, s.y - r * 0.4, 0, s.x, s.y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, s.g ? '#ff9ecf' : '#777786'); c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, r, 0, 6.3); c.fill();
    }
    PLINKO[risiko].forEach((m, i) => {
      const w = dx - Math.max(3, dx * 0.09), h = 40, x = X(R, i) - w / 2, y = Y(R) + 12 + Math.sin(faecher[i] * Math.PI) * 11, f = FARBE(m);
      c.save(); c.shadowColor = f; c.shadowBlur = m >= 11 ? 12 + faecher[i] * 34 : faecher[i] * 24; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, f); g.addColorStop(1, `color-mix(in srgb, ${f} 52%, #000)`); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, Math.min(10, w * 0.24)); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.roundRect(x + 2, y + 1.5, w - 4, 2, 1); c.fill();
      c.fillStyle = m >= 10 && m < 100 && m !== 27 && m !== 40 ? '#1a0d00' : '#fff'; c.font = `700 ${Math.min(17, dx * (m >= 1000 ? 0.29 : 0.36))}px Geist`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(m / 10).replace('.', ','), X(R, i), y + h / 2 + 1);
    });
    for (const b of baelle) {
      if (b.t < 0) continue;
      const s = b.teile[Math.min(b.k, b.teile.length - 1)], u = Math.min(1, Math.max(0, (b.t - s.t) / s.d)), y = s.h ? s.y + (s.ny - s.y) * u * u + -s.h * 4 * u * (1 - u) * 0.72 : s.y + (s.ny - s.y) * u * u, x = s.x + (s.nx - s.x) * u;
      if (baelle.length < 80) { b.spur.push(x, y); if (b.spur.length > 18) b.spur.splice(0, 2); for (let i = 0; i < b.spur.length - 2; i += 2) { c.globalAlpha = (i / b.spur.length) * 0.28; c.fillStyle = b.f; c.beginPath(); c.arc(b.spur[i], b.spur[i + 1], b.r * (0.35 + (i / b.spur.length) * 0.6), 0, 6.3); c.fill(); } c.globalAlpha = 1; }
      const g = c.createRadialGradient(x - b.r * 0.35, y - b.r * 0.42, b.r * 0.08, x, y, b.r); g.addColorStop(0, '#fff'); g.addColorStop(0.28, b.f); g.addColorStop(1, `color-mix(in srgb, ${b.f} 45%, #000)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, b.r, 0, 6.3); c.fill();
    }
    for (const f of funken) { c.globalAlpha = Math.max(0, f.l); c.fillStyle = f.f; c.beginPath(); c.arc(f.x, f.y, 2.6, 0, 6.3); c.fill(); } c.globalAlpha = 1;
  }
  function plan() {
    $$('.wahl.r button', el).forEach((b) => { b.setAttribute('aria-checked', b.dataset.r === risiko); b.disabled = !still && b.dataset.r !== risiko; });
    $$('.wahl.n button', el).forEach((b) => b.setAttribute('aria-checked', +b.dataset.n === menge));
    knopf.textContent = menge === 1 ? 'Ball fallen lassen' : `${menge} Bälle fallen lassen`;
    if (!stopp) male();
  }
  $('.pult', el).addEventListener('click', (ev) => { const b = ev.target.closest('.wahl button'); if (!b) return; if (b.dataset.n) { menge = +b.dataset.n; merke('plinko.n', menge); } else if (still) { risiko = b.dataset.r; merke('plinko', risiko); } ton.chip(); plan(); });

  async function schuss() {
    if (weg || anfragen >= 6 || baelle.length > 420) return true;
    const c = e.cent, n = menge;
    if (!(c * n <= ctx.frei())) { if (Number.isNaN(c)) ctx.meldung('Gib einen Einsatz in Euro ein, zum Beispiel 50.'); else ctx.meldung(ctx.frei() < 100 ? 'Dein Geld ist alle. Oder noch in der Luft.' : `Für ${n === 1 ? 'einen Ball' : `${n} Bälle`} zu ${geld(c)} reicht dein Geld nicht.`); return false; }
    anfragen++; if (still) { still = false; plan(); }
    const ri = risiko, r = await ctx.zug('plinko', { einsatz: c, risiko: ri, anzahl: n }, c * n);
    anfragen--;
    if (!r) { if (!baelle.length) ruheEinmal(); return false; }
    if (weg) return false;
    ctx.verdecke(r.zurueck); ctx.zeigeGeld();
    r.baelle.forEach((b, i) => wirf({ ...b, einsatz: c, risiko: ri, ab: n === 1 ? 0 : (i / n) * Math.min(2.4, n * 0.09) + Math.random() * 0.05 }));
    return true;
  }
  const los = () => { clearInterval(haelt); haelt = null; };
  knopf.onpointerdown = (ev) => { if (ev.button) return; ev.preventDefault(); knopf.focus({ preventScroll: true }); schuss(); clearInterval(haelt); const t0 = performance.now(); haelt = setInterval(async () => { if (performance.now() - t0 < 300) return; if (!(await schuss())) los(); }, 95); };
  knopf.onpointerup = knopf.onpointercancel = knopf.onpointerleave = los;
  knopf.oncontextmenu = (ev) => ev.preventDefault(); knopf.style.touchAction = 'none';
  // Tastatur und Leertaste (dort hat der Klick keine Zeigerposition)
  knopf.onclick = (ev) => { if (ev.detail === 0) schuss(); };
  plan();
  return { ende() { weg = true; los(); stopp?.(); F.ende(); } };
}
