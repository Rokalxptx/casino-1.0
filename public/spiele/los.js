import { $, $$, bau, bild, html, geld, komma, ruhig, ton, zahl } from '../ui.js';
import { LOSE, LOS_SYMBOLE } from '../odds.js';

/** Aussehen je Los: zwei Farben, Bild, Folie, Druckmuster. */
const ART = {
  pfand: ['#1f8f5a', '#0b3b2c', 'teil/flasche', 'silber', 'streifen'], klee: ['#17b45a', '#04391f', 'teil/klee', 'silber', 'punkte'], sieben: ['#ff3a2e', '#5a0713', 'symbol/sieben', 'gold', 'strahlen'],
  schatz: ['#e08a12', '#47210a', 'kiste/spaeti', 'gold', 'karo'], bombe: ['#ff6a1a', '#1a1a22', 'teil/bombe', 'silber', 'strahlen'], teppich: ['#e01238', '#3d0412', 'teil/stern', 'gold', 'streifen'],
  rausch: ['#d9a021', '#3a2405', 'teil/muenze', 'gold', 'wellen'], wahnsinn: ['#8a3dff', '#1c0a52', 'teil/rakete', 'holo', 'strahlen'], fieber: ['#2fa8ff', '#06205a', 'symbol/diamant', 'holo', 'karo'],
  krone: ['#b31245', '#1f0418', 'teil/krone', 'gold', 'punkte'], vulkan: ['#ff4a12', '#220606', 'symbol/vulkan', 'schwarz', 'wellen'], groesse: ['#c99a35', '#050505', 'teil/barren', 'schwarz', 'strahlen'],
};
const FOLIE = {
  silber: [['#8f93a1', '#eef0f6', '#a2a6b4', '#dfe2ea', '#8a8e9c', '#d3d6df'], '#3c4054'], gold: [['#9a6b14', '#ffe9a6', '#c8932c', '#fff0bd', '#a8761c', '#ecc565'], '#6b4508'],
  holo: [['#9ad7ff', '#d9b8ff', '#ffc4e4', '#fff1b0', '#b4ffd6', '#a5cfff', '#e0b4ff'], '#4b3a86'], schwarz: [['#15151a', '#4a4a55', '#1c1c22', '#5a5a66', '#121216', '#3a3a44'], '#ffd36a'],
};
const NIETE = ['Niete', 'Altpapier', 'Leider nein', 'Für die Tonne', 'Schade ums Papier'];
const max = (l) => l.preis * Math.max(...l.plan.map(([m]) => m));
const quote = (l) => Math.round((1e6 / l.plan.reduce((s, [, n]) => s + n, 0)) * 10) / 10;
/** Kurze Beträge, damit auch 500 Millionen auf ein Feld passen. */
const knapp = (c) => (c >= 1e8 ? `${komma(c / 1e8).replace(/,?0+$/, (n) => (n[0] === ',' ? '' : n)).replace(/(,\d)0$/, '$1')} Mio. €` : c % 100 ? geld(c) : `${zahl(c / 100)} €`);
const REGEL = { drei: 'Drei gleiche Beträge gewinnen', symbol: 'Drei gleiche Symbole gewinnen', zahlen: 'Jede getroffene Glückszahl zahlt ihren Betrag', mal: 'Drei gleiche Beträge, mal dem Faktor unten', alles: 'Glückszahl treffen, dann zählt der Faktor' };
const B = 960;

/** Legt die Felder eines Loses aus. Alle Maße in Leinwandpunkten. */
function lage(r) {
  const zellen = [], titel = [], l = LOSE[r.los]; let y = 0;
  const reihe = (h, n, f) => { for (let i = 0; i < n; i++) zellen.push({ x: (B / n) * i, y, w: B / n, h, ...f(i) }); y += h; };
  const text = (t) => { titel.push([t, y]); y += 62; };
  if (r.glueck) { text('Glückszahlen'); reihe(150, 3, (i) => ({ art: 'glueck', i, inhalt: html`<b>${r.glueck[i]}</b>` })); text('Deine Zahlen'); }
  for (let q = 0; q < 3; q++) reihe(r.mal || r.glueck ? 164 : 200, 3, (s) => {
    const f = r.felder[q * 3 + s];
    return { art: 'feld', i: q * 3 + s, inhalt: r.glueck ? html`<b>${f.z}</b><small>${knapp(f.c)}</small>` : l.art === 'symbol' ? html`${bild('symbol/' + LOS_SYMBOLE[f])}<small>${knapp(l.plan[f][0] * l.preis)}</small>` : html`<b class="los-betrag">${knapp(f)}</b>` };
  });
  if (r.mal) { text('Faktor'); reihe(150, 1, () => ({ art: 'mal', i: 0, inhalt: html`<b>× ${r.mal}</b>` })); }
  return { zellen, titel, H: y };
}

