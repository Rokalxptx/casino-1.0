import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, merke, ruhig, ton, warte } from '../ui.js';
import { HUETCHEN } from '../odds.js';
import { buehne3d, einaus, klemme } from '../drei/buehne.js';

const RUF = ['Hier ist die Kugel. Schön hinschauen.', 'Und rundherum und rundherum.', 'Augen auf, Meister.', 'Nicht blinzeln.', 'Meine Hände sind ehrlich. Meistens.'];
/** Das Mischen ist reine Show: Wo die Kugel liegt, lost der Server erst beim Tippen aus. */
export default function (el, ctx) {
  let n = HUETCHEN.includes(+merke('huetchen')) ? +merke('huetchen') : 3, stand = 'bereit', weg = false, b = null, becher = [], kugel, griffe;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see gasse">${bild('spiel/huetchen', 'Drei Becher und eine Kugel')}<div class="griffe"></div><output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="wahl" role="radiogroup" aria-label="Becher">${HUETCHEN.map((k) => html`<button role="radio" data-k="${k}">${k} Becher</button>`)}</div><p class="info"></p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el); griffe = $('.griffe', el); $('.pult', el).prepend(e.el);
  const X = (i) => (i - (n - 1) / 2) * (n === 3 ? 2.1 : n === 4 ? 1.75 : 1.45);
  const sag = (t, art = '') => { ansage.textContent = t; ansage.className = `ansage ${art}`; ansage.hidden = !t; };
  function zeige() {
    const fest = stand !== 'bereit';
    $$('.wahl button', el).forEach((x) => { x.setAttribute('aria-checked', +x.dataset.k === n); x.disabled = fest; }); e.sperre(fest);
    $('.info', el).textContent = stand === 'tipp' ? 'Unter welchem Becher liegt die Kugel?' : `Eine Kugel, ${n} Becher. Richtig getippt zahlt ${n}×.`;
    knopf.disabled = fest; knopf.textContent = stand === 'tipp' ? 'Tipp auf einen Becher' : stand === 'mischt' ? 'Er mischt …' : 'Mischen lassen';
    griffe.innerHTML = Array.from({ length: n }, (_, i) => html`<button data-i="${i}" ${stand === 'tipp' ? '' : html`disabled`} aria-label="Becher ${i + 1}"><span>${i + 1}</span></button>`).join('');
    legeGriffe();
  }
  /** Unsichtbare Knöpfe genau über die 3D-Becher legen. */
  function legeGriffe() {
    if (!b) return;
    b.kamera.updateMatrixWorld();
    const p = (x, y) => { const v = new b.T.Vector3(x, y, 0).project(b.kamera); return [(v.x + 1) * 50, (1 - v.y) * 50]; };
    [...griffe.children].forEach((g, i) => { const [l, o] = p(X(i) - 0.72, 1.95), [r, u] = p(X(i) + 0.72, -0.1); g.style.cssText = `left:${l}%;top:${o}%;width:${r - l}%;height:${u - o}%`; });
  }
  function stelle() {
    if (!b) return;
    becher.forEach((c) => b.szene.remove(c));
    becher = Array.from({ length: n }, (_, i) => { const c = b.M.becher(); c.scale.setScalar(n === 3 ? 1 : n === 4 ? 0.86 : 0.72); c.position.set(X(i), 0, 0); b.szene.add(c); return c; });
    kugel.scale.setScalar(n === 3 ? 0.34 : n === 4 ? 0.3 : 0.25); kugel.position.set(X(n >> 1), kugel.scale.x, 0);
    b.zeichne(); legeGriffe();
  }
  buehne3d(platz, { fov: 30, von: [0, 3.3, 9.2], ziel: [0, 0.95, 0], weite: 6.6 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; b.szene.environmentIntensity = 0.55; b.szene.add(b.M.gasse()); b.licht.color.set('#ffdca8'); b.licht.intensity = 2.6; b.licht.position.set(2.5, 9, 5);
    const l = new b.T.PointLight('#ff3a6a', 26, 14, 1.7); l.position.set(-4.2, 4.2, -1.6); b.szene.add(l);
    kugel = new b.T.Mesh(new b.T.SphereGeometry(1, 40, 28), b.M.lack('#e8132e', 0.16)); kugel.castShadow = true; b.szene.add(kugel);
    $('img', platz).hidden = true; stelle();
  });
  const ro = new ResizeObserver(() => requestAnimationFrame(legeGriffe)); ro.observe(platz);
  /** Hebt Becher an oder setzt sie ab; f läuft von 0 bis 1. */
  const heben = (l, auf, ms = 420) => b.spiele((t) => { const u = klemme((t * 1000) / dauer(ms)), f = einaus(auf ? u : 1 - u); for (const c of l) { c.position.y = f * 1.45; c.position.z = -f * 0.35; c.rotation.x = -f * 0.42; } return u < 1; });
  async function mischen() {
    if (stand !== 'bereit') return;
    const c = e.cent; if (c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    stand = 'mischt'; zeige(); sag(RUF[0]); if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (b && !ruhig()) {
      becher.sort((p, q) => p.position.x - q.position.x);
      const start = Math.floor(Math.random() * n), unter = becher[start]; kugel.visible = true; kugel.position.set(X(start), kugel.scale.x, 0);
      if (unter.position.y < 0.1) await heben([unter], true); if (weg) return;
      await warte(500); if (weg) return; await heben([unter], false, 260); ton.spiel([[180, 0, 0.07]], 'triangle', 0.16);
      const plaetze = [...becher], runden = 15 + n;
      for (let k = 0; k < runden; k++) {
        if (weg) return; if (k && k % 5 === 0) sag(RUF[Math.min(RUF.length - 1, k / 5)]);
        const lose = plaetze.map((_, i) => i).sort(() => Math.random() - 0.5), paare = [[lose[0], lose[1]]]; if (n > 3 && k > 3) paare.push([lose[2], lose[3]]);
        const T = Math.max(0.13, 0.42 - k * 0.026); ton.zisch(0.09 + k * 0.004);
        await b.spiele((t) => {
          const u = klemme(t / T), w = einaus(u) * Math.PI;
          paare.forEach(([p, q], s) => { const m = (X(p) + X(q)) / 2, h = (X(q) - X(p)) / 2, z = (s ? 0.55 : 0.8) * Math.sin(w); plaetze[p].position.set(m - h * Math.cos(w), 0, z); plaetze[q].position.set(m + h * Math.cos(w), 0, -z); });
          kugel.position.x = unter.position.x; kugel.position.z = unter.position.z; return u < 1;
        });
        for (const [p, q] of paare) [plaetze[p], plaetze[q]] = [plaetze[q], plaetze[p]];
      }
      becher = plaetze; kugel.visible = false;
    } else await warte(dauer(500));
    if (weg) return;
    sag('Na, wo ist sie?'); stand = 'tipp'; zeige();
  }
  async function tipp(i) {
    if (stand !== 'tipp') return; stand = 'zeigt'; zeige(); $$('button', griffe)[i].classList.add('gewaehlt');
    const c = e.cent, r = await ctx.zug('huetchen', { einsatz: c, n, wahl: i }, c);
    if (weg) return;
    if (!r) { stand = 'tipp'; return zeige(); }
    if (b && !ruhig()) {
      kugel.position.set(X(r.ort), kugel.scale.x, 0); kugel.visible = true;
      await warte(260); await heben([becher[i]], true, 520); if (weg) return;
      if (!r.ok) { sag('Leer.', ''); ton.spiel([[220, 0, 0.12], [150, 0.1, 0.2]], 'triangle', 0.09); await warte(450); await heben([becher[r.ort]], true, 380); }
      if (weg) return;
    } else await warte(dauer(300));
    sag(r.ok ? 'Gefunden!' : `Sie lag unter der ${r.ort + 1}.`, r.ok ? 'ja' : ''); if (r.ok) ton.jubel();
    ctx.fertig(r, r.ok ? `Becher ${i + 1} war richtig` : `Unter Becher ${r.ort + 1}`);
    await warte(dauer(900)); if (weg) return;
    if (b && !ruhig()) await heben(becher.filter((x) => x.position.y > 0.1), false, 260);
    stand = 'bereit'; zeige();
  }
  $('.wahl', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { n = +x.dataset.k; merke('huetchen', n); ton.chip(); sag(''); zeige(); stelle(); } };
  griffe.onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) tipp(+x.dataset.i); };
  knopf.onclick = mischen; zeige();
  return { neu() { if (stand === 'bereit') zeige(); }, ende() { weg = true; ro.disconnect(); b?.ende(); } };
}
