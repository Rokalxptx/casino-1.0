import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ruhig, ton, warte, zahl } from '../ui.js';
import { ELFER, ELFER_TORE, elferPays } from '../odds.js';
import { aus, buehne3d, klemme } from '../drei/buehne.js';
import { funken } from '../funken.js';

const NAME = { kreisliga: 'Kreisliga', bundesliga: 'Bundesliga', wm: 'WM' }, ECKE = ['Links oben', 'Links unten', 'Mitte', 'Rechts unten', 'Rechts oben'];
const ZIEL = [[-2.75, 1.95], [-2.75, 0.42], [0, 1.15], [2.75, 0.42], [2.75, 1.95]], TOR = -9, R = 0.2;
const mult = (l, n) => { const [a, b] = elferPays(l, n); return Number(a) / Number(b); };
const kurz = (m) => (m >= 100 ? zahl(Math.floor(m)) : komma(Math.floor(m * 100) / 100)) + '×';

export default function (el, ctx) {
  let liga = merke('elfer') in ELFER ? merke('elfer') : 'kreisliga', warten = false, weg = false, b = null, letzte = null;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="strasse stadion">${bild('spiel/elfer', 'Tor mit Torwart')}<div class="ecken">${ECKE.map((n, i) => html`<button data-e="${i}" aria-label="${n}"><i></i></button>`)}</div><output class="torjubel" hidden></output></div><ol class="spuren" aria-label="Quoten je Tor"></ol></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Liga">${Object.keys(ELFER).map((k) => html`<button role="radio" data-l="${k}">${NAME[k]}</button>`)}</div><p class="info"></p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.stadion', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  function zeige() {
    const r = ctx.ich.elfer, l = r?.liga || liga, d = ELFER[l];
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.l === l); x.disabled = !!r || warten; }); e.sperre(!!r || warten);
    platz.classList.toggle('zielen', !!r && !warten); $$('.ecken button', el).forEach((x) => { x.disabled = !r || warten; });
    knopf.disabled = warten || (!!r && !r.n); knopf.textContent = !r ? 'Ball hinlegen' : r.n ? `${geld(Math.floor(r.bet * mult(l, r.n)))} mitnehmen` : 'Wähle eine Ecke';
    $('.pult .info', el).textContent = r ? `Tippe auf eine Ecke im Tor. Das nächste Tor zahlt ${kurz(mult(l, r.n + 1))}.` : `Der Torwart hält ${d} von 5 Ecken. Jedes Tor zahlt ${kurz(mult(l, 1))}, zehn hintereinander ${kurz(mult(l, ELFER_TORE))}.`;
    const n = r?.n ?? 0, ol = $('.spuren', el); ol.innerHTML = Array.from({ length: ELFER_TORE }, (_, i) => html`<li class="${r && i < n ? 'war' : ''} ${r && i === n ? 'dran' : ''} ${!r && letzte === i ? 'tot' : ''}">${kurz(mult(l, i + 1))}</li>`).join('');
    const li = ol.children[Math.min(ELFER_TORE - 1, r ? n : letzte ?? 0)]; ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.clientWidth / 2, behavior: 'smooth' });
  }
  /* ---------- Stadion ---------- */
  let ball, keeper, tor, fans = [], jubel = 0, sicht = true, aufgabe = null, lauf_ = 0;
  function welt() {
    const { T, M, szene } = b;
    const rasen = M.leinwand(1024, 1024, (c) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#14702f' : '#1a8239'; c.fillRect(0, i * 86, 1024, 86); } for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,30,8' : '120,220,120'},.09)`; c.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 5); } });
    const boden = new T.Mesh(new T.PlaneGeometry(44, 30), M.mat('#ffffff', 0.95, 0, { map: rasen, envMapIntensity: 0.5 })); boden.rotation.x = -Math.PI / 2; boden.position.z = -3; boden.receiveShadow = true; szene.add(boden);
    const kreide = new T.MeshBasicMaterial({ color: '#e8efe9' }), linie = (w, d, x, z) => { const q = new T.Mesh(new T.PlaneGeometry(w, d), kreide); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.012, z); szene.add(q); };
    linie(44, 0.12, 0, TOR); linie(18.3, 0.12, 0, TOR + 5.5); for (const s of [-1, 1]) linie(0.12, 5.5, s * 9.15, TOR + 2.75); const punkt = new T.Mesh(new T.CircleGeometry(0.16, 24), kreide); punkt.rotation.x = -Math.PI / 2; punkt.position.y = 0.013; szene.add(punkt);
    tor = M.tor(); tor.position.z = TOR; szene.add(tor);
    // Bande und Ränge
    const werbung = M.leinwand(2048, 96, (c) => { const t = ['CASINO ZERO', 'GRILLHUHN', 'PFANDHAUS PLEITE', 'RÜDIGERS REITSTALL', 'KEIN HAUSVORTEIL'], w = 2048 / t.length; t.forEach((s, i) => { c.fillStyle = ['#0b3d1f', '#7a0d1c', '#13235e', '#5a3a06', '#2a0d55'][i]; c.fillRect(i * w, 0, w, 96); c.fillStyle = '#fff'; c.font = '800 38px Geist, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, (i + 0.5) * w, 50); }); });
    const bande = new T.Mesh(new T.BoxGeometry(32, 1, 0.15), new T.MeshStandardMaterial({ map: werbung, emissiveMap: werbung, emissive: '#fff', emissiveIntensity: 0.7 })); bande.position.set(0, 0.5, TOR - 4); szene.add(bande);
    const farben = ['#ff3b52', '#2a6bff', '#ffc21a', '#f2f4f8', '#22c47a', '#b04aff', '#20242e', '#ff8a1e'], geo = new T.CapsuleGeometry(0.2, 0.34, 4, 8), kopf = new T.SphereGeometry(0.15, 10, 8), m4 = new T.Matrix4(), F = new T.Color();
    fans = [0, 1, 2].map((g) => { const n = 170, k = new T.InstancedMesh(geo, M.mat('#fff', 0.8), n), h = new T.InstancedMesh(kopf, M.mat('#e2a67c', 0.7), n); for (let i = 0; i < n; i++) { const reihe = i % 10, x = (Math.random() - 0.5) * 36, y = 1.5 + reihe * 0.62, z = TOR - 5.4 - reihe * 0.85; k.setMatrixAt(i, m4.makeTranslation(x, y, z)); h.setMatrixAt(i, m4.makeTranslation(x, y + 0.5, z)); k.setColorAt(i, F.set(farben[Math.floor(Math.random() * farben.length)])); } const q = new T.Group(); q.add(k, h); q.phase = g * 2.1; szene.add(q); return q; });
    for (let i = 0; i < 10; i++) { const s = new T.Mesh(new T.BoxGeometry(40, 0.62, 0.9), M.mat(i % 2 ? '#14161d' : '#1b1e27', 0.9)); s.position.set(0, 0.75 + i * 0.62, TOR - 5.5 - i * 0.85); s.receiveShadow = true; szene.add(s); }
    const birne = new T.MeshStandardMaterial({ color: '#fff', emissive: '#eaf2ff', emissiveIntensity: 3 }); for (const x of [-11.5, 11.5]) for (let i = 0; i < 8; i++) { const l = new T.Mesh(new T.SphereGeometry(0.28, 12, 8), birne); l.position.set(x + (i % 4 - 1.5) * 0.7, 8.4 + Math.floor(i / 4) * 0.7, TOR - 12); szene.add(l); }
    ball = M.fussball(R); szene.add(ball); keeper = M.torwart(); keeper.scale.setScalar(1.08); szene.add(keeper); lege(); steh(0);
    b.licht.position.set(7, 14, 6); b.licht.target.position.set(0, 0, -5); szene.add(b.licht.target); Object.assign(b.licht.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 }); b.licht.shadow.camera.updateProjectionMatrix();
  }
  const lege = () => { ball.position.set(0, R, 0); ball.rotation.set(0.4, 0.6, 0); };
  function steh(t) { const s = Math.sin(t * 1.7) * 0.55; keeper.position.set(s, Math.abs(Math.sin(t * 5.2)) * 0.05, TOR + 0.35); keeper.rotation.set(0.12, 0, Math.cos(t * 1.7) * 0.05); keeper.arme.forEach((a, i) => { a.rotation.set(-0.35, 0, (i ? 1 : -1) * (0.95 + Math.sin(t * 5.2 + i) * 0.12)); }); keeper.beine.forEach((x, i) => { x.rotation.set(-0.1, 0, (i ? 1 : -1) * 0.24); }); }
  /** Hechtsprung zur Ecke, u von 0 bis 1. */
  function hechte(ecke, u, x0) {
    const s = aus(klemme(u)), [zx, zy] = ZIEL[ecke], seite = Math.sign(zx), oben = zy > 1.5, land = klemme((u - 1) / 0.5);
    if (!seite) { keeper.position.set(x0 * (1 - s), Math.sin(Math.min(1, u) * Math.PI) * 0.12, TOR + 0.35 + s * 0.2); keeper.rotation.set(0.15 * s, 0, 0); keeper.arme.forEach((a, i) => { a.rotation.set(-0.35 - 1.05 * s, 0, (i ? 1 : -1) * (0.95 - 0.85 * s)); }); return; }
    const w = (oben ? 0.92 : 1.42) * s + (oben ? 0.5 * land : 0); keeper.position.set(x0 + (seite * (oben ? 1.0 : 0.55) - x0) * s, (oben ? 0.62 * Math.sin(Math.min(1, u) * 1.75) : 0.16 * s) * (1 - land) + 0.16 * land, TOR + 0.35 + 0.25 * s);
    keeper.rotation.set(0, 0, -seite * w); keeper.arme.forEach((a, i) => { a.rotation.set(-0.35 * (1 - s), 0, (i ? 1 : -1) * (0.95 + 1.95 * s)); }); keeper.beine.forEach((x, i) => { x.rotation.set(0, 0, (i ? 1 : -1) * (0.24 + ((i ? 1 : -1) === seite ? -0.1 : 0.4) * s)); });
  }
  function ecken() { if (!b) return; const v = new b.T.Vector3(); $$('.ecken button', el).forEach((x, i) => { v.set(ZIEL[i][0], ZIEL[i][1], TOR).project(b.kamera); x.style.left = `${(v.x * 50 + 50).toFixed(2)}%`; x.style.top = `${(50 - v.y * 50).toFixed(2)}%`; }); }
  function starte() {
    if (!b || weg) return; const nr = ++lauf_;
    b.spiele((t, dt) => {
      if (nr !== lauf_ || weg) return false;
      jubel = Math.max(0, jubel - dt); fans.forEach((g) => { g.position.y = Math.abs(Math.sin(t * (jubel ? 7 : 1.6) + g.phase)) * (jubel ? 0.42 : 0.05); });
      if (aufgabe) { if (aufgabe(dt) === false) aufgabe = null; } else steh(t);
      if (ruhig() && !aufgabe && t > 0.3) return false; return sicht && !document.hidden;
    });
  }
  const io = new IntersectionObserver(([x]) => { sicht = x.isIntersecting; if (sicht) starte(); }), wach = () => { if (!document.hidden) starte(); }, ro = new ResizeObserver(() => requestAnimationFrame(ecken)); document.addEventListener('visibilitychange', wach);
  buehne3d(platz, { fov: 30, von: [0, 2.5, 13.4], ziel: [0, 0.95, -5.2], weite: 8.4 }).then((x) => { if (!x) return; if (weg) return x.ende(); b = x; welt(); $('img', platz).hidden = true; b.zeichne(); ecken(); ro.observe(platz); io.observe(platz); starte(); });
  function flug(ecke, r) {
    const [zx, zy] = ZIEL[ecke], springt = r.gehalten ? ecke : r.deckt[Math.floor(Math.random() * r.deckt.length)], x0 = keeper.position.x, T = 0.5, bogen = 0.35 + Math.random() * 0.35, kurve = -Math.sign(zx || Math.random() - 0.5) * 0.7; let t = 0, knall = false;
    ton.spiel([[120, 0, 0.12], [75, 0.01, 0.16]], 'triangle', 0.2);
    return new Promise((ok) => {
      aufgabe = (dt) => {
        t += dt; const u = t / T; hechte(springt, klemme((t - 0.1) / 0.42) + Math.max(0, t - 0.52) * 2, x0);
        if (u < 1) { ball.position.set(zx * u + kurve * Math.sin(u * Math.PI), R + (zy - R) * u + Math.sin(u * Math.PI) * bogen, TOR * u); ball.rotation.x -= dt * 26; ball.rotation.y += dt * 5; return true; }
        const v = t - T;
        if (!knall) { knall = true; if (r.gehalten) ton.spiel([[180, 0, 0.12], [140, 0.05, 0.2]], 'square', 0.06); else { jubel = 2.6; ton.spiel([[220, 0, 1.1], [277, 0.05, 1], [330, 0.1, 1.1]], 'sawtooth', 0.03); } ok(); }
        if (r.gehalten) { const s = Math.sign(zx) || 1; ball.position.set(zx + s * v * 3.4, Math.max(R, zy + 2.6 * v - 6.5 * v * v), TOR + 0.4 + v * 4.2); ball.rotation.x += dt * 9; }
        else { const z = aus(klemme(v / 0.16)), zur = klemme((v - 0.16) / 0.7), tief = 0.75 + (2.45 - zy) * 0.42; ball.position.set(zx * (1 + 0.04 * z), Math.max(R, zy - Math.max(0, v - 0.1) ** 2 * 9), TOR - tief * z + zur * 0.35); tor.beule(zx, zy, 0.62 * z * Math.exp(-Math.max(0, v - 0.14) * 4.5) * Math.cos(Math.max(0, v - 0.14) * 9)); ball.rotation.x -= dt * 12 * (1 - zur); }
        return v < 1.5;
      }; starte();
    });
  }
  async function schiesse(ecke) {
    warten = true; zeige(); const r = await ctx.zug('elfer.schuss', { ecke });
    if (r) {
      if (b && !ruhig()) await flug(ecke, r); else await warte(dauer(400)); if (weg) return;
      const j = $('.torjubel', el); j.textContent = r.gehalten ? 'Gehalten!' : r.n === ELFER_TORE ? 'Weltmeister!' : 'Tooor!'; j.className = `torjubel ${r.gehalten ? 'nein' : ''}`; j.hidden = false; setTimeout(() => { j.hidden = true; }, 1300);
      if (!r.gehalten) { const o = $('.buehne', el), k = $(`.ecken [data-e="${ecke}"]`, el), a = k.getBoundingClientRect(), z = o.getBoundingClientRect(); f.knall(a.left - z.left + a.width / 2, a.top - z.top + a.height / 2, '#c6ff2e', 34, 300); }
      if (r.fertig) { letzte = r.gehalten ? r.n : null; if (!r.gehalten) ctx.regen(); ctx.fertig(r, r.gehalten ? `Gehalten, ${ECKE[ecke].toLowerCase()}` : 'Zehn von zehn!'); } else { ctx.zeigeGeld(); ton.gewinn(); }
      await warte(dauer(1250)); if (weg) return; aufgabe = null; if (b) { tor.beule(0, 0, 0); lege(); starte(); }
    }
    warten = false; zeige();
  }
  $('.ecken', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled && !warten && ctx.ich.elfer) schiesse(+x.dataset.e); };
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { liga = x.dataset.l; merke('elfer', liga); letzte = null; ton.chip(); zeige(); } };
  knopf.onclick = async () => {
    if (warten) return; warten = true; zeige();
    if (ctx.ich.elfer) { const r = await ctx.zug('elfer.cash'); if (r) ctx.fertig(r, `${r.n} ${r.n === 1 ? 'Tor' : 'Tore'}, ${kurz(mult(r.liga, r.n))}`); }
    else { const c = e.cent, r = await ctx.zug('elfer.start', { einsatz: c, liga }, c); if (r) { letzte = null; ton.spiel([[2300, 0, 0.12], [2320, 0.16, 0.3]], 'square', 0.02); ctx.zeigeGeld(); if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'start', behavior: 'smooth' }); } }
    if (weg) return; warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', wach); f.ende(); b?.ende(); } };
}
