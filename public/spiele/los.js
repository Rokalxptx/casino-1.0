import { $, bau, html, geld, ton } from '../ui.js';
import { LOSE } from '../odds.js';

const FARBEN = { klee: ['#1f7a3a', '#bfe8a8'], schatz: ['#8a4b12', '#ffd98a'], teppich: ['#a3142a', '#ffc2b8'], wahnsinn: ['#3d1f78', '#e3c8ff'] };
const BILD = {
  klee: '<g fill="#bfe8a8"><circle cx="24" cy="20" r="10"/><circle cx="40" cy="20" r="10"/><circle cx="24" cy="36" r="10"/><circle cx="40" cy="36" r="10"/></g><path d="M32 30q2 18 12 26" stroke="#bfe8a8" stroke-width="5" fill="none"/>',
  schatz: '<path d="M8 28q0-16 16-16h16q16 0 16 16z" fill="#ffd98a"/><rect x="8" y="31" width="48" height="22" rx="3" fill="#ffd98a"/><rect x="26" y="25" width="12" height="15" rx="3" fill="#8a4b12"/><circle cx="32" cy="32" r="2.5" fill="#ffd98a"/>',
  teppich: '<path d="M22 6h20l10 52H12z" fill="#ffc2b8"/><path d="M28 6h8l5 52H23z" fill="#a3142a"/><circle cx="10" cy="22" r="4" fill="#ffd34d"/><circle cx="54" cy="22" r="4" fill="#ffd34d"/><path d="M10 26v32M54 26v32" stroke="#ffd34d" stroke-width="3"/>',
  wahnsinn: '<path d="M36 4L14 36h14l-6 24 28-36H34z" fill="#ffd34d"/>',
};
const max = (l) => l.preis * Math.max(...l.plan.map(([m]) => m));
const quote = (l) => Math.round(1e6 / l.plan.reduce((s, [, n]) => s + n, 0) * 10) / 10;

export default function (el, ctx) {
  let offen = null;
  el.append(bau(html`<div class="lose"><div class="kiosk">${Object.entries(LOSE).map(([k, l]) => html`<button class="losverkauf" data-l="${k}" style="--a:${FARBEN[k][0]};--b:${FARBEN[k][1]}"><svg viewBox="0 0 64 64" aria-hidden="true"></svg><b>${l.name}</b><span>Bis zu ${geld(max(l))}</span><span class="preis">${geld(l.preis)}</span></button>`)}</div><div class="theke"><p>Kauf ein Los und rubbel es mit Finger oder Maus frei. Dreimal der gleiche Betrag gewinnt.</p></div></div>`));
  for (const b of el.querySelectorAll('[data-l]')) $('svg', b).innerHTML = BILD[b.dataset.l];
  const theke = $('.theke', el);
  async function kaufe(k) {
    if (offen) return ctx.meldung('Rubbel erst dein Los zu Ende.');
    const l = LOSE[k];
    offen = true;
    const r = await ctx.zug('los', { los: k }, l.preis);
    if (!r) { offen = null; return; }
    const schein = bau(html`<div class="schein" style="--a:${FARBEN[k][0]};--b:${FARBEN[k][1]}"><header><svg viewBox="0 0 64 64" aria-hidden="true"></svg><h2>${l.name}</h2><span>Bis zu ${geld(max(l))}</span></header>
      <div class="rubbel"><ol>${r.felder.map((f) => html`<li class="${f === r.treffer ? 'drei' : ''}">${geld(f)}</li>`)}</ol><canvas width="480" height="300" aria-label="Rubbelfläche"></canvas></div>
      <footer><span>Jedes ${String(quote(l)).replace('.', ',')}. Los gewinnt etwas zurück</span><button class="leise">Alles aufrubbeln</button></footer></div>`);
    $('svg', schein).innerHTML = BILD[k];
    theke.replaceChildren(schein);
    schein.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const cv = $('canvas', schein), c = cv.getContext('2d', { willReadFrequently: true });
    const g = c.createLinearGradient(0, 0, 480, 300);
    ['#b9b4c0', '#e4e1e8', '#a9a4b0', '#d8d4dd', '#9d98a5'].forEach((f, i) => g.addColorStop(i / 4, f));
    c.fillStyle = g; c.fillRect(0, 0, 480, 300);
    c.fillStyle = '#8b8693'; c.font = '700 24px Barlow, sans-serif'; c.textAlign = 'center';
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) c.fillText('Rubbel hier', 80 + x * 160, 58 + y * 100);
    c.globalCompositeOperation = 'destination-out'; c.lineWidth = 46; c.lineCap = c.lineJoin = 'round';
    let letzter = null, zuletzt = 0;
    const schluss = () => {
      if (offen !== schein) return;
      offen = null;
      cv.classList.add('weg'); schein.classList.add('fertig'); $('footer', schein).hidden = true;
      ctx.fertig(r, r.treffer ? `3 × ${geld(r.treffer)}` : 'Keine drei gleichen');
    };
    offen = schein;
    const strich = (e) => {
      if (!letzter) return;
      const b = cv.getBoundingClientRect(), p = [((e.clientX - b.left) / b.width) * 480, ((e.clientY - b.top) / b.height) * 300];
      c.beginPath(); c.moveTo(...letzter); c.lineTo(...p); c.stroke(); letzter = p;
      if (e.timeStamp - zuletzt < 160) return;
      zuletzt = e.timeStamp; ton.spiel([[2600 + Math.random() * 900, 0, 0.03]], 'sawtooth', 0.006);
      // Jedes Feld zählt als frei, wenn seine Mitte zu gut einem Drittel weg ist.
      let frei = 0;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
        const d = c.getImageData(40 + x * 160, 30 + y * 100, 80, 40).data;
        let n = 0; for (let i = 3; i < d.length; i += 64) if (d[i] < 128) n++;
        if (n / (d.length / 64) > 0.36) frei++;
      }
      if (frei === 9) schluss();
    };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); const b = cv.getBoundingClientRect(); letzter = [((e.clientX - b.left) / b.width) * 480, ((e.clientY - b.top) / b.height) * 300]; strich(e); };
    cv.onpointermove = strich;
    cv.onpointerup = cv.onpointercancel = (e) => { zuletzt = 0; strich(e); letzter = null; };
    $('footer button', schein).onclick = schluss;
  }
  $('.kiosk', el).onclick = (e) => { const b = e.target.closest('button'); if (b) kaufe(b.dataset.l); };
}
