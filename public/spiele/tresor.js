import { $, $$, bau, bild, html, dauer, einsatzFeld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { TRESOR } from '../odds.js';
import { aus, buehne3d, einaus, klemme } from '../drei/buehne.js';
import { funken } from '../funken.js';

const x_ = (n) => komma(TRESOR[n] / 2).replace(',00', '').replace(/,(\d)0$/, ',$1') + '×';
const KALT = ['Nicht eine Ziffer.', 'Komplett daneben.', 'Der Tresor lacht.', 'War das dein Geburtstag?'];
export default function (el, ctx) {
  const alt = merke('tresor'); let code = [...(/^\d{3}$/.test(alt) ? alt : '777')].map(Number), laeuft = false, weg = false, b = null, tr, steht = [0, 0, 0];
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="see tresorraum">${bild('spiel/tresor', 'Tresor')}<output class="ansage" hidden></output></div></div>
    <div class="pult"><div class="code" role="group" aria-label="Dein Code">${[0, 1, 2].map((i) => html`<div data-i="${i}"><button data-d="1" aria-label="${i + 1}. Ziffer höher">+</button><output></output><button data-d="-1" aria-label="${i + 1}. Ziffer tiefer">−</button></div>`)}</div><button class="leise zufall">Zufälliger Code</button>
    <ol class="treffertafel">${[1, 2, 3].map((n) => html`<li data-n="${n}"><span>${n} ${n === 1 ? 'Ziffer' : 'Ziffern'}</span><b>${x_(n)}</b></li>`)}</ol><p class="info">Jede Ziffer muss an ihrer Stelle stimmen.</p><button class="haupt"></button></div></div>`));
  const e = einsatzFeld(ctx), knopf = $('.pult .haupt', el), platz = $('.see', el), ansage = $('.ansage', el), f = funken($('.buehne', el)); $('.pult', el).prepend(e.el);
  const sag = (t, art = '') => { ansage.textContent = t; ansage.className = `ansage ${art}`; ansage.hidden = !t; };
  function zeige() { $$('.code output', el).forEach((o, i) => { o.textContent = code[i]; }); $$('.code button, .zufall', el).forEach((x) => { x.disabled = laeuft; }); e.sperre(laeuft); knopf.disabled = laeuft; knopf.textContent = laeuft ? 'Knackt …' : 'Knacken'; }
  const marke = (n) => $$('.treffertafel li', el).forEach((l) => l.classList.toggle('an', +l.dataset.n === n));
  buehne3d(platz, { fov: 30, von: [1.3, 0.35, 11.2], ziel: [0, 0, 0], weite: 5.7 }).then((x) => {
    if (!x) return; if (weg) return x.ende(); b = x; b.szene.environmentIntensity = 0.75; b.licht.intensity = 2; b.licht.position.set(4, 6, 9); tr = b.M.tresor(); b.szene.add(tr); $('img', platz).hidden = true; b.zeichne();
  });
  const kamera = (k) => b.von.set(1.3 - k * 0.2, 0.35 + k * 0.15, 11.2 - k * 2.6);
  knopf.onclick = async () => {
    if (laeuft) return; const c = e.cent; if (c > ctx.ich.bal) return ctx.meldung('So viel Geld hast du nicht.');
    laeuft = true; zeige(); sag(''); marke(0); if (innerWidth < 1080) platz.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const r = await ctx.zug('tresor', { einsatz: c, code }, c); if (weg) return;
    if (r && b && !ruhig()) {
      const von = [...steht], bis = r.code.map((z, i) => { const v = von[i] + 20 + i * 14; return v + ((z - (v % 10)) + 10) % 10; }), T = [1.15, 1.95, 2.85].map((s) => dauer(s * 1000) / 1000), da = [0, 0, 0]; let n = 0, tick = 0; for (let i = 0; i < 3; i++) tr.lampe(i, false);
      await b.spiele((t) => {
        for (let i = 0; i < 3; i++) { const u = klemme(t / T[i]), k = 1 - (1 - u) ** 3; tr.walze(i, von[i] + (bis[i] - von[i]) * k); if (u === 1 && !da[i]) { da[i] = 1; const ok = r.code[i] === code[i]; if (ok) n++; tr.lampe(i, true, ok ? '#22ff88' : '#ff2038'); ton.spiel(ok ? [[660 + n * 160, 0, 0.14], [990 + n * 160, 0.06, 0.24]] : [[170, 0, 0.1]], ok ? 'sine' : 'square', ok ? 0.09 : 0.035); if (n === 2 && i < 2) sag('Zwei stimmen. Nicht atmen …'); else if (ok) sag(n === 3 ? 'Klick.' : 'Eine stimmt.'); } }
        if (t - tick > 0.06 + t * 0.03 && t < T[2]) { tick = t; ton.tick?.(); } kamera(einaus(klemme(t / T[2])) * 0.7); return t < T[2] + 0.12;
      }); if (weg) return; steht = r.code; marke(r.n);
      const w = platz.getBoundingClientRect();
      if (r.n === 3) {
        sag('Das gibt es nicht …'); await b.spiele((t) => { const u = klemme(t / 1.3); tr.rad.rotation.z = -einaus(u) * 9; tr.riegel(klemme((t - 0.7) / 0.5)); return u < 1; }); if (weg) return; ton.knall(0.5); ton.gross?.(); sag('GEKNACKT!', 'ja');
        b.spiele((t) => { const u = klemme(t / 1.7); tr.tuer.rotation.y = -einaus(u) * 1.95; tr.licht.intensity = 70 * aus(u) + Math.sin(t * 8) * 4; kamera(0.7 + aus(u) * 0.6); return t < 4.2; }); await warte(900); if (weg) return; f.knall(w.width / 2, w.height * 0.5, '#ffd24a', 180, 560); ctx.fertig(r, 'Tresor geknackt'); await warte(3200);
      } else {
        // Das Rad ruckt, die Tür bleibt zu. Ab einer Ziffer fällt ein Trostpreis heraus.
        ton.spiel([[120, 0, 0.12], [95, 0.12, 0.16]], 'square', 0.05); await b.spiele((t) => { const u = klemme(t / 0.55); tr.rad.rotation.z = -Math.sin(u * Math.PI) * (0.25 + r.n * 0.35); return u < 1; }); if (weg) return;
        sag(r.n === 2 ? 'Zwei Ziffern! Fast ein Verbrechen.' : r.n === 1 ? 'Eine Ziffer. Immerhin.' : KALT[Math.floor(Math.random() * KALT.length)], r.n ? 'ja' : ''); if (r.n) f.knall(w.width / 2, w.height * 0.62, '#ffd24a', r.n * 40, 320);
        ctx.fertig(r, r.n ? `${r.n} ${r.n === 1 ? 'Ziffer richtig' : 'Ziffern richtig'}` : 'Alarm'); await warte(dauer(650));
      }
      if (weg) return; const auf = tr.tuer.rotation.y, k0 = r.n === 3 ? 1.3 : 0.7; await b.spiele((t) => { const u = klemme(t / (auf ? 0.9 : 0.4)), k = einaus(u); tr.tuer.rotation.y = auf * (1 - k); tr.riegel(auf ? 1 - k : 0); tr.licht.intensity *= 0.9; kamera(k0 * (1 - k)); return u < 1; }); tr.licht.intensity = 0;
    } else if (r) { await warte(dauer(600)); marke(r.n); sag(`Der Code war ${r.code.join('')}.`, r.n ? 'ja' : ''); ctx.fertig(r, `${r.n} von 3 richtig`); }
    if (weg) return; laeuft = false; zeige();
  };
  $('.code', el).onclick = (ev) => { const x = ev.target.closest('button'); if (!x || x.disabled) return; const i = +x.closest('div').dataset.i; code = code.map((z, j) => (j === i ? (z + +x.dataset.d + 10) % 10 : z)); merke('tresor', code.join('')); ton.chip(); zeige(); };
  $('.zufall', el).onclick = () => { code = code.map(() => Math.floor(Math.random() * 10)); merke('tresor', code.join('')); ton.chip(); zeige(); };
  zeige(); return { neu() { if (!laeuft) zeige(); }, ende() { weg = true; b?.ende(); } };
}
