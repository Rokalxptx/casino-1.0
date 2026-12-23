import { $, bau, html, einsatzFeld, geld, komma, merke, ton } from '../ui.js';
import { minesPays } from '../odds.js';

const stein = html`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5l12 12-12 19L8 17z" fill="#4fd6bd"/><path d="M8 17h24L20 5z" fill="#a5f3e3"/><path d="M15 17l5 19 5-19z" fill="#22a58f"/></svg>`;
const mine = html`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="19" cy="23" r="12" fill="#17131c"/><path d="M25 13q4-8 9-6" stroke="#c9b48a" stroke-width="3" fill="none"/><circle cx="35" cy="7" r="3.5" fill="#ff8a2a"/><circle cx="15" cy="19" r="3" fill="#fff8"/></svg>`;
const mult = (m, k) => { const [n, d] = minesPays(m, k); return Number((n * 10000n) / d) / 10000; };

export default function (el, ctx) {
  let ende = null, warten = false, minen = +merke('minen') || 5;
  el.append(bau(html`<div class="mines"><div class="buehne filz ocker"><div class="brett">${Array.from({ length: 25 }, (_, i) => html`<button data-f="${i}" aria-label="Feld ${i + 1}"></button>`)}</div></div>
    <div class="pult"><div class="regler"><label for="minen">Minen: <output></output></label><input type="range" id="minen" min="1" max="24"></div></div></div>`));
  const e = einsatzFeld(ctx), knopf = bau(html`<button class="haupt"></button>`), info = bau(html`<p class="info"></p>`);
  $('.pult', el).append(e.el, info, knopf);
  const regler = $('input[type=range]', el);
  regler.value = minen;
  regler.oninput = () => { minen = +regler.value; merke('minen', minen); zeige(); };
  function zeige() {
    const r = ctx.ich.mines;
    const m = r ? r.minen : minen, n = r ? r.offen.length : 0;
    regler.value = m; $('output', el).textContent = m;
    regler.disabled = !!r; e.sperre(!!r);
    [...$('.brett', el).children].forEach((b, i) => {
      const auf = (r || ende)?.offen.includes(i), bombe = !r && ende?.lage.includes(i);
      b.className = auf ? 'sicher' : bombe ? (ende.boom === i ? 'boom' : 'mine') : '';
      b.innerHTML = auf ? stein : bombe ? mine : '';
      b.disabled = !r || auf;
    });
    info.textContent = r && n ? `Jetzt ${komma(mult(m, n))}×${n < 25 - m ? `, nächstes Feld ${komma(mult(m, n + 1))}× (${Math.round(((25 - n - m) / (25 - n)) * 100)} % Chance)` : ''}` : `Erstes Feld zahlt ${komma(mult(m, 1))}× bei ${Math.round(((25 - m) / 25) * 100)} % Chance.`;
    knopf.textContent = !r ? 'Runde starten' : n ? `${geld(Math.floor(r.bet * mult(m, n)))} mitnehmen` : 'Decke ein Feld auf';
    knopf.disabled = !!r && !n;
  }
  function schluss(r) { ende = r; ctx.fertig(r, r.boom != null ? 'Bumm' : `${komma(mult(r.lage.length, r.offen.length))}× Einsatz`); }
  knopf.onclick = async () => {
    if (warten) return; warten = true;
    if (ctx.ich.mines) { const r = await ctx.zug('mines.cash'); if (r) schluss(r); }
    else { const c = e.cent, r = await ctx.zug('mines.start', { einsatz: c, minen }, c); if (r) { ende = null; ctx.zeigeGeld(); } }
    warten = false; zeige();
  };
  $('.brett', el).onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b || warten || !ctx.ich.mines) return;
    warten = true;
    const r = await ctx.zug('mines.auf', { feld: +b.dataset.f });
    if (r?.fertig) schluss(r); else if (r) { ton.chip(); ctx.zeigeGeld(); }
    warten = false; zeige();
  };
  zeige();
  return { neu() { if (!warten) zeige(); } };
}
