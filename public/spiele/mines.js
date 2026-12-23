import { $, $$, bau, bild, html, einsatzFeld, geld, komma, merke, ton } from '../ui.js';
import { minesPays } from '../odds.js';
import { funken, mitte } from '../funken.js';

const STEIN = ['gem', 'gem-blau', 'gem-lila', 'gem-gelb', 'gem-rot'], STAUB = ['#1fd08a', '#2f8cff', '#a04aff', '#ffc21a', '#ff2a4a'], art_ = (i) => (i * 7 + (i >> 2)) % 5;

const VORWAHL = [1, 3, 5, 10, 24];
const mult = (m, k) => { const [n, d] = minesPays(m, k); return Number((n * 10000n) / d) / 10000; };
export default function (el, ctx) {
  let ende = null, warten = false, minen = +merke('minen') || 5;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="brett">${Array.from({ length: 25 }, (_, i) => html`<button data-f="${i}" aria-label="Feld ${i + 1}"><span class="oben f${(i * 5 + (i >> 1)) % 3 + 1}"></span><span class="unten"></span></button>`)}</div></div>
    <div class="pult"><div class="minenwahl"><div class="feld"><button type="button" data-m="-1" aria-label="Eine Mine weniger">−</button><label for="minen">${bild('teil/bombe')}<output></output></label><button type="button" data-m="1" aria-label="Eine Mine mehr">+</button></div><input type="range" id="minen" min="1" max="24" aria-label="Anzahl der Minen"><div class="schnell">${VORWAHL.map((n) => html`<button type="button" data-n="${n}" aria-label="${n} Minen">${n}</button>`)}</div></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt"></button>`), info = bau(html`<p class="info"></p>`);
  $('.minenwahl', el).after(e.el); $('.pult', el).append(info, knopf);
  const regler = $('#minen', el), wahl = $('.minenwahl', el), brett = $('.brett', el), buehne = $('.buehne', el), fk = funken(buehne, { glut: 5, farbe: '#ffb060' });
  const splitter = (i, f, n, k) => fk.knall(...mitte(brett.children[i], buehne), f, n, k);
  [...brett.children].forEach((b, i) => b.style.setProperty('--g', STAUB[art_(i)]));
  const nimm = (n) => { minen = Math.min(24, Math.max(1, n)); merke('minen', minen); ton.tick(); zeige(); };
  regler.oninput = () => nimm(+regler.value);
  wahl.onclick = (ev) => { const b = ev.target.closest('button'); if (b) nimm(b.dataset.n ? +b.dataset.n : minen + +b.dataset.m); };
  function zeige() {
    const r = ctx.ich.mines, m = r ? r.minen : minen, n = r ? r.offen.length : 0;
    regler.value = m; regler.style.setProperty('--p', `${((m - 1) / 23) * 100}%`); $('output', wahl).textContent = m === 1 ? '1 Mine' : `${m} Minen`;
    $$('button, input', wahl).forEach((b) => { b.disabled = !!r || (b.dataset.m === '-1' && m === 1) || (b.dataset.m === '1' && m === 24); if (b.dataset.n) b.setAttribute('aria-pressed', +b.dataset.n === m); }); wahl.classList.toggle('zu', !!r); e.sperre(!!r);
    [...brett.children].forEach((b, i) => {
      const auf = !!(r || ende)?.offen.includes(i), mine = !r && !!ende?.lage.includes(i), rest = !r && !!ende && !auf && !mine;
      // Nach der Runde klappt der Rest auf, von der Unglücksstelle nach außen.
      const o = ende?.boom ?? 12, weite = Math.hypot((i % 5) - (o % 5), Math.floor(i / 5) - Math.floor(o / 5));
      b.style.transitionDelay = !r && ende && !auf && ende.boom !== i ? `${200 + weite * 75}ms` : '0ms';
      const art = auf ? 'auf sicher' : mine ? (ende.boom === i ? 'auf boom' : 'auf mine') : rest ? 'auf blass' : '';
      if (b.className !== art) { b.className = art; if (art) $('.unten', b).innerHTML = bild(mine ? 'teil/bombe' : 'teil/' + STEIN[art_(i)]); }
      b.disabled = !r || auf;
    });
    info.textContent = r && n ? `Jetzt ${komma(mult(m, n))}×${n < 25 - m ? `, nächstes Feld ${komma(mult(m, n + 1))}× (${Math.round(((25 - n - m) / (25 - n)) * 100)} % Chance)` : ''}` : `Erstes Feld zahlt ${komma(mult(m, 1))}× bei ${Math.round(((25 - m) / 25) * 100)} % Chance.`;
    knopf.textContent = !r ? 'Runde starten' : n ? `${geld(Math.floor(r.bet * mult(m, n)))} mitnehmen` : 'Decke ein Feld auf';
    knopf.disabled = !!r && !n;
  }
  function schluss(r) {
    ende = r; zeige();
    if (r.boom != null) { brett.classList.remove('beben'); void brett.offsetWidth; brett.classList.add('beben'); ton.knall(); splitter(r.boom, '#ff7a1f', 90, 520); splitter(r.boom, '#8a7060', 40, 380); }
    ctx.fertig(r, r.boom != null ? 'Bumm' : `${komma(mult(r.lage.length, r.offen.length))}× Einsatz`);
  }
  knopf.onclick = async () => {
    if (warten) return; warten = true;
    if (ctx.ich.mines) { const r = await ctx.zug('mines.cash'); if (r) schluss(r); }
    else { const c = e.cent, r = await ctx.zug('mines.start', { einsatz: c, minen }, c); if (r) { ende = null; ton.chip(); ctx.zeigeGeld(); } }
    warten = false; zeige();
  };
  brett.onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b || warten || !ctx.ich.mines) return;
    warten = true;
    const n = ctx.ich.mines.offen.length, r = await ctx.zug('mines.auf', { feld: +b.dataset.f });
    if (r?.fertig) schluss(r); else if (r) { splitter(+b.dataset.f, '#8a7060', 14, 200); splitter(+b.dataset.f, STAUB[art_(+b.dataset.f)], 14, 170); ton.spiel([[560 * 1.06 ** n, 0, 0.12], [840 * 1.06 ** n, 0.05, 0.22]], 'triangle', 0.06); ctx.zeigeGeld(); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); }, ende() { fk.ende(); } };
}
