import { $, $$, bau, bild, html, dauer, einsatzFeld, geld, komma, merke, ruhig, ton, warte } from '../ui.js';
import { VULKAN, VULKAN_BONUS, VULKAN_FREI, VULKAN_PLAN, VULKAN_SPINS, VULKAN_STUFEN } from '../odds.js';
import { funken, mitte } from '../funken.js';

const NAME = ['Topas', 'Smaragd', 'Saphir', 'Amethyst', 'Rubin', 'Maske', 'Vulkan'];
const FARBE = ['#ffb014', '#12e07a', '#3d8bff', '#b44aff', '#ff2f55', '#ffd24a', '#ff6a1e'];
const x10 = (n) => String(n / 10).replace('.', ',') + '×';
const platz = (s, z) => `translate(${s * 100}%, ${z * 100}%)`;

export default function (el, ctx) {
  let laeuft = false, weg = false, turbo = merke('vulkan.turbo') === '1';
  el.append(bau(html`<div class="tisch"><div class="buehne lava">
      <div class="lavakopf"><ol class="lavamult" aria-label="Multiplikator"></ol><p class="lavasumme"><span>Gewinn</span><output>0 €</output></p></div>
      <div class="lavafeld" aria-label="Spielfeld mit 30 Steinen"></div>
      <p class="info lavainfo">Neun gleiche Steine irgendwo gewinnen. Vier Vulkane bringen ${VULKAN_SPINS} Freispiele.</p>
      <table class="plan5 lavaplan"><thead><tr><th>Irgendwo auf dem Feld</th><th>9–10</th><th>11–12</th><th>ab 13</th></tr></thead><tbody>${VULKAN_PLAN.map((p, s) => html`<tr data-s="${s}"><td>${bild('symbol/' + VULKAN[s])}<span>${NAME[s]}</span></td>${p.map((n) => html`<td>${x10(n)}</td>`)}</tr>`).reverse()}</tbody></table>
    </div><div class="pult"></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt">Vulkan wecken</button>`), schnell = bau(html`<button class="leise" aria-pressed="${turbo}">Turbo</button>`);
  $('.pult', el).append(e.el, knopf, schnell);
  const feld = $('.lavafeld', el), mults = $('.lavamult', el), info = $('.lavainfo', el), f = funken($('.buehne', el), { glut: 7 });
  const ms = (n) => dauer(turbo ? n * 0.45 : n);
  let steine = [];
  const stein = (sym, s, z) => { const d = bau(html`<i data-s="${sym}" style="--f:${FARBE[sym]}">${bild('symbol/' + VULKAN[sym], NAME[sym])}</i>`); $('img', d).loading = 'eager'; d.style.transform = platz(s, z); d.sym = sym; feld.append(d); return d; };
  /** Fällt mit einem kleinen Aufpraller von Zeile von nach Zeile bis. */
  function falle(d, s, von, bis, warteMs) {
    if (ruhig()) { d.style.transform = platz(s, bis); return Promise.resolve(); }
    const t = ms(190 + Math.sqrt(Math.max(1, bis - von)) * 130);
    d.style.transform = platz(s, bis);
    return d.animate([{ transform: platz(s, von), easing: 'cubic-bezier(.45,0,.9,.6)' }, { transform: platz(s, bis), offset: 0.72, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `translate(${s * 100}%, ${bis * 100 - 9}%)`, offset: 0.86, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: platz(s, bis) }], { duration: t, delay: warteMs, fill: 'backwards' }).finished.catch(() => {});
  }
  function fuelle(feldNeu) { feld.innerHTML = ''; steine = Array.from({ length: 6 }, (_, s) => Array.from({ length: 5 }, (_, z) => stein(feldNeu[s * 5 + z], s, z))); }
  async function neuesFeld(feldNeu) {
    if (!ruhig() && steine.length) await Promise.all(steine.flatMap((sp, s) => sp.map((d, z) => d.animate([{ transform: platz(s, z) }, { transform: platz(s, z + 6), opacity: 1 }], { duration: ms(260), delay: ms(s * 28 + (4 - z) * 16), easing: 'cubic-bezier(.5,0,1,.6)', fill: 'both' }).finished.catch(() => {}))));
    if (weg) return;
    fuelle(feldNeu);
    const alle = steine.map((sp, s) => Promise.all(sp.map((d, z) => falle(d, s, z - 6.5, z, ms(s * 62 + (4 - z) * 30)))).then(() => { if (!weg) ton.spiel([[150 + s * 14, 0, 0.07]], 'triangle', 0.08); }));
    await Promise.all(alle);
  }
  const stufe = (n, frei) => { mults.innerHTML = (frei ? VULKAN_FREI : VULKAN_STUFEN).map((m, i) => html`<li class="${i === n ? 'an' : i < n ? 'war' : ''}">${m}×</li>`).join(''); };
  async function drehung(s, frei, zaehle) {
    stufe(-1, frei); $$('.lavaplan .an', el).forEach((x) => x.classList.remove('an'));
    await neuesFeld(s.feld);
    for (let w = 0; w < s.wellen.length && !weg; w++) {
      const q = s.wellen[w], treffer = steine.flat().filter((d) => q.weg.includes(d.sym));
      stufe(Math.min(w, 4), frei); feld.classList.add('dunkel');
      treffer.forEach((d) => d.classList.add('heiss')); q.weg.forEach((i) => $(`.lavaplan [data-s="${i}"]`, el).classList.add('an'));
      ton.spiel([[392 * 1.19 ** w, 0, 0.12], [523 * 1.19 ** w, 0.08, 0.14], [659 * 1.19 ** w, 0.16, 0.26]], 'triangle', 0.07);
      await warte(ms(560)); if (weg) return;
      for (const d of treffer) { const [x, y] = mitte(d, $('.buehne', el)); f.knall(x, y, FARBE[d.sym], turbo ? 7 : 14); d.classList.add('platzt'); }
      const pop = bau(html`<output class="lavaplus">${geld(zaehle(q.plus))}${q.mult > 1 ? html`<small>${q.mult}× inklusive</small>` : ''}</output>`); feld.append(pop); setTimeout(() => pop.remove(), ms(1100));
      ton.spiel([[90, 0, 0.18], [1400, 0, 0.05]], 'square', 0.03);
      await warte(ms(230)); if (weg) return;
      feld.classList.remove('dunkel');
      const lauft = [];
      steine = steine.map((sp, sNr) => {
        const bleibt = sp.filter((d) => !q.weg.includes(d.sym)), luecke = 5 - bleibt.length;
        sp.forEach((d) => { if (q.weg.includes(d.sym)) d.remove(); });
        const neu = Array.from({ length: luecke }, (_, z) => { const d = stein(q.feld[sNr * 5 + z], sNr, z); lauft.push(falle(d, sNr, z - luecke - 0.6, z, ms(sNr * 34 + (luecke - z) * 26))); return d; });
        bleibt.forEach((d, i) => { const alt = sp.indexOf(d), z = luecke + i; if (alt !== z) lauft.push(falle(d, sNr, alt, z, ms(sNr * 34))); });
        return [...neu, ...bleibt];
      });
      await Promise.all(lauft); await warte(ms(90));
    }
    $$('.lavaplan .an', el).forEach((x) => x.classList.remove('an'));
  }
  const vulkane = () => steine.flat().filter((d) => d.sym === 6);
  async function los() {
    laeuft = true; knopf.disabled = true; e.sperre(true); const c = e.cent, r = await ctx.zug('vulkan', { einsatz: c }, c);
    if (r) {
      if (innerWidth < 1080) feld.scrollIntoView({ block: 'center', behavior: 'smooth' });
      const summe = $('.lavasumme output', el); let zehntel = 0; summe.textContent = geld(0);
      const zaehle = (n) => { zehntel += n; summe.textContent = geld(Math.floor((r.gesetzt * zehntel) / 10)); summe.classList.remove('huepf'); void summe.offsetWidth; summe.classList.add('huepf'); return Math.floor((r.gesetzt * n) / 10); };
      for (let i = 0; i < r.spins.length && !weg; i++) {
        const frei = i > 0; if (frei) info.innerHTML = html`Freispiel <b>${i}</b> von ${VULKAN_SPINS}`; else info.textContent = 'Der Berg rumpelt …';
        await drehung(r.spins[i], frei, zaehle); if (weg) return;
        if (r.spins[i].bonus && !frei) {
          vulkane().forEach((d) => d.classList.add('heiss')); ton.spiel([[60, 0, 1.4], [72, 0.2, 1.4], [95, 0.5, 1.2]], 'sawtooth', 0.07); const bu = $('.buehne', el); bu.classList.add('beben', 'ausbruch'); f.glut(60);
          for (const d of vulkane()) { const [x, y] = mitte(d, bu); f.knall(x, y, '#ff7a1f', 50, 420); }
          const tafel = bau(html`<div class="ausbruchtafel"><h2>Ausbruch!</h2><p>${VULKAN_SPINS} Freispiele mit bis zu ${VULKAN_FREI.at(-1)}×</p></div>`); feld.append(tafel); await warte(dauer(2100)); tafel.remove(); bu.classList.remove('beben'); if (weg) return;
        } else await warte(ms(frei ? 340 : 60));
      }
      const v = r.spins[0].bonus ? 0 : vulkane().length;
      $('.buehne', el).classList.remove('ausbruch'); f.glut(7); stufe(-1, false);
      info.textContent = r.zurueck ? `${komma(r.mult)}× Einsatz${r.spins.length > 1 ? ' samt Freispielen' : ''}.` : v === VULKAN_BONUS - 1 ? 'Drei Vulkane. Einer hat gefehlt. Einer!' : 'Nichts geschmolzen außer deinem Einsatz.';
      ctx.fertig(r, r.zurueck ? `${komma(r.mult)}× am Vulkan` : 'Der Berg schläft weiter');
    }
    laeuft = false; knopf.disabled = false; e.sperre(false);
  }
  knopf.onclick = () => { if (!laeuft) los(); };
  schnell.onclick = () => { turbo = !turbo; merke('vulkan.turbo', turbo ? '1' : '0'); schnell.setAttribute('aria-pressed', turbo); ton.chip(); };
  stufe(-1, false); fuelle(Array.from({ length: 30 }, (_, i) => [5, 0, 4, 2, 1, 3, 6][(i * 5 + Math.floor(i / 5) * 2) % 7]));
  return { ende() { weg = true; f.ende(); } };
}
