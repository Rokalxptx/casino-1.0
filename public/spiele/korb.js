import { $, $$, bau, bild, html, dauer, einsatzFeld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { KORB } from '../odds.js';
import { aus, buehne3d, einaus, klemme } from '../drei/buehne.js';
import { arenaRaenge } from '../drei/publikum.js';
import { funken } from '../funken.js';

const ORT = { leger: ['Korbleger', 2.1], frei: ['Freiwurf', 4.6], drei: ['Dreier', 7], mitte: ['Mittellinie', 14], rang: ['Oberrang', 21] };
const DANEBEN = [['Zu kurz.', 'Vorne auf den Ring.', 'Mehr Arm, weniger Hoffnung.'], ['Brett, Ring, Boden.', 'Zu lang.', 'Das Brett sagt nein.'], ['Airball!', 'AIR-BALL! AIR-BALL!', 'Nicht mal den Ring.'], ['Raus gedreht!', 'Der war doch drin!', 'Der Ring hat kurz überlegt.']];
const x_ = (k) => komma(KORB[k][1] / KORB[k][0]).replace(',00', '');
export default function (el, ctx) {
  let wo = Object.hasOwn(KORB, merke('korb')) ? merke('korb') : 'frei', laeuft = false, weg = false, b = null, ball, korb, arena, uhr = 0, letzt = 0, serie = 0;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see sporthalle">${bild('spiel/korb', 'Basketballkorb')}<output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="wurforte" role="radiogroup" aria-label="Wurfposition">${Object.entries(KORB).map(([k, [z, n]]) => html`<button role="radio" data-k="${k}"><span>${ORT[k][0]}</span><small>${z} von ${n}</small><b>${x_(k)}×</b></button>`)}</div><p class="info"></p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  const sag = (t, art = '') => { ansage.textContent = t; ansage.className = `ansage ${art}`; ansage.hidden = !t; };
  function zeige() {
    $$('.wurforte button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === wo); x.disabled = laeuft; }); e.sperre(laeuft); knopf.disabled = laeuft;
    knopf.textContent = laeuft ? 'In der Luft …' : 'Werfen'; $('.info', el).textContent = `${ORT[wo][0]}: ${KORB[wo][0]} von ${KORB[wo][1]} Würfen gehen rein und zahlen ${x_(wo)}×.`;
  }
  // Kamera steht hinter dem Ball und zieht beim Wurf ein Stück mit zum Korb.
  const kam = { z: 0, soll: 0 }, start = () => [0.3, 1.75, ORT[wo][1]];
  function blick(sofort) {
    const t = performance.now() / 1000, dt = Math.min(0.2, t - uhr); uhr = t; kam.z = sofort ? kam.soll : kam.z + (kam.soll - kam.z) * (1 - Math.exp(-dt * 2.6));
    const z = kam.z, n = klemme(z / 20); b.ziel.set(0, 2.85 - n * 0.2, 0); b.von.set(0.75 + n * 0.4, -0.15 + n * 1.5, z + 3.4);
  }
  buehne3d(platz, { fov: 42, von: [0.75, 0, 8], ziel: [0, 2.8, 0], weite: 3.4 }).then((x) => {
    if (!x) return; if (weg) return x.ende(); b = x; const { M } = b;
    b.szene.environmentIntensity = 0.55; b.licht.intensity = 1.6; b.licht.position.set(2.5, 11, 5); b.szene.add(M.verschmelze(M.halle())); arena = arenaRaenge(b);
    korb = M.korb(); korb.position.set(0, 3.05, 0); ball = M.basketball(0.27); b.szene.add(korb, ball); kam.soll = ORT[wo][1]; ball.position.set(...start()); $('img', platz).hidden = true; blick(true); b.zeichne(); b.leerlauf();
  });
  /** Wurfbahn von a nach z mit Bogenhöhe h; danach liegt der Ball genau in z. */
  const flug = (a, z, h, ms, dreh = -7, neben) => { const T = dauer(ms) / 1000; let vor = 0; return b.spiele((t) => { const u = klemme(t / T); ball.position.set(a[0] + (z[0] - a[0]) * u, a[1] + (z[1] - a[1]) * u + 4 * h * u * (1 - u), a[2] + (z[2] - a[2]) * u); ball.rotation.x += dreh * (t - vor); vor = t; neben?.(u); blick(); return u < 1; }); };
  const ring = (n, ms) => { const T = dauer(ms) / 1000; ton.spiel([[300, 0, 0.12], [340, 0.2, 0.1], [380, 0.4, 0.1]], 'triangle', 0.06); return b.spiele((t) => { const u = klemme(t / T), a = Math.PI / 2 - u * n * 6.283; ball.position.set(Math.cos(a) * 0.42, 3.3 + Math.sin(u * 20) * 0.012, Math.sin(a) * 0.42); ball.rotation.x += 0.12; blick(); return u < 1; }); };
  const boden = async (a, vz) => { let y = a[1]; let [X, , Z] = a; for (const h of [0, 0.9, 0.42]) { const nz = Z + vz * (h ? 0.7 : 0.5); await flug([X, y, Z], [X, 0.27, nz], h, h ? 420 + h * 300 : 480, 4); if (weg) return; ton.spiel([[95, 0, 0.09]], 'sine', 0.13 + h * 0.05); y = 0.27; Z = nz; } };
  const netz = (staerke) => { const s = performance.now(); return () => { const t = (performance.now() - s) / 1000; korb.netz(staerke * Math.exp(-t * 3.4) * Math.cos(t * 15), Math.sin(t * 11) * 0.09 * Math.exp(-t * 2.6)); }; };
  knopf.onclick = async () => {
    if (laeuft) return; const c = e.cent; if (c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    laeuft = true; zeige(); sag(''); if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const r = await ctx.zug('korb', { einsatz: c, wo }, c); if (weg) return;
    if (r && b && !ruhig()) {
      const A = start(), weit = A[2], h = 1.1 + weit * 0.17, T = 850 + weit * 46, art = r.art; korb.netz();
      // Ausholen, dann los
      await b.spiele((t) => { const u = klemme(t / 0.28); ball.position.y = A[1] - Math.sin(u * Math.PI) * 0.28; blick(); return u < 1; }); if (weg) return;
      kam.soll = Math.min(weit, 4.2); ton.zisch(0.06); if (weit > 10) sag(weit > 16 ? 'Das ist jetzt nicht dein Ernst …' : 'Von ganz hinten …');
      if (r.ok) {
        if (art === 3) { await flug(A, [0, 3.32, 0.42], h, T); if (weg) return; ton.spiel([[240, 0, 0.12]], 'square', 0.05); sag('Kreist …'); await ring(1.6, 1300); if (weg) return; await flug(ball.position.toArray(), [0, 3.05, 0], 0.12, 230); }
        else if (art === 1) { await flug(A, [0.12, 3.75, -0.42], h, T); if (weg) return; ton.spiel([[150, 0, 0.1], [90, 0.02, 0.1]], 'square', 0.06); await flug([0.12, 3.75, -0.42], [0, 3.05, 0], 0.08, 300); }
        else await flug(A, [0, 3.05, 0], h, T);
        if (weg) return; const s = netz(1); ton.zisch(0.14); ton.spiel([[880, 0, 0.1], [1320, 0.07, 0.22]], 'sine', 0.08); serie++;
        sag(serie > 2 ? `${serie} am Stück. Er brennt!` : weit > 16 ? 'VOM RANG! WAS?!' : art === 3 ? 'Rein gekreist!' : art === 1 ? 'Übers Brett!' : 'Nur Netz.', 'ja'); const w = platz.getBoundingClientRect(); f.knall(w.width / 2, w.height * 0.42, '#ff8a2f', weit > 10 ? 130 : 50, 420); if (weit > 6) ton.jubel(); arena.jubel(weit > 6 ? 3.2 : 1.8); arena.tafel(weit > 16 ? 'WAS?!' : 'DRIN!', ORT[wo][0], '#ff8a2f');
        await flug([0, 3.05, 0], [0.02, 2.2, 0.04], 0, 260, -3, s); if (weg) return; const s2 = s; b.spiele((t) => { const y = 2.2 - 2.6 * t - 4.6 * t * t; ball.position.set(0.02, y < 0.27 ? 0.27 + Math.abs(Math.sin((t - 0.45) * 6)) * 0.75 * Math.exp(-(t - 0.45) * 2.2) : y, 0.04 + Math.max(0, t - 0.4) * 0.5); s2(); blick(); return t < 1.4; }); await warte(dauer(700));
      } else {
        serie = 0; arena.tafel('DANEBEN', 'Nächster bitte', '#b48bff');
        if (art === 0) { await flug(A, [0.05, 3.3, 0.5], h, T); if (weg) return; ton.spiel([[230, 0, 0.14], [180, 0.03, 0.1]], 'square', 0.06); sag(zufall(0)); await flug([0.05, 3.3, 0.5], [0.4, 2.9, 1.5], 0.55, 480, 9); if (weg) return; await boden([0.4, 2.9, 1.5], 1.2); }
        else if (art === 1) { await flug(A, [0.3, 3.95, -0.4], h, T); if (weg) return; ton.spiel([[140, 0, 0.12], [90, 0.02, 0.1]], 'square', 0.07); await flug([0.3, 3.95, -0.4], [0.42, 3.36, 0.2], 0.05, 230, 6); if (weg) return; ton.spiel([[230, 0, 0.12]], 'square', 0.05); sag(zufall(1)); await flug([0.42, 3.36, 0.2], [1.3, 2.8, 1], 0.4, 430, 6); if (weg) return; await boden([1.3, 2.8, 1], 0.9); }
        else if (art === 2) { const s = Math.random() < 0.5 ? -1 : 1; await flug(A, [s * 0.95, 2.6, 0.35], h, T); if (weg) return; sag(zufall(2)); ton.spiel([[300, 0, 0.16], [220, 0.16, 0.3]], 'sawtooth', 0.03); await boden([s * 0.95, 2.6, 0.35], -0.6); }
        else { await flug(A, [0, 3.32, 0.42], h, T); if (weg) return; ton.spiel([[240, 0, 0.12]], 'square', 0.05); sag('Kreist …'); await ring(2.2, 1700); if (weg) return; sag(zufall(3)); const p = ball.position.toArray(); await flug(p, [p[0] * 2.8, 2.8, p[2] * 2 + 0.7], 0.25, 420, 3); if (weg) return; await boden(ball.position.toArray(), 0.8); }
      }
      if (weg) return; ctx.fertig(r, r.ok ? `${ORT[wo][0]} getroffen` : `${ORT[wo][0]} daneben`); await warte(dauer(450)); if (weg) return;
      kam.soll = ORT[wo][1]; const von = kam.z; korb.netz(); await b.spiele((t) => { const u = klemme(t / 0.5); ball.position.set(...start()); ball.position.y += (1 - aus(u)) * 1.2; kam.z = von + (kam.soll - von) * einaus(u); blick(); return u < 1; });
    } else if (r) { await warte(dauer(600)); sag(r.ok ? 'Drin!' : 'Daneben.', r.ok ? 'ja' : ''); ctx.fertig(r, r.ok ? 'Getroffen' : 'Daneben'); }
    if (weg) return; laeuft = false; zeige();
  };
  const zufall = (i) => DANEBEN[i][Math.floor(Math.random() * 3)];
  $('.wurforte', el).onclick = (ev) => {
    const x = ev.target.closest('button'); if (!x || x.disabled || x.dataset.k === wo) return; wo = x.dataset.k; merke('korb', wo); ton.chip(); sag(''); zeige(); if (!b) return;
    kam.soll = ORT[wo][1]; const von = kam.z, A = start(), a = ball.position.toArray(); b.spiele((t) => { const u = klemme(t / Math.max(0.01, dauer(700) / 1000)), k = einaus(u); if (laeuft) return false; kam.z = von + (kam.soll - von) * k; ball.position.set(...A.map((v, i) => a[i] + (v - a[i]) * k)); blick(); return u < 1; });
  };
  zeige(); return { neu() { if (!laeuft) zeige(); }, ende() { weg = true; b?.ende(); } };
}
