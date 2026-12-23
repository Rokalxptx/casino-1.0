// Zurufe: kurze Sprüche, die alle am selben Spiel sofort über den Tisch fliegen sehen.
import { $, avatar, bau, html, ruhig, ton } from './ui.js';
import { ZURUFE } from './sprueche.js';

/** Spiele, bei denen mehrere zusammen am Tisch sitzen. */
export const LAUT = ['crash', 'roulette', 'battle', 'jackpot', 'duell', 'rennen'];
/** Knopf im Spielkopf mit aufklappbarer Auswahl. sende(i) schickt den Spruch ab und meldet, ob es geklappt hat. */
export function rufknopf(sende) {
  const el = bau(html`<div class="rufen"><button class="leise" aria-expanded="false" aria-label="Den anderen etwas zurufen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.500h16v10.500H11l-4.500 3.800V16H4z"/></svg><span>Zurufen</span></button><div class="rufliste" hidden>${ZURUFE.map((t, i) => html`<button data-i="${i}">${t}</button>`)}</div></div>`);
  const [knopf, liste] = el.children, auf = (an) => { liste.hidden = !an; knopf.setAttribute('aria-expanded', an); };
  knopf.onclick = () => { auf(liste.hidden); ton.chip(); };
  liste.onclick = async (e) => { const b = e.target.closest('[data-i]'); if (!b) return; auf(false); if (await sende(+b.dataset.i)) { knopf.disabled = true; setTimeout(() => { knopf.disabled = false; }, 2500); } };
  el.onkeydown = (e) => { if (e.key === 'Escape') { auf(false); knopf.focus(); } };
  const daneben = (e) => { if (!el.isConnected) document.removeEventListener('pointerdown', daneben); else if (!el.contains(e.target)) auf(false); };
  document.addEventListener('pointerdown', daneben);
  return el;
}
let spur = 0;
/** Lässt einen Spruch über die Bühne steigen. */
export function fliege({ name, bild, i }) {
  const b = $('.buehne'); if (!b || !ZURUFE[i]) return;
  let ort = $('.rufe', b.parentElement); if (!ort) { ort = bau('<div class="rufe" aria-live="polite"></div>'); b.append(ort); }
  if (ort.children.length > 5) ort.firstElementChild.remove();
  spur = (spur + 1) % 6;
  const el = bau(html`<p style="--x:${[0, 40, 20, 44, 6, 30][spur]}%;--y:${[8, 21, 34][spur % 3]}%">${avatar({ name, bild })}<span><small>${name}</small>${ZURUFE[i]}</span></p>`);
  ort.append(el); ton.zisch(); setTimeout(() => el.remove(), ruhig() ? 3000 : 4200);
}
