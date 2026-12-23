import { $, $$, bau, bild, html, dauer, einsatzFeld, komma, merke, ton, warte } from '../ui.js';
import { trommel } from '../drei/trommel.js';
import { KENO_ALLE, KENO_MAX, kenoFaelle, kenoMult } from '../odds.js';

const FARBEN = ['#ff3b52', '#ff8a1f', '#ffc83d', '#2fd06a', '#1fc7d0', '#3d7bff', '#9a5bff', '#ff4fb0'];
export default function (el, ctx) {
  let tipps = new Set(JSON.parse(merke('keno') || '[]')), laeuft = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="trommel">${bild('spiel/keno')}</div><ol class="kugelbahn" aria-label="Gezogene Zahlen"></ol><div class="kenofeld">${Array.from({ length: 80 }, (_, i) => html`<button data-n="${i + 1}">${i + 1}</button>`)}</div><ol class="kenoplan"></ol></div>
    <div class="pult"><p class="info"></p><div class="knoepfe" style="margin:0"><button class="leise" data-t="zufall">Zufallstipp</button><button class="leise" data-t="leer">Leeren</button></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Kugeln ziehen</button>`);
  $('.pult', el).prepend(e.el); $('.pult', el).append(knopf);
  const farbe = (n) => FARBEN[Math.floor((n - 1) / 10)], tr = trommel($('.trommel', el), farbe);
  const klar = () => { $('.kugelbahn', el).innerHTML = ''; $$('.gezogen, .treffer, .kenoplan .an', el).forEach((b) => b.classList.remove('gezogen', 'treffer', 'an')); };
  function zeige() {
    const k = tipps.size;
    $$('.kenofeld button', el).forEach((b) => { b.setAttribute('aria-pressed', tipps.has(+b.dataset.n)); b.disabled = laeuft; });
    $('.info', el).textContent = k ? `${k} von ${KENO_MAX} Zahlen gewählt` : 'Wähle 1 bis 10 Zahlen.';
    knopf.disabled = laeuft || !k; $$('[data-t]', el).forEach((b) => (b.disabled = laeuft)); e.sperre(laeuft);
    $('.kenoplan', el).innerHTML = k ? Array.from({ length: k + 1 }, (_, h) => h).filter((h) => kenoMult(k, h) > 0).map((h) => { const m = kenoMult(k, h), p = Number((kenoFaelle(k, h) * 10_000_000n) / KENO_ALLE(k)) / 100_000; return html`<li data-h="${h}">${h} richtig<b>${m >= 100 ? Math.round(m).toLocaleString('de-DE') : komma(m)}×</b>${p >= 0.1 ? `${komma(p)} %` : '1 zu ' + Math.round(100 / Math.max(p, 1e-5)).toLocaleString('de-DE')}</li>`; }).join('') : '';
  }
  el.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b || laeuft) return;
    if (b.dataset.n) { const n = +b.dataset.n; if (tipps.has(n)) tipps.delete(n); else if (tipps.size < KENO_MAX) tipps.add(n); else return ctx.meldung('Mehr als 10 Zahlen gehen nicht.'); }
    else if (b.dataset.t === 'leer') tipps.clear();
    else if (b.dataset.t === 'zufall') { const k = tipps.size || 6; tipps.clear(); while (tipps.size < k) tipps.add(1 + Math.floor(Math.random() * 80)); } else return;
    ton.chip(); klar(); merke('keno', JSON.stringify([...tipps])); zeige();
  };
  knopf.onclick = async (ev) => {
    ev.stopPropagation(); klar(); laeuft = true; zeige();
    const c = e.cent, r = await ctx.zug('keno', { einsatz: c, tipps: [...tipps] }, c);
    if (r) {
      let h = 0;
      tr.an(); if (innerWidth < 1080) $('.trommel', el).scrollIntoView({ block: 'center', behavior: 'smooth' });
      await warte(dauer(500));
      const flug = [];
      for (const n of r.zahlen) {
        flug.push(tr.zieh(n).then(() => {
          const ja = tipps.has(n), f = $(`[data-n="${n}"]`, el);
          if (!f) return;
          $('.kugelbahn', el).append(bau(html`<li class="kugel ${ja ? 'ja' : ''}" style="--k:${farbe(n)}">${n}</li>`));
          f.classList.add(ja ? 'treffer' : 'gezogen');
          if (ja) { h++; $$('.kenoplan li', el).forEach((l) => l.classList.toggle('an', +l.dataset.h === h)); ton.spiel([[520 + h * 90, 0, 0.16], [1040 + h * 180, 0.02, 0.2]], 'triangle', 0.06); } else ton.tick();
        }));
        await warte(dauer(190));
        if (!el.isConnected) return;
      }
      await Promise.all(flug); tr.aus();
      await warte(dauer(300)); ctx.fertig(r, `${r.treffer} von ${tipps.size} richtig`);
    }
    laeuft = false; const an = $('.kenoplan .an', el)?.dataset.h; zeige(); if (an) $(`.kenoplan [data-h="${an}"]`, el)?.classList.add('an');
  };
  zeige();
  return { ende() { tr.ende(); } };
}
