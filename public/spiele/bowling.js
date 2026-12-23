import { $, $$, bau, bild, html, dauer, einsatzFeld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { BOWLING } from '../odds.js';
import { buehne3d, klemme } from '../drei/buehne.js';

const NAME = { ruhig: 'Gerade', kurve: 'Kurve', blind: 'Blind' }, INFO = { ruhig: 'Gerade durch die Mitte. Jeder fünfte Wurf ist ein Strike.', kurve: 'Mit Drall in die Gasse. Seltener, dafür zahlt der Strike 4×.', blind: 'Augen zu und durch. Ein Strike zahlt 20×.' };
const AUSGANG = ['Strike', 'Spare', '9 Pins', '8 Pins', 'Weniger'], FARBE = ['#ffc83a', '#b07aff', '#5fb8ff', '#5fd0a0', '#8a8f9c'];
const D = 0.76, ZP = -11, PINS = [0, 1, 2, 3].flatMap((r) => Array.from({ length: r + 1 }, (_, i) => [(i - r / 2) * D, ZP - r * D * 0.866]));
const zw = (a, b) => a + Math.random() * (b - a);

export default function (el, ctx) {
  let stil = Object.hasOwn(BOWLING, merke('bowling') || '') ? merke('bowling') : 'ruhig', warten = false, weg = false, b = null, kugel, pins = [], balken;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see bahn">${bild('spiel/bowling', 'Bowlingkugel und Pins')}<ol class="pfeile"></ol><output class="ansage" hidden></output></div><ol class="fangtafel" aria-label="Quoten"></ol></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Wurf">${Object.keys(BOWLING).map((k) => html`<button role="radio" data-k="${k}">${NAME[k]}</button>`)}</div><p class="info"></p><button class="haupt">Kugel werfen</button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), liste = $('.pfeile', el); $('.pult', el).prepend(e.el);
  const sag = (t, ja) => { ansage.textContent = t; ansage.className = `ansage ${ja ? 'ja' : ''}`; ansage.hidden = !t; };
  function zeige(an) {
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === stil); x.disabled = warten; }); e.sperre(warten); knopf.disabled = warten;
    const { n, q } = BOWLING[stil]; $('.pult .info', el).textContent = INFO[stil];
    $('.fangtafel', el).innerHTML = q.map((x, i) => html`<li style="--f:${FARBE[i]}" class="${an === i ? 'an' : ''}"><small>${AUSGANG[i]}</small><b>${x % 10 ? komma(x / 10) : x / 10}×</b><small>${n[i] / 10} %</small></li>`).join('');
  }
  function stelle() {
    pins.forEach((p) => b.szene.remove(p.g));
    pins = PINS.map(([x, z]) => { const g = b.M.kegel(); g.position.set(x, 0.48, z); b.szene.add(g); return { g, x, z, um: false }; });
  }
  const start = () => { kugel.position.set(0.55, 0.29, 2.6); kugel.rotation.set(0.5, 0.4, 0); b.ziel.set(0, 0.55, -4.2); b.nah = 1; };
  buehne3d(platz, { fov: 30, von: [0, 2.5, 11.5], ziel: [0, 0.55, -4.2], weite: 4.4 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; b.szene.environmentIntensity = 0.42; b.szene.add(b.M.verschmelze(b.M.bowlingbahn())); b.licht.intensity = 1.5; b.licht.position.set(2, 10, -6); b.licht.target.position.set(0, 0, -11); b.szene.add(b.licht.target);
    kugel = b.M.bowlingkugel('#7a1fe0'); b.szene.add(kugel);
    balken = b.M.rundbox(3, 0.5, 0.12, 0.05, b.M.lack('#15151c', 0.2)); balken.position.set(0, 3, ZP + 0.45); b.szene.add(balken);
    stelle(); start(); $('img', platz).hidden = true; b.zeichne();
  });
  /** Rollt die Kugel und wirft genau so viele Pins um, wie der Server gezogen hat. */
  async function wurf(menge) {
    const da = pins.filter((p) => !p.um);
    // Aufprallpunkt suchen, bei dem die nächsten Pins zusammen plausibel fallen
    const mitte = menge ? da.reduce((a, p) => a + p.x, 0) / da.length : 0, ziel = !menge ? (Math.random() < 0.5 ? -1 : 1) * 1.52 : menge === da.length ? klemmeX(mitte + zw(-0.12, 0.12)) : klemmeX(da[Math.floor(Math.random() * da.length)].x + zw(-0.25, 0.25));
    const opfer = new Set([...da].sort((p, q) => Math.abs(p.x - ziel) - Math.abs(q.x - ziel) + (q.z - p.z) * 0.25).slice(0, menge));
    const x0 = stil === 'kurve' ? 0.95 : 0.35, rinne = !menge; let z = 2.6, vz = -10.5, v = 0, gefallen = 0, ende = 0; kugel.visible = true; kugel.position.set(x0, 0.29, z);
    ton.zisch(0.35); const brummen = setInterval(() => ton.spiel([[62 + Math.random() * 14, 0, 0.16]], 'triangle', 0.07), 110);
    await b.spiele((_, dt) => {
      z += vz * dt; const s = klemme((2.6 - z) / (2.6 - ZP)); let x;
      if (rinne) { const k = klemme((s - 0.25) / 0.35); x = x0 + (ziel - x0) * k; v = k; kugel.position.y = 0.29 - klemme((k - 0.85) / 0.15) * 0.24; } else if (stil === 'kurve') x = x0 + (ziel - x0) * s ** 3 + Math.sin(s * Math.PI) * 0.28; else if (stil === 'blind') x = x0 + (ziel - x0) * s + Math.sin(s * 9) * 0.4 * (1 - s); else x = x0 + (ziel - x0) * s;
      const alt = kugel.position.x; kugel.position.x = x; kugel.position.z = z; kugel.rotation.x += (vz * dt) / 0.29; kugel.rotation.z -= (x - alt) / 0.29;
      if (z < ZP - 3.2) { kugel.visible = false; clearInterval(brummen); }
      for (const p of opfer) if (!p.um && z < p.z + 0.35 + (p.warte ??= -Math.abs(p.x - ziel) * 0.8)) {
        p.um = true; gefallen++; const seite = p.x - ziel || zw(-0.1, 0.1); vz *= 0.985;
        p.v = [Math.sign(seite) * zw(0.8, 3.4), zw(1.4, 4.2), zw(-6.5, -2.2)]; p.achse = new b.T.Vector3(p.v[2], 0, -p.v[0]).normalize(); p.w = zw(5, 13); p.a = 0; p.dr = zw(-3, 3);
        ton.spiel([[620 + Math.random() * 500, 0, 0.05], [300 + Math.random() * 160, 0.004, 0.09]], 'triangle', 0.13); if (gefallen === 1) ton.knall(0.3);
      }
      for (const p of pins) if (p.v) {
        const g = p.g; p.v[1] -= 19 * dt; g.position.x += p.v[0] * dt; g.position.y += p.v[1] * dt; g.position.z += p.v[2] * dt;
        const flach = Math.abs(Math.cos(p.a)), tief = 0.17 + 0.3 * flach;
        if (g.position.y < tief && g.position.z > ZP - 4) { g.position.y = tief; if (p.v[1] < 0) p.v[1] *= -0.32; const r = Math.exp(-dt * 3.2); p.v[0] *= r; p.v[2] *= r; p.w *= Math.exp(-dt * 4); if (p.w < 2.5 && flach > 0.04) p.a += (Math.PI / 2 + Math.round((p.a - Math.PI / 2) / Math.PI) * Math.PI - p.a) * Math.min(1, dt * 9); }
        if (Math.abs(g.position.x) > 1.95) { g.position.x = Math.sign(g.position.x) * 1.95; p.v[0] *= -0.5; }
        p.a += p.w * dt; g.quaternion.setFromAxisAngle(p.achse, p.a);
      }
      // Kamera fährt der Kugel ein Stück hinterher
      const k = klemme((2.6 - z) / 11); b.ziel.z = -4.2 - k * k * 5.2; b.nah = 1 - k * k * 0.22;
      if (z < ZP - 3.2) ende += dt; return ende < 1.1 && !weg;
    });
    clearInterval(brummen);
  }
  const klemmeX = (x) => Math.max(-1.05, Math.min(1.05, x));
  /** Der Räumbalken fegt die liegenden Pins weg. */
  async function raeume() {
    let weit = false;
    await b.spiele((t) => { const u = klemme(t / 1.5), ab = klemme(u / 0.2) - klemme((u - 0.8) / 0.2), vor = klemme((u - 0.2) / 0.5); balken.position.set(0, 3 - ab * 2.7, ZP + 0.45 - vor * 3.4 * (u < 0.8 ? 1 : 1)); for (const p of pins) { if (p.v && u > 0.2) { p.g.position.z = Math.min(p.g.position.z, balken.position.z - 0.25); if (p.g.position.z < ZP - 2.6) p.g.visible = false; } else if (!p.um) p.g.position.y = 0.48 + ab * 1.9; } if (u > 0.2 && !weit) { weit = true; ton.zisch(0.12); } return u < 1 && !weg; });
    for (const p of pins) if (p.v) { p.g.visible = false; p.v = null; } start(); b.zeichne();
  }
  async function runde() {
    if (warten) return; const c = e.cent; warten = true; sag(''); liste.innerHTML = ''; zeige();
    if (innerWidth < 1080) $('.buehne', el).scrollIntoView({ block: 'start', behavior: 'smooth' });
    const r = await ctx.zug('bowling', { einsatz: c, stil }, c);
    if (r) {
      const spielen = b && !ruhig(); if (spielen) { stelle(); start(); }
      for (const [i, m] of r.wurf.entries()) {
        if (i && spielen) { await raeume(); if (weg) return; }
        if (spielen) await wurf(m); else await warte(dauer(300)); if (weg) return;
        const alles = i ? r.wurf[0] + m === 10 : m === 10, t = alles ? (i ? 'Spare!' : 'Strike!') : m ? `${m} ${m === 1 ? 'Pin' : 'Pins'}` : 'Rinne';
        liste.append(bau(html`<li class="${alles ? 'ja' : ''}">${alles ? (i ? '/' : 'X') : m || '–'}</li>`)); sag(t, alles); if (alles) ton.jubel(); await warte(dauer(i || alles ? 250 : 650)); if (weg) return;
      }
      ctx.fertig(r, r.art === 0 ? 'Strike' : r.art === 1 ? 'Spare' : `${r.wurf[0] + r.wurf[1]} von 10 Pins`);
    }
    warten = false; zeige(r?.art);
  }
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { stil = x.dataset.k; merke('bowling', stil); ton.chip(); zeige(); } };
  knopf.onclick = runde; zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; b?.ende(); } };
}
