import { $, bau, bild, html, geld, ruhig, ton } from '../ui.js';
import { LOSE } from '../odds.js';

const ART = { klee: ['#12a150', 'teil/gem'], schatz: ['#e08a12', 'kiste/spaeti'], teppich: ['#e01238', 'symbol/diamant'], wahnsinn: ['#8a3dff', 'teil/rakete'] };
const max = (l) => l.preis * Math.max(...l.plan.map(([m]) => m));
const quote = (l) => Math.round((1e6 / l.plan.reduce((s, [, n]) => s + n, 0)) * 10) / 10;
const B = 960, H = 600;

export default function (el, ctx) {
  let offen = null;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="theke">${bild('spiel/los')}<p>Kauf ein Los und rubbel es mit Finger oder Maus frei. Dreimal der gleiche Betrag gewinnt.</p></div></div>
    <div class="pult"><div class="kiosk">${Object.entries(LOSE).map(([k, l]) => html`<button class="losverkauf" data-l="${k}" style="--l:${ART[k][0]}">${bild(ART[k][1])}<b>${l.name}</b><span>Bis zu ${geld(max(l))}</span><span class="preis">${geld(l.preis)}</span></button>`)}</div></div></div>`));
  const theke = $('.theke', el);
  async function kaufe(k) {
    if (offen) return ctx.meldung('Rubbel erst dein Los zu Ende.');
    const l = LOSE[k];
    offen = true;
    const r = await ctx.zug('los', { los: k }, l.preis);
    if (!r) { offen = null; return; }
    const schein = bau(html`<div class="schein" style="--l:${ART[k][0]}"><header>${bild(ART[k][1])}<div><h2>${l.name}</h2><span>Bis zu ${geld(max(l))}</span></div></header>
      <div class="rubbel"><ol>${r.felder.map((f) => html`<li class="${f === r.treffer ? 'drei' : ''}">${geld(f)}</li>`)}</ol><canvas width="${B}" height="${H}" aria-label="Rubbelfläche"></canvas></div>
      <footer><span>Jedes ${String(quote(l)).replace('.', ',')}. Los gewinnt etwas zurück</span><button class="leise">Alles aufrubbeln</button></footer></div>`);
    theke.replaceChildren(schein);
    if (innerWidth < 1080) schein.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const cv = $('canvas', schein), c = cv.getContext('2d', { willReadFrequently: true });
    const g = c.createLinearGradient(0, 0, B, H);
    ['#8f93a1', '#eef0f6', '#a2a6b4', '#dfe2ea', '#8a8e9c', '#d3d6df'].forEach((f, i) => g.addColorStop(i / 5, f));
    c.fillStyle = g; c.fillRect(0, 0, B, H);
    for (let i = 0; i < 9000; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(30,34,50,.12)'; c.fillRect(Math.random() * B, Math.random() * H, 2, 2); }
    c.lineWidth = 1.2; for (let i = -H; i < B; i += 15) { c.strokeStyle = 'rgba(40,44,64,.11)'; c.beginPath(); c.moveTo(i, H); c.lineTo(i + H, 0); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 108px Geist';
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const X = 160 + x * 320, Y = 104 + y * 200; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText('€', X + 2, Y + 3); c.fillStyle = 'rgba(60,64,84,.42)'; c.fillText('€', X, Y); }
    // Pinsel mit ausgefranstem Rand, damit es nach Münze aussieht
    const pinsel = document.createElement('canvas'); pinsel.width = pinsel.height = 120; const p = pinsel.getContext('2d'); p.fillStyle = '#000';
    for (let i = 0; i < 420; i++) { const w = Math.random() * 6.28, q = Math.random() ** 0.5 * 56; p.globalAlpha = q > 42 ? 0.55 : 1; p.beginPath(); p.arc(60 + Math.cos(w) * q, 60 + Math.sin(w) * q * 0.86, q > 42 ? 2 + Math.random() * 3 : 9, 0, 7); p.fill(); }
    const flocken = []; let letzter = null, zuletzt = 0;
    const schluss = () => {
      if (offen !== schein) return;
      offen = null; cv.classList.add('weg'); schein.classList.add('fertig'); $('footer', schein).hidden = true;
      ctx.fertig(r, r.treffer ? `3 × ${geld(r.treffer)}` : 'Keine drei gleichen');
    };
    offen = schein;
    const kruemel = (x, y) => {
      if (ruhig() || flocken.length > 60) return;
      const f = document.createElement('i'); f.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${3 + Math.random() * 5}px;height:${2 + Math.random() * 3}px;background:#b9bdc9;pointer-events:none;z-index:50;border-radius:1px`; document.body.append(f); flocken.push(f);
      f.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 90}px,${130 + Math.random() * 130}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.4,0,1,1)' }).onfinish = () => { f.remove(); flocken.splice(flocken.indexOf(f), 1); };
    };
    const ort = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * B, ((e.clientY - b.top) / b.height) * H]; };
    const strich = (e) => {
      if (!letzter) return;
      const [x, y] = ort(e), [a, b] = letzter, n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 14));
      c.globalCompositeOperation = 'destination-out';
      for (let i = 1; i <= n; i++) { c.save(); c.translate(a + ((x - a) * i) / n, b + ((y - b) * i) / n); c.rotate(Math.random() * 6); c.drawImage(pinsel, -60, -60); c.restore(); }
      letzter = [x, y]; if (Math.random() < 0.6) kruemel(e.clientX, e.clientY);
      if (e.timeStamp - zuletzt < 140) return;
      zuletzt = e.timeStamp; ton.spiel([[2600 + Math.random() * 900, 0, 0.03]], 'sawtooth', 0.006);
      // Jedes Feld zählt als frei, wenn seine Mitte zu gut einem Drittel weg ist.
      let frei = 0;
      for (let q = 0; q < 3; q++) for (let s = 0; s < 3; s++) { const d = c.getImageData(80 + s * 320, 60 + q * 200, 160, 80).data; let m = 0; for (let i = 3; i < d.length; i += 256) if (d[i] < 128) m++; if (m / (d.length / 256) > 0.38) frei++; }
      if (frei === 9) schluss();
    };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); letzter = ort(e); strich(e); };
    cv.onpointermove = strich;
    cv.onpointerup = cv.onpointercancel = (e) => { zuletzt = 0; strich(e); letzter = null; };
    // Rubbelt von selbst in Schlangenlinien frei.
    $('footer button', schein).onclick = (e) => {
      e.currentTarget.disabled = true; if (ruhig()) return schluss();
      const t0 = performance.now(); let alt = [0, 40]; c.globalCompositeOperation = 'destination-out';
      const w = (t) => { if (offen !== schein) return; const u = Math.min(1, Math.max(0, t - t0) / 1100), z = u * 6, y = 50 + Math.floor(z) * 100, x = Math.floor(z) % 2 ? B * (1 - (z % 1)) : B * (z % 1), n = 14; for (let i = 0; i <= n; i++) { c.save(); c.translate(alt[0] + ((x - alt[0]) * i) / n, alt[1] + ((y - alt[1]) * i) / n); c.rotate(Math.random() * 6); c.drawImage(pinsel, -78, -78, 156, 156); c.restore(); } alt = [x, y]; const b = cv.getBoundingClientRect(); kruemel(b.left + (x / B) * b.width, b.top + (y / H) * b.height); if (Math.random() < 0.3) ton.spiel([[2600 + Math.random() * 900, 0, 0.03]], 'sawtooth', 0.006); u < 1 ? requestAnimationFrame(w) : schluss(); };
      requestAnimationFrame(w);
    };
  }
  $('.kiosk', el).onclick = (e) => { const b = e.target.closest('button'); if (b) kaufe(b.dataset.l); };
}
