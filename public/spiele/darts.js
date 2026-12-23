import { $, $$, bau, bild, html, dauer, einsatzFeld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { DARTS } from '../odds.js';
import { buehne3d, klemme } from '../drei/buehne.js';

const NAME = { zwanzig: '20', triple: 'Triple 20', bull: 'Bullseye' }, CHANCE = { zwanzig: 'Jeder zweite Pfeil trifft', triple: 'Jeder fünfte Pfeil trifft', bull: 'Jeder zehnte Pfeil trifft' };
const FOLGE = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], FARBE = ['#ff3b52', '#ffc21a', '#2fb4ff'], Y = 2.2;
const zw = (a, b) => a + Math.random() * (b - a);
/** Landepunkt [Winkel im Uhrzeigersinn ab oben, Radius] passend zum Ergebnis. Wer danebenwirft, landet meist knapp daneben. */
function punkt(ziel, trifft) {
  const S = Math.PI / 10;
  if (ziel === 'bull') return trifft ? [zw(0, 6.28), zw(0, 0.055)] : [zw(0, 6.28), Math.random() < 0.3 ? zw(0.1, 0.175) : zw(0.24, 0.95)];
  if (ziel === 'triple') { if (trifft) return [zw(-0.13, 0.13), zw(1.185, 1.24)]; const q = Math.random(); return q < 0.35 ? [zw(-0.13, 0.13), Math.random() < 0.5 ? zw(0.8, 1.13) : zw(1.3, 1.6)] : [(q < 0.68 ? 1 : -1) * S + zw(-0.12, 0.12), Math.random() < 0.16 ? zw(1.185, 1.24) : zw(0.8, 1.5)]; }
  return trifft ? [zw(-0.13, 0.13), Math.random() < 0.7 ? zw(1.3, 1.86) : zw(0.75, 1.13)] : [(Math.random() < 0.5 ? 1 : -1) * S * (Math.random() < 0.75 ? 1 : 2) + zw(-0.12, 0.12), zw(0.7, 1.86)];
}
function feld([w, r]) {
  if (r < 0.08) return 'Bullseye'; if (r < 0.19) return 'Halbes Bull';
  const n = FOLGE[Math.round((((w / (Math.PI * 2)) * 20) % 20 + 20)) % 20]; return (r > 1.165 && r < 1.26 ? 'Triple ' : '') + n;
}

