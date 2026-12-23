import { $, $$, bau, bild, html, dauer, einsatzFeld, merke, ruhig, ton, warte } from '../ui.js';
import { GREIFER } from '../odds.js';
import { aus, buehne3d, einaus, klemme } from '../drei/buehne.js';
import { funken } from '../funken.js';

const NAME = { ente: 'Gummiente', teddy: 'Teddy', robo: 'Roboter', krone: 'Krone' }, MIT = { ente: 'die Gummiente', teddy: 'den Teddy', robo: 'den Roboter', krone: 'die Krone' };
const DANEBEN = ['Ausgerutscht.', 'Fast. Also gar nicht.', 'Pudding in den Fingern.', 'Bleibt lieber im Haufen.', 'Zu fest gewünscht.'];
// Feste Plätze im Haufen: [Art, x, z, Höhe]. Oben liegt, was gegriffen werden kann.
const UNTEN = -0.32, SCHACHT = [-2.38, 1.3];
const HAUFEN = [
  ...[[-2.5, -1.3], [-1.5, -1.4], [-0.5, -1.5], [0.6, -1.4], [1.7, -1.4], [2.6, -1.2], [-2.6, -0.3], [-1.2, -0.4], [-0.1, -0.5], [1.0, -0.4], [2.2, -0.3], [-1.0, 0.6], [0.1, 0.6], [1.2, 0.7], [2.4, 0.7], [-0.9, 1.5], [0.2, 1.5], [1.4, 1.5], [2.5, 1.5]].map(([x, z], i) => [['ente', 'teddy', 'ente', 'robo'][i % 4], x, z, 0.4]),
  ['krone', 0.45, -0.95, 1.12], ['teddy', -1.9, -0.9, 1.1], ['ente', -0.75, -0.95, 1.1], ['robo', 1.75, -0.85, 1.16], ['ente', 2.45, 0.2, 1.08], ['teddy', 0.55, 0.15, 1.1], ['robo', -0.55, 0.15, 1.16], ['ente', -0.4, 1.05, 1.08], ['teddy', 1.75, 0.95, 1.1], ['ente', 0.75, 1.15, 1.06],
];
export default function (el, ctx) {
  let was = Object.hasOwn(GREIFER, merke('greifer')) ? merke('greifer') : 'ente', laeuft = false, weg = false, b = null, arm, seil, schlitten, holm, sachen = [];
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see greif">${bild('spiel/greifer', 'Greifautomat')}<output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="preise" role="radiogroup" aria-label="Preis">${Object.entries(GREIFER).map(([k, q]) => html`<button role="radio" data-k="${k}">${bild('teil/' + k)}<span>${NAME[k]}</span><b>${q}×</b></button>`)}</div><p class="info"></p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  const sag = (t, art = '') => { ansage.textContent = t; ansage.className = `ansage ${art}`; ansage.hidden = !t; };
  function zeige() {
    $$('.preise button', el).forEach((x) => { x.setAttribute('aria-checked', x.dataset.k === was); x.disabled = laeuft; }); e.sperre(laeuft); knopf.disabled = laeuft;
    knopf.textContent = laeuft ? 'Kralle läuft …' : 'Zugreifen'; $('.info', el).textContent = `Hält die Kralle ${MIT[was]} fest, gibt es ${GREIFER[was]}×. Das klappt in einem von ${GREIFER[was]} Versuchen.`;
  }
  /** Kralle an x, z in Höhe y; Seil und Schienen ziehen mit. */
  function stelle(x, y, z, pendel = 0) { arm.position.set(x, y, z); arm.rotation.z = pendel; seil.position.set(x, (y + 0.4 + 4.75) / 2, z); seil.scale.y = Math.max(0.05, 4.75 - y - 0.4); schlitten.position.set(x, 4.78, z); holm.position.z = z; }
  const ORT = [0.2, 3.5, 0.6];
  buehne3d(platz, { fov: 30, von: [0, 1.7, 14.8], ziel: [0, 2.72, 0], weite: 7.4 }).then((x) => {
    if (!x) return; if (weg) return x.ende(); b = x; const { T, M } = b;
    b.szene.environmentIntensity = 0.6; b.licht.intensity = 2; b.licht.position.set(1.5, 9, 7); b.szene.add(M.verschmelze(M.kabine()));
    const l = new T.PointLight('#fff1dc', 34, 9, 1.5); l.position.set(0, 4.4, 1.6); b.szene.add(l);
    const vor = { ente: [M.ente()], teddy: [M.teddy('#a0622d'), M.teddy('#e884b0'), M.teddy('#7a8cff')], robo: [M.robo()], krone: [M.krone()] }, haufen = new T.Group(); for (const k in vor) vor[k] = vor[k].map(M.verschmelze);
    HAUFEN.forEach(([k, X, Z, Y], i) => { const o = vor[k][i % vor[k].length].clone(); o.scale.setScalar(k === 'krone' ? 1.05 : 1.12); const oben = Y > 1; o.position.set(X, UNTEN + Y, Z); o.rotation.set(oben ? -0.1 : ((i * 37) % 10) / 14 - 0.35, (((i * 53) % 20) / 20 - 0.5) * (oben ? 1.1 : 2.4), oben ? ((i % 3) - 1) * 0.16 : ((i * 71) % 10) / 9 - 0.5); (oben ? b.szene : haufen).add(o); if (oben) sachen.push({ k, o, p: o.position.clone(), r: o.rotation.clone() }); }); b.szene.add(M.verschmelze(haufen));
    const st = M.chrom(0.2); for (const s of [-1, 1]) { const r = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 4.1, 14).rotateX(Math.PI / 2), st); r.position.set(s * 2.95, 4.9, 0); b.szene.add(r); }
    holm = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 6, 14).rotateZ(Math.PI / 2), st); holm.position.y = 4.9; schlitten = M.rundbox(0.62, 0.3, 0.5, 0.07, M.lack('#ff2f7a', 0.2), 3); seil = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 1, 10), M.stahl(0.4)); arm = M.kralle(); arm.scale.setScalar(1.05); b.szene.add(holm, schlitten, seil, arm);
    stelle(...ORT); $('img', platz).hidden = true; b.zeichne();
  });
  /** Fährt die Kralle in ms von a nach z; h trägt, wenn gesetzt, den Preis mit. */
  const fahre = (a, z, ms, trage, lauft = einaus) => { const T = dauer(ms) / 1000; ton.zisch(0.05); return b.spiele((t) => { const u = klemme(t / T), k = lauft(u), p = a.map((v, i) => v + (z[i] - v) * k), schwung = (z[0] - a[0]) * 0.045 * Math.sin(u * Math.PI * 2) * (1 - u * 0.4); stelle(p[0], p[1], p[2], schwung); if (trage) { trage.position.set(p[0] + schwung * 1.05, p[1] - 0.95, p[2]); trage.rotation.z = trage.userData.z + schwung * 1.6; } return u < 1; }); };
  const klaue = (von, nach, ms) => { const T = dauer(ms) / 1000; ton.spiel([[320, 0, 0.05], [210, 0.06, 0.06]], 'square', 0.03); return b.spiele((t) => { const u = klemme(t / T); arm.offen(von + (nach - von) * aus(u)); return u < 1; }); };
  const fall = (o, y, seite = 0) => { const v0 = o.position.y, x0 = o.position.x, r0 = o.rotation.z, D = v0 - y; return b.spiele((t) => { const s = t * (dauer(1000) ? 1 : 9), g = 9 * s * s, u = klemme(g / D); o.position.y = v0 - Math.min(D, g); o.position.x = x0 + seite * u; o.rotation.z = r0 + seite * 1.4 * u; return u < 1; }); };
  knopf.onclick = async () => {
    if (laeuft) return; const c = e.cent; if (c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    laeuft = true; zeige(); sag(''); if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const r = await ctx.zug('greifer', { einsatz: c, was }, c); if (weg) return;
    if (r && b && !ruhig()) {
      const wahl = sachen.filter((s) => s.k === was), s = wahl[Math.floor(Math.random() * wahl.length)], [X, Z] = [s.p.x, s.p.z], tief = s.p.y + 0.98; s.o.userData.z = s.r.z;
      await fahre(ORT, [X, 3.5, Z], 1150); if (weg) return; sag('Ruhig …');
      await fahre([X, 3.5, Z], [X, tief, Z], 900); if (weg) return; await klaue(1, 0.3, 380); if (weg) return; await warte(dauer(160));
      if (r.ok || r.art) {
        sag(was === 'krone' ? 'Er hat die KRONE!' : 'Hab dich!'); await fahre([X, tief, Z], [X, 3.4, Z], 1150, s.o); if (weg) return;
        if (r.ok) {
          await fahre([X, 3.4, Z], [SCHACHT[0], 3.4, SCHACHT[1]], 1300, s.o); if (weg) return; sag('Nicht atmen …'); await warte(dauer(350)); await klaue(0.3, 1, 260); ton.spiel([[880, 0, 0.1], [1320, 0.07, 0.22]], 'sine', 0.09); await fall(s.o, -0.6); if (weg) return;
          // Der Preis kommt groß nach vorn.
          sag(`${NAME[was]} gehört dir!`, 'ja'); ton.jubel(); const w = platz.getBoundingClientRect(); f.knall(w.width / 2, w.height * 0.55, '#ffd24a', 80, 460);
          await b.spiele((t) => { const u = klemme(t / 0.45); s.o.position.set(0, 2 + (1 - aus(u)) * -1.5, 5.2); s.o.scale.setScalar(1.5 * (0.4 + 0.6 * aus(u))); s.o.rotation.set(0.1, t * 2.6 - 0.8, 0); return t < dauer(1900) / 1000; });
        } else {
          const an = [X + (SCHACHT[0] - X) * r.weg, 3.4, Z + (SCHACHT[1] - Z) * r.weg]; await fahre([X, 3.4, Z], an, 1300 * r.weg + 200, s.o); if (weg) return; sag(DANEBEN[Math.floor(Math.random() * DANEBEN.length)]); klaue(0.3, 0.55, 200); ton.spiel([[420, 0, 0.1], [300, 0.09, 0.1], [180, 0.18, 0.2]], 'triangle', 0.09); arm.offen(0.6); await fall(s.o, 0.95, 0.35);
        }
      } else { await fahre([X, tief, Z], [X, tief + 0.5, Z], 420, s.o); if (weg) return; sag(DANEBEN[Math.floor(Math.random() * DANEBEN.length)]); ton.spiel([[300, 0, 0.1], [180, 0.1, 0.2]], 'triangle', 0.09); arm.offen(0.6); await fall(s.o, s.p.y); }
      if (weg) return; ctx.fertig(r, r.ok ? NAME[was] : 'Nichts gegriffen'); await warte(dauer(r.ok ? 300 : 650)); if (weg) return;
      s.o.position.copy(s.p); s.o.rotation.copy(s.r); s.o.scale.setScalar(s.k === 'krone' ? 1.05 : 1.12); arm.offen(1);
      const da = arm.position.toArray(); await fahre(da, [da[0], 3.5, da[2]], 300); if (weg) return; await fahre([da[0], 3.5, da[2]], ORT, 500);
    } else if (r) { await warte(dauer(600)); sag(r.ok ? `${NAME[was]} gehört dir!` : 'Nichts gegriffen.', r.ok ? 'ja' : ''); ctx.fertig(r, r.ok ? NAME[was] : 'Nichts gegriffen'); }
    if (weg) return; laeuft = false; zeige();
  };
  $('.preise', el).onclick = (ev) => { const x = ev.target.closest('button'); if (x && !x.disabled) { was = x.dataset.k; merke('greifer', was); ton.chip(); zeige(); } };
  zeige(); return { neu() { if (!laeuft) zeige(); }, ende() { weg = true; b?.ende(); } };
}
