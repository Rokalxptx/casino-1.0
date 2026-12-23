import { $, bau, bild, html, dauer, einsatzFeld, geld, ton, warte, zahl } from '../ui.js';
import { buehne3d, klemme } from '../drei/buehne.js';

export default function (el, ctx) {
  let warten = false, lage = 0, b = null, m, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><ol class="stufen" aria-label="Treffer in Folge">${[2, 4, 8, 16, 32, 64].map((x) => html`<li>${x}×</li>`)}</ol><div class="muenzplatz">${bild('spiel/muenze', 'Münze')}</div><p class="info"></p></div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), start = bau(html`<button class="haupt">Einsatz hinlegen</button>`), zuege = bau(html`<div class="zuege drei"><button class="haupt" data-s="kopf">Kopf</button><button class="haupt" data-s="zahl">Zahl</button><button class="leise" data-s=""></button></div>`);
  $('.pult', el).append(e.el, start, zuege);
  // lage: Drehung der Münze um ihre Querachse, 0 = Krone oben, Pi = Null oben
  const stelle = (y, w, kipp = 0) => { m.position.y = 0.13 * 1.15 + y; m.rotation.set(-Math.PI / 2 + w, 0, kipp); };
  buehne3d($('.muenzplatz', el), { fov: 27, von: [0, 9, 10.5], ziel: [0, 1.5, 0], weite: 7 }).then((x) => {
    if (!x) return; if (weg) return x.ende();
    b = x; m = b.M.muenze(); m.scale.setScalar(1.15); m.rotation.order = 'YXZ'; b.szene.add(m); b.boden(0, 0.75); $('.muenzplatz img', el).hidden = true; stelle(0, lage); b.zeichne();
  });
  async function wirf(seite) {
    const ziel = seite === 'kopf' ? 0 : Math.PI;
    ton.spiel([[2100, 0, 0.25], [3150, 0, 0.35]], 'sine', 0.05);
    if (!b) { await warte(dauer(700)); lage = ziel; return; }
    const T = dauer(1500) / 1000, von = lage, weit = ziel - von + Math.PI * 2 * 7, dreh = (Math.random() - 0.5) * 1.6;
    let klang = 0;
    await b.spiele((t) => {
      const u = t / T;
      if (u < 1) { stelle(4 * 4.3 * u * (1 - u), von + weit * u, dreh * u); m.rotation.y = Math.sin(u * 5) * 0.16; b.ziel.y = 1.5 + 0.9 * Math.sin(u * Math.PI); return true; }
      // Aufschlag: zwei kleine Hüpfer, dabei taumelt sie aus.
      const v = klemme((t - T) / 0.95), p = v < 0.36 ? v / 0.36 : v < 0.6 ? (v - 0.36) / 0.24 : 1, h = v < 0.36 ? 0.62 : 0.16;
      for (const [n, s] of [[1, 0], [2, 0.36], [3, 0.6]]) if (v >= s && klang < n) { klang = n; ton.spiel([[2600 + n * 240, 0, 0.12 / n], [4100, 0, 0.08]], 'sine', 0.06 / n); }
      const taumel = (1 - v) ** 2 * 0.34, a = v * 26;
      stelle(4 * h * p * (1 - p) + taumel * 1.1, ziel + Math.cos(a) * taumel, dreh); m.rotation.y = Math.sin(a) * taumel; b.ziel.y = 1.5;
      return v < 1;
    });
    lage = ziel;
  }
  function zeige() {
    const r = ctx.ich.muenze;
    e.el.hidden = start.hidden = !!r; zuege.hidden = !r;
    start.disabled = warten; e.sperre(warten);
    for (const x of zuege.children) x.disabled = warten;
    [...$('.stufen', el).children].forEach((l, i) => { l.classList.toggle('an', !!r && i < r.n); if (r && r.n >= 6 && i === 5) l.textContent = `${zahl(2 ** r.n)}×`; else l.textContent = `${2 ** (i + 1)}×`; });
    if (!r) { $('.info', el).textContent = 'Jeder richtige Tipp verdoppelt. Ein falscher, und alles ist weg.'; return; }
    const da = r.bet * 2 ** r.n;
    zuege.children[2].textContent = r.n ? `${geld(da)} mitnehmen` : 'Erst werfen'; zuege.children[2].disabled = warten || !r.n;
    $('.info', el).textContent = r.n ? `${r.n} richtig in Folge. Nächster Wurf: ${geld(da * 2)} oder nichts.` : `${geld(r.bet)} liegen auf dem Tisch. Kopf oder Zahl?`;
  }
  start.onclick = async () => { if (warten) return; warten = true; zeige(); const c = e.cent, r = await ctx.zug('muenze.start', { einsatz: c }, c); if (r) { ton.chip(); ctx.zeigeGeld(); } warten = false; zeige(); };
  zuege.onclick = async (ev) => {
    const x = ev.target.closest('button');
    if (!x || warten) return;
    warten = true; for (const y of zuege.children) y.disabled = true;
    const r = await ctx.zug(x.dataset.s ? 'muenze.wurf' : 'muenze.cash', { seite: x.dataset.s });
    if (r?.seite) await wirf(r.seite);
    if (weg) return;
    if (r?.fertig) ctx.fertig(r, r.zurueck ? `${zahl(r.mult)}× mitgenommen` : `Es ist ${r.seite === 'kopf' ? 'Kopf' : 'Zahl'}`);
    else if (r) { ton.gewinn(); ctx.zeigeGeld(); ctx.blitz(1); $('.betrag', el)?.remove(); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); }, ende() { weg = true; b?.ende(); } };
}