export default function (el, ctx) {
  let ziel = merke('darts') in DARTS ? merke('darts') : 'zwanzig', warten = false, weg = false, b = null, scheibe, pfeile = [], neon, sicht = true;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see pub">${bild('spiel/darts', 'Dartscheibe')}<ol class="pfeile"></ol><output class="ansage" hidden></output></div><ol class="fangtafel" aria-label="Quoten"></ol></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Ziel">${Object.keys(DARTS).map((k) => html`<button role="radio" data-k="${k}">${NAME[k]}</button>`)}</div><p class="info"></p><button class="haupt">Drei Pfeile werfen</button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), liste = $('.pfeile', el); $('.pult', el).prepend(e.el);
  function zeige(n) {
    const { p, q } = DARTS[ziel], alle = p ** 3, w = [(p - 1) ** 3, 3 * (p - 1) ** 2, 3 * (p - 1), 1];
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === ziel); x.disabled = warten; }); e.sperre(warten); knopf.disabled = warten;
    $('.pult .info', el).textContent = `${CHANCE[ziel]}. Drei Treffer zahlen ${komma(q[3] / 10).replace(',00', '')}×.`;
    $('.fangtafel', el).innerHTML = q.map((x, i) => html`<li style="--f:${['#8a8f9c', '#5fb8ff', '#b07aff', '#ffc83a'][i]}" class="${n === i ? 'an' : ''}"><small>${['Kein Treffer', '1 Treffer', '2 Treffer', '3 Treffer'][i]}</small><b>${x % 10 ? komma(x / 10) : x / 10}×</b><small>${((w[i] / alle) * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %</small></li>`).join('');
  }
  function welt() {
    const { T, M, szene } = b; szene.environmentIntensity = 0.5;
    const ziegel = M.leinwand(1024, 1024, (c) => { c.fillStyle = '#1b0e0a'; c.fillRect(0, 0, 1024, 1024); for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { const h = Math.random(); c.fillStyle = `hsl(${8 + h * 10} ${38 + h * 14}% ${15 + Math.random() * 9}%)`; c.beginPath(); c.roundRect(x * 128 + (y % 2) * 64 + 4, y * 64 + 4, 120, 56, 7); c.fill(); for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,200,170'},.07)`; c.fillRect(x * 128 + (y % 2) * 64 + 8 + Math.random() * 100, y * 64 + 8 + Math.random() * 44, 4 + Math.random() * 12, 3); } } }); ziegel.wrapS = ziegel.wrapT = T.RepeatWrapping; ziegel.repeat.set(3, 1.5);
    const wand = new T.Mesh(new T.PlaneGeometry(26, 13), M.mat('#fff', 0.92, 0, { map: ziegel, bumpMap: ziegel, bumpScale: 4, envMapIntensity: 0.35 })); wand.position.set(0, 3, -0.6); wand.receiveShadow = true; szene.add(wand);
    // Schrank mit Tafeln links und rechts, darüber eine Leuchte
    const holz = M.lack('#4a2512', 0.45); for (const s of [-1, 1]) { const t = M.rundbox(2.5, 5.6, 0.2, 0.08, holz, 3); t.position.set(s * 4.35, Y, -0.35); t.rotation.y = -s * 0.3; szene.add(t); const k = M.leinwand(512, 1024, (c) => { c.fillStyle = '#10201a'; c.fillRect(0, 0, 512, 1024); c.fillStyle = 'rgba(235,245,238,.85)'; c.textAlign = 'center'; c.font = '700 64px Geist'; c.fillText(s < 0 ? 'HEIM' : 'GAST', 256, 100); c.font = '500 62px Geist'; (s < 0 ? [501, 441, 381, 356, 330] : [501, 475, 449, 423, 397]).forEach((n, i) => { c.fillText(n, 256, 230 + i * 105); if (i < 4) c.fillRect(170, 206 + i * 105, 172, 5); }); c.font = '500 40px Geist'; c.fillText(s < 0 ? 'Rüdiger: 3 Bier' : 'Zero: 0 Bier', 256, 900); }); const f = new T.Mesh(new T.PlaneGeometry(2.1, 5.1), M.mat('#fff', 0.9, 0, { map: k })); f.position.set(s * 4.32, Y, -0.23); f.rotation.y = -s * 0.3; szene.add(f); }
    neon = new T.Group(); const rohr = (f, pts) => { const q = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((x) => new T.Vector3(...x)), false, 'catmullrom', 0.15), 80, 0.045, 10), new T.MeshBasicMaterial({ color: f })); neon.add(q); };
    const z = (x, l) => l.map(([a, c]) => [x + a, c, 0]); rohr('#ff5a78', z(-1.35, [[0, 0.7], [0.55, 0.7], [0, 0], [0.55, 0]])); rohr('#ff5a78', z(-0.55, [[0.5, 0.7], [0, 0.7], [0, 0], [0.5, 0]])); rohr('#ff5a78', z(-0.55, [[0, 0.36], [0.4, 0.36]])); rohr('#ff5a78', z(0.2, [[0, 0], [0, 0.7], [0.45, 0.62], [0.42, 0.36], [0, 0.32]])); rohr('#ff5a78', z(0.2, [[0.18, 0.32], [0.5, 0]])); rohr('#66f2c0', z(1.2, Array.from({ length: 25 }, (_, i) => [Math.sin(i / 3.82) * 0.24, 0.35 + Math.cos(i / 3.82) * 0.37]))); neon.position.set(0, Y + 3.05, -0.45); szene.add(neon);
    const nl = new T.PointLight('#ff3a5c', 16, 9, 1.8); nl.position.set(0, Y + 3.2, 0.6); szene.add(nl); neon.licht = nl;
    b.licht.position.set(1.5, 9, 8); b.licht.target.position.set(0, Y, 0); szene.add(b.licht.target); b.licht.intensity = 2.3; b.licht.color.set('#ffe2b8');
    scheibe = M.dartscheibe(); scheibe.position.y = Y; szene.add(scheibe);
  }
  let zeit = 0, aufgabe = null, nr = 0, stoss = 0;
  function starte() { if (!b || weg) return; const n = ++nr; b.spiele((t, dt) => { if (n !== nr || weg) return false; zeit += dt; stoss *= Math.exp(-dt * 9); scheibe.rotation.x = -stoss * 0.02 * Math.sin(zeit * 60); const an = Math.sin(zeit * 0.7) > 0.985 && Math.random() < 0.5 ? 0.25 : 1; neon.licht.intensity = 16 * an; pfeile.forEach((q) => { if (q.ruht) q.rotation.x = q.kipp + Math.sin((zeit - q.t0) * 55) * 0.13 * Math.exp(-(zeit - q.t0) * 7); }); b.ziel.x = Math.sin(zeit * 0.35) * 0.07; if (aufgabe && aufgabe(dt) === false) aufgabe = null; if (ruhig() && !aufgabe && t > 0.2) return false; return sicht && !document.hidden; }); }
  const io = new IntersectionObserver(([x]) => { sicht = x.isIntersecting; if (sicht) starte(); }), wach = () => { if (!document.hidden) starte(); }; document.addEventListener('visibilitychange', wach);
  buehne3d(platz, { fov: 34, von: [0, 0.1, 11.9], ziel: [0, Y + 0.5, 0], weite: 5.7 }).then((x) => { if (!x) return; if (weg) return x.ende(); b = x; welt(); $('img', platz).hidden = true; b.zeichne(); io.observe(platz); starte(); });
  /** Ein Pfeil fliegt aus der Hand des Spielers in die Scheibe. */
  function wirf(i, [w, r]) {
    const q = b.M.dart(FARBE[i]), zx = Math.sin(w) * r, zy = Y + Math.cos(w) * r, x0 = 0.9, y0 = Y - 1.5, T = 0.42; let t = 0; b.szene.add(q); pfeile.push(q); q.scale.setScalar(0.92); q.kipp = -0.1 - Math.random() * 0.14; q.rotation.y = zw(-0.1, 0.1); ton.zisch(0.2);
    return new Promise((ok) => { aufgabe = (dt) => { t += dt; const u = klemme(t / T); q.position.set(x0 + (zx - x0) * u, y0 + (zy - y0) * u + Math.sin(u * Math.PI) * 0.5, 9.2 * (1 - u)); q.rotation.x = -0.35 + (q.kipp + 0.35) * u; q.rotation.z = u * 5; if (u < 1) return true; q.ruht = true; q.t0 = zeit; stoss = 1; ton.spiel([[190, 0, 0.08], [95, 0.005, 0.13]], 'triangle', 0.22); ton.tick(); ok(); return false; }; starte(); });
  }
  async function runde() {
    if (warten) return; const c = e.cent; warten = true; ansage.hidden = true; liste.innerHTML = ''; zeige();
    if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'start', behavior: 'smooth' });
    const r = await ctx.zug('darts', { einsatz: c, ziel }, c);
    if (r) {
      for (const q of pfeile) { b.szene.remove(q); q.traverse((x) => { x.geometry?.dispose(); x.material?.dispose?.(); }); } pfeile = [];
      for (let i = 0; i < 3; i++) {
        const p = punkt(ziel, r.wurf[i]), name = feld(p); if (b && !ruhig()) await wirf(i, p); else await warte(dauer(250)); if (weg) return;
        liste.append(bau(html`<li class="${r.wurf[i] ? 'ja' : ''}">${name}</li>`)); ansage.textContent = r.wurf[i] ? `${name}!` : name; ansage.className = `ansage ${r.wurf[i] ? 'ja' : ''}`; ansage.hidden = false;
        if (r.wurf[i]) ton.spiel([[660 * 1.19 ** i, 0, 0.12], [990 * 1.19 ** i, 0.06, 0.22]], 'triangle', 0.07); await warte(dauer(i === 1 && r.wurf[0] && r.wurf[1] ? 1100 : 420)); if (weg) return;
      }
      if (r.n === 3) { ansage.textContent = ziel === 'triple' ? 'Onehundredandeighty!' : 'Alle drei!'; ton.jubel(); }
      ctx.fertig(r, r.n ? `${r.n} von 3 getroffen` : 'Dreimal daneben');
    }
    warten = false; zeige(r?.n);
  }
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { ziel = x.dataset.k; merke('darts', ziel); ton.chip(); zeige(); } };
  knopf.onclick = runde; zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; io.disconnect(); document.removeEventListener('visibilitychange', wach); b?.ende(); } };
}