export default function (el, ctx) {
  let offen = null, weg = false;
  el.append(bau(html`<div class="tisch"><div class="buehne"><div class="theke">${bild('spiel/los')}<p>Such dir ein Los aus und rubbel es mit Finger oder Maus frei. Je teurer das Los, desto größer der Hauptgewinn.</p></div></div>
    <div class="pult"><div class="kiosk">${Object.entries(LOSE).map(([k, l]) => html`<button class="losverkauf m-${ART[k][4]}" data-l="${k}" style="--l:${ART[k][0]};--l2:${ART[k][1]}">${bild(ART[k][2])}<b>${l.name}</b><span>bis ${knapp(max(l))}</span><em>${geld(l.preis)}</em></button>`)}</div></div></div>`));
  const theke = $('.theke', el);
  const zeige = () => $$('.losverkauf', el).forEach((b) => b.classList.toggle('zuteuer', LOSE[b.dataset.l].preis > ctx.frei()));

  async function kaufe(k) {
    if (offen) return ctx.meldung('Rubbel erst dein Los zu Ende.');
    const l = LOSE[k], [f1, f2, motiv, folie, muster] = ART[k];
    offen = true;
    const r = await ctx.zug('los', { los: k }, l.preis);
    if (!r || weg) { offen = null; return; }
    zeige(); ton.chip();
    const { zellen, titel, H } = lage(r), pz = (a, b) => `${(a / b) * 100}%`;
    const halter = bau(html`<div class="los-halter" style="--l:${f1};--l2:${f2}"><div class="schein m-${muster}"><header><div><h2>${l.name}</h2><p>${l.spruch}</p><strong>bis ${knapp(max(l))}</strong></div>${bild(motiv)}</header>
      ${l.art === 'symbol' ? html`<ul class="los-plan">${l.plan.map(([m], i) => html`<li>${bild('symbol/' + LOS_SYMBOLE[i])}<span>${knapp(m * l.preis)}</span></li>`)}</ul>` : ''}
      <p class="los-regel">${REGEL[l.art]}</p>
      <div class="rubbel" style="aspect-ratio:${B}/${H}">${titel.map(([t, y]) => html`<h3 style="top:${pz(y, H)};height:${pz(62, H)}">${t}</h3>`)}<ol>${zellen.map((z) => html`<li class="f-${z.art}" style="left:${pz(z.x, B)};top:${pz(z.y, H)};width:${pz(z.w, B)};height:${pz(z.h, H)}"><span>${z.inhalt}</span></li>`)}</ol><canvas width="${B}" height="${H}" aria-label="Rubbelfläche"></canvas>${bild('teil/muenze', '', 'los-coin')}</div>
      <footer><span>Jedes ${String(quote(l)).replace('.', ',')}. Los gewinnt etwas zurück</span><button class="leise">Alles aufrubbeln</button></footer><i class="los-code" aria-hidden="true"></i></div></div>`);
    theke.replaceChildren(halter);
    if (innerWidth < 1080) halter.scrollIntoView({ block: 'start', behavior: 'smooth' });
    const schein = $('.schein', halter), rubbel = $('.rubbel', halter), cv = $('canvas', halter), coin = $('.los-coin', halter), felder = $$('ol li', halter), c = cv.getContext('2d', { willReadFrequently: true });
    halter.onpointermove = (e) => { const b = halter.getBoundingClientRect(); halter.style.setProperty('--gx', `${((e.clientX - b.left) / b.width) * 100}%`); };

    /* Folie: Jedes Feld bekommt sein eigenes Stück, dazwischen bleibt der Druck sichtbar. */
    const [verlauf, tinte] = FOLIE[folie], rand = 3 * (B / (cv.clientWidth || 500)), praege = $('header img', halter);
    const form = (z) => { c.beginPath(); c.roundRect(z.x + rand, z.y + rand, z.w - rand * 2, z.h - rand * 2, 26); };
    function folieren(z) {
      c.save(); form(z); c.clip();
      const g = c.createLinearGradient(z.x, z.y, z.x + z.w, z.y + z.h); verlauf.forEach((f, i) => g.addColorStop(i / (verlauf.length - 1), f)); c.fillStyle = g; c.fillRect(z.x, z.y, z.w, z.h);
      for (let i = 0; i < 700; i++) { c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(20,22,40,.12)'; c.fillRect(z.x + Math.random() * z.w, z.y + Math.random() * z.h, 2, 2); }
      c.lineWidth = 1.2; c.strokeStyle = tinte; c.globalAlpha = 0.16; for (let i = -z.h; i < z.w; i += 15) { c.beginPath(); c.moveTo(z.x + i, z.y + z.h); c.lineTo(z.x + i + z.h, z.y); c.stroke(); }
      if (praege.naturalWidth) { const s = z.h * 0.66, q = praege.naturalWidth / praege.naturalHeight, w = q > 1 ? s : s * q, h = q > 1 ? s / q : s; c.globalAlpha = 0.5; c.globalCompositeOperation = 'luminosity'; c.drawImage(praege, z.x + (z.w - w) / 2, z.y + (z.h - h) / 2, w, h); c.globalCompositeOperation = 'source-over'; }
      c.globalAlpha = 0.5; c.strokeStyle = tinte; c.lineWidth = 3; c.beginPath(); c.roundRect(z.x + rand + 9, z.y + rand + 9, z.w - rand * 2 - 18, z.h - rand * 2 - 18, 18); c.stroke(); c.restore();
    }
    let beruehrt = false; zellen.forEach(folieren);
    if (!praege.complete) praege.onload = () => { if (!beruehrt && offen === halter) { c.clearRect(0, 0, B, H); zellen.forEach(folieren); } };

    // Pinsel mit ausgefranstem Rand, damit es nach Münze aussieht
    const pinsel = document.createElement('canvas'); pinsel.width = pinsel.height = 120; const p = pinsel.getContext('2d'); p.fillStyle = '#000';
    for (let i = 0; i < 420; i++) { const w = Math.random() * 6.28, q = Math.random() ** 0.5 * 56; p.globalAlpha = q > 42 ? 0.55 : 1; p.beginPath(); p.arc(60 + Math.cos(w) * q, 60 + Math.sin(w) * q * 0.86, q > 42 ? 2 + Math.random() * 3 : 9, 0, 7); p.fill(); }
    const stempel = (x, y, g = 120) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.translate(x, y); c.rotate(Math.random() * 6); c.drawImage(pinsel, -g / 2, -g / 2, g, g); c.restore(); };
    const zieheStrich = (a, b, x, y, schritt, g) => { const n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / schritt)); for (let i = 1; i <= n; i++) stempel(a + ((x - a) * i) / n, b + ((y - b) * i) / n, g); };
    const flocken = new Set();
    const kruemel = (x, y) => {
      if (ruhig() || flocken.size > 60) return;
      const b = cv.getBoundingClientRect(), f = document.createElement('i'); flocken.add(f);
      f.style.cssText = `position:fixed;left:${b.left + (x / B) * b.width}px;top:${b.top + (y / H) * b.height}px;width:${3 + Math.random() * 5}px;height:${2 + Math.random() * 3}px;background:${verlauf[Math.floor(Math.random() * verlauf.length)]};pointer-events:none;z-index:50;border-radius:1px`; document.body.append(f);
      f.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 90}px,${130 + Math.random() * 130}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.4,0,1,1)' }).onfinish = () => { f.remove(); flocken.delete(f); };
    };
    const kratz = () => ton.spiel([[2600 + Math.random() * 900, 0, 0.03]], 'sawtooth', 0.006);
    const muenze = (x, y) => { coin.style.left = pz(x, B); coin.style.top = pz(y, H); };

    /* Auswertung, Feld für Feld */
    const auf = zellen.map(() => false), nr = (art, i) => zellen.findIndex((z) => z.art === art && z.i === i), istAuf = (art, i) => auf[nr(art, i)];
    const gleiche = (f) => r.felder.map((_, i) => i).filter((i) => r.felder[i] === f && istAuf('feld', i));
    /** Liegt schon ein Paar offen, kann das nächste Feld den Dreier bringen. */
    const spannend = () => !r.glueck && r.felder.some((f) => gleiche(f).length === 2);
    function werte(k) {
      const z = zellen[k]; let hoch = 0;
      if (z.art === 'mal') { if (r.treffer) { hoch = 3; felder[k].classList.add('drei'); } }
      else if (r.glueck) r.felder.forEach((f, i) => { const g = r.glueck.indexOf(f.z); if (g < 0 || !istAuf('feld', i) || !istAuf('glueck', g)) return; const e = felder[nr('feld', i)]; if (!e.classList.contains('drei')) hoch = 3; e.classList.add('drei'); felder[nr('glueck', g)].classList.add('drei'); });
      else { const l = gleiche(r.felder[z.i]); hoch = l.length; for (const i of l) { const e = felder[nr('feld', i)]; e.classList.toggle('drei', hoch === 3); e.classList.toggle('heiss', hoch === 2); } }
      if (hoch === 3) ton.spiel([[660, 0, 0.12], [880, 0.08, 0.14], [1320, 0.16, 0.3]], 'triangle', 0.08); else if (hoch === 2) ton.spiel([[520, 0, 0.1], [780, 0.07, 0.16]], 'triangle', 0.05); else ton.spiel([[300 + Math.random() * 60, 0, 0.07]], 'triangle', 0.04);
    }
    function oeffne(k) {
      if (auf[k] || offen !== halter) return;
      auf[k] = true; felder[k].classList.add('auf'); werte(k);
      const raeume = (n) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = n ? 0.34 : 1; form(zellen[k]); c.fill(); c.lineWidth = 6; c.stroke(); c.restore(); if (n) requestAnimationFrame(() => raeume(n - 1)); };
      raeume(ruhig() ? 0 : 9);
      if (auf.every(Boolean)) setTimeout(schluss, ruhig() ? 0 : 420);
    }
    function schluss() {
      if (offen !== halter) return;
      offen = null; if (weg) return;
      cv.classList.add('weg'); coin.classList.remove('da'); schein.classList.add('fertig'); schein.classList.toggle('sieg', !!r.treffer); $$('.heiss', halter).forEach((x) => x.classList.remove('heiss'));
      rubbel.append(bau(html`<b class="los-stempel ${r.treffer ? 'gut' : ''}">${r.treffer ? knapp(r.zurueck) : NIETE[Math.floor(Math.random() * NIETE.length)]}</b>`));
      const noch = bau(html`<button class="haupt">Noch eins für ${geld(l.preis)}</button>`); noch.onclick = () => kaufe(k); $('footer', halter).replaceChildren(noch);
      ctx.fertig(r, r.treffer ? `${l.name}: ${knapp(r.zurueck)}` : l.name); zeige();
    }
    offen = halter;

    /* Von Hand */
    let letzter = null, zuletzt = 0, selbst = false;
    const ort = (e) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * B, ((e.clientY - b.top) / b.height) * H]; };
    // Ein Feld gilt als frei, wenn seine Mitte gut zur Hälfte weg ist. Den Rest räumt es selbst.
    const pruefe = () => zellen.forEach((z, k) => { if (auf[k]) return; const d = c.getImageData(z.x + z.w * 0.22, z.y + z.h * 0.25, z.w * 0.56, z.h * 0.5).data; let m = 0; for (let i = 3; i < d.length; i += 256) if (d[i] < 128) m++; if (m / (d.length / 256) > 0.55) oeffne(k); });
    const strich = (e) => {
      if (!letzter || selbst || offen !== halter) return;
      beruehrt = true; const [x, y] = ort(e);
      zieheStrich(...letzter, x, y, 14, 120); letzter = [x, y]; muenze(x, y); if (Math.random() < 0.6) kruemel(x, y);
      if (e.timeStamp - zuletzt < 110) return;
      zuletzt = e.timeStamp; kratz(); pruefe();
    };
    cv.onpointerdown = (e) => { if (selbst) return; cv.setPointerCapture(e.pointerId); letzter = ort(e); coin.classList.add('da'); strich(e); };
    cv.onpointermove = strich;
    cv.onpointerup = cv.onpointercancel = (e) => { if (selbst) return; zuletzt = 0; strich(e); letzter = null; coin.classList.remove('da'); };

    /* Rubbelt von selbst, Feld für Feld. Kann das nächste den Dreier bringen, lässt es sich Zeit. */
    $('footer button', halter).onclick = (e) => {
      e.currentTarget.disabled = true; selbst = beruehrt = true; letzter = null;
      if (ruhig()) return zellen.forEach((_, k) => oeffne(k));
      coin.classList.add('da');
      const naechstes = () => {
        const k = auf.indexOf(false); if (k < 0 || offen !== halter || weg) return;
        const z = zellen[k], t0 = performance.now(), dauer = z.art === 'mal' ? 620 : spannend() ? 300 : 135; let alt = null;
        const w = (t) => {
          if (offen !== halter || weg) return;
          const u = Math.min(1, Math.max(0, t - t0) / dauer), v = u * 3, q = v % 1, x = z.x + 40 + (z.w - 80) * (Math.floor(v) % 2 ? 1 - q : q), y = z.y + 30 + (z.h - 60) * u;
          zieheStrich(...(alt || [x, y]), x, y, 26, 104); alt = [x, y]; muenze(x, y); kruemel(x, y); if (Math.random() < 0.3) kratz();
          if (u < 1) return requestAnimationFrame(w);
          oeffne(k); setTimeout(naechstes, 40);
        };
        requestAnimationFrame(w);
      };
      naechstes();
    };
  }
  $('.kiosk', el).onclick = (e) => { const b = e.target.closest('button'); if (b) kaufe(b.dataset.l); };
  zeige();
  return { neu() { if (!offen) zeige(); }, ende() { weg = true; } };
}
